import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { logs, analysisType = 'threat' } = await req.json();
    
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const logsText = logs.map((log: any) => 
      `[${log.timestamp}] ${log.location} - ${log.system}: ${log.event} (${log.severity}) from ${log.source}`
    ).join('\n');

    const systemPrompt = analysisType === 'threat' 
      ? `You are a cybersecurity expert analyzing security logs for CRPF (Central Reserve Police Force). 
         Analyze the following logs and provide:
         1. Overall threat level (LOW, MEDIUM, HIGH, CRITICAL)
         2. Summary of detected patterns and anomalies
         3. Specific threats identified with their severity
         4. Actionable recommendations
         
         Be concise and focus on actionable insights. Format your response as JSON with keys:
         threatLevel, summary, patterns (array), threats (array with name, severity, description), recommendations (array)`
      : `You are a security analyst summarizing IT system logs.
         Provide a brief summary of the activity, highlighting any concerns.
         Format as JSON with keys: summary, concerns (array), stats (object with counts by severity)`;

    console.log(`Analyzing ${logs.length} logs with type: ${analysisType}`);

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Analyze these security logs:\n\n${logsText}` }
        ],
        response_format: { type: 'json_object' }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI Gateway error:', response.status, errorText);
      
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: 'Rate limit exceeded. Please try again later.' }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: 'AI credits exhausted. Please add more credits.' }), {
          status: 402,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      throw new Error(`AI Gateway error: ${response.status}`);
    }

    const data = await response.json();
    const analysisContent = data.choices[0].message.content;
    
    let analysis;
    try {
      analysis = JSON.parse(analysisContent);
    } catch {
      analysis = { summary: analysisContent, threatLevel: 'UNKNOWN' };
    }

    // Store analysis in database
    const logIds = logs.map((l: any) => l.id).filter(Boolean);
    if (logIds.length > 0) {
      const { error: insertError } = await supabase.from('ai_analysis').insert({
        log_ids: logIds,
        analysis_type: analysisType,
        summary: analysis.summary,
        threat_level: analysis.threatLevel,
        patterns_detected: analysis.patterns || analysis.concerns,
        recommendations: analysis.recommendations,
      });
      
      if (insertError) {
        console.error('Error storing analysis:', insertError);
      }
    }

    console.log('Analysis complete:', analysis.threatLevel || 'N/A');

    return new Response(JSON.stringify({ analysis }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: unknown) {
    console.error('Error in analyze-logs:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
