import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Input validation
interface LogEntry {
  id?: string;
  timestamp?: string;
  location?: string;
  system?: string;
  event?: string;
  severity?: string;
  source?: string;
}

const MAX_LOGS = 100;
const MAX_LOG_EVENT_LENGTH = 2000;

function validateAndSanitizeLogs(logs: unknown): { valid: boolean; error?: string; data?: LogEntry[] } {
  if (!Array.isArray(logs)) {
    return { valid: false, error: 'logs must be an array' };
  }

  if (logs.length === 0) {
    return { valid: false, error: 'logs array cannot be empty' };
  }

  if (logs.length > MAX_LOGS) {
    return { valid: false, error: `Maximum ${MAX_LOGS} logs allowed per request` };
  }

  const sanitizedLogs: LogEntry[] = [];

  for (let i = 0; i < logs.length; i++) {
    const log = logs[i];
    if (!log || typeof log !== 'object') {
      return { valid: false, error: `Log at index ${i} must be an object` };
    }

    const l = log as Record<string, unknown>;
    
    // Sanitize and truncate strings
    const sanitizedLog: LogEntry = {
      id: typeof l.id === 'string' ? l.id.slice(0, 100) : undefined,
      timestamp: typeof l.timestamp === 'string' ? l.timestamp.slice(0, 50) : undefined,
      location: typeof l.location === 'string' ? l.location.slice(0, 200) : undefined,
      system: typeof l.system === 'string' ? l.system.slice(0, 500) : undefined,
      event: typeof l.event === 'string' ? l.event.slice(0, MAX_LOG_EVENT_LENGTH) : undefined,
      severity: typeof l.severity === 'string' ? l.severity.slice(0, 20) : undefined,
      source: typeof l.source === 'string' ? l.source.slice(0, 500) : undefined,
    };

    sanitizedLogs.push(sanitizedLog);
  }

  return { valid: true, data: sanitizedLogs };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Authentication check
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized: Missing or invalid authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');

    if (!lovableApiKey) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    // Verify the user's token
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    const token = authHeader.replace('Bearer ', '');
    const { data: claimsData, error: claimsError } = await userClient.auth.getUser(token);

    if (claimsError || !claimsData.user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized: Invalid token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Analysis requested by user: ${claimsData.user.email}`);

    // Parse and validate request body
    const body = await req.json();
    const { logs, analysisType = 'threat' } = body;

    // Validate analysis type
    const validTypes = ['threat', 'summary', 'anomaly'];
    if (!validTypes.includes(analysisType)) {
      return new Response(
        JSON.stringify({ error: `analysisType must be one of: ${validTypes.join(', ')}` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate logs
    const validation = validateAndSanitizeLogs(logs);
    if (!validation.valid) {
      return new Response(
        JSON.stringify({ error: `Validation failed: ${validation.error}` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const sanitizedLogs = validation.data!;

    // Format logs for analysis
    const logsText = sanitizedLogs.map((log) => 
      `[${log.timestamp || 'N/A'}] [${log.severity?.toUpperCase() || 'INFO'}] ${log.location || 'Unknown'} - ${log.system || 'Unknown'}: ${log.event || 'No event'}`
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

    console.log(`Analyzing ${sanitizedLogs.length} logs with type: ${analysisType}`);

    // Call AI API
    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${lovableApiKey}`,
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

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('AI API error:', errorText);
      
      if (aiResponse.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Rate limit exceeded. Please try again later.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      if (aiResponse.status === 402) {
        return new Response(
          JSON.stringify({ error: 'AI credits exhausted. Please add more credits.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      throw new Error(`AI API error: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    const analysisContent = aiData.choices?.[0]?.message?.content;

    if (!analysisContent) {
      throw new Error('No analysis content received from AI');
    }

    // Parse AI response
    let analysis;
    try {
      analysis = JSON.parse(analysisContent);
    } catch {
      analysis = { summary: analysisContent, threatLevel: 'UNKNOWN' };
    }

    // Store analysis in database (using service role)
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const logIds = sanitizedLogs
      .map((log) => log.id)
      .filter((id): id is string => typeof id === 'string' && id.length > 0);

    const { error: insertError } = await supabase
      .from('ai_analysis')
      .insert({
        log_ids: logIds.length > 0 ? logIds : ['manual-analysis'],
        analysis_type: analysisType,
        threat_level: analysis.threatLevel || null,
        summary: analysis.summary || null,
        patterns_detected: analysis.patterns || analysis.concerns || null,
        recommendations: analysis.recommendations || null,
      });

    if (insertError) {
      console.error('Failed to store analysis:', insertError);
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
