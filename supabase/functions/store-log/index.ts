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
    const { log } = await req.json();
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Map severity to enum value
    const severityMap: Record<string, string> = {
      'info': 'info',
      'success': 'success',
      'warning': 'warning',
      'critical': 'critical',
    };

    const severity = severityMap[log.severity] || 'info';

    // Insert log into database
    const { data: insertedLog, error: logError } = await supabase
      .from('security_logs')
      .insert({
        timestamp: log.timestamp,
        location: log.location,
        system: log.system,
        event: log.event,
        severity: severity,
        source: log.source,
        raw_data: log,
      })
      .select()
      .single();

    if (logError) {
      console.error('Error inserting log:', logError);
      throw logError;
    }

    console.log(`Stored log: ${log.event} from ${log.location}`);

    // Check if we need to create an alert for critical/warning events
    if (severity === 'critical' || severity === 'warning') {
      const { error: alertError } = await supabase
        .from('alerts')
        .insert({
          log_id: insertedLog.id,
          title: log.event,
          description: `${log.system} at ${log.location} - Source: ${log.source}`,
          severity: severity,
          location: log.location,
        });

      if (alertError) {
        console.error('Error creating alert:', alertError);
      } else {
        console.log(`Alert created for ${severity} event`);
      }
    }

    return new Response(JSON.stringify({ success: true, id: insertedLog.id }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error: unknown) {
    console.error('Error in store-log:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
