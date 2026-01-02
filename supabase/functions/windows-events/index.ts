import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface WindowsEventLog {
  eventId?: number;
  source: string;
  level: 'Information' | 'Warning' | 'Error' | 'Critical' | 'Verbose';
  message: string;
  timestamp?: string;
  computer?: string;
  category?: string;
  user?: string;
  processId?: number;
  threadId?: number;
  rawData?: Record<string, unknown>;
}

// Map Windows event levels to our severity
const mapSeverity = (level: string): 'info' | 'warning' | 'critical' | 'success' => {
  switch (level.toLowerCase()) {
    case 'critical':
    case 'error':
      return 'critical';
    case 'warning':
      return 'warning';
    case 'verbose':
    case 'information':
    default:
      return 'info';
  }
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    if (req.method === 'POST') {
      const body = await req.json();
      
      // Support both single event and batch events
      const events: WindowsEventLog[] = Array.isArray(body.events) ? body.events : [body.event || body];
      
      console.log(`Received ${events.length} Windows event(s)`);
      
      const processedLogs = [];
      const processedAlerts = [];

      for (const event of events) {
        const severity = mapSeverity(event.level);
        
        const logEntry = {
          location: event.computer || 'Windows Agent',
          system: event.source,
          event: event.message,
          severity,
          source: event.user || 'SYSTEM',
          timestamp: event.timestamp || new Date().toISOString(),
          raw_data: {
            eventId: event.eventId,
            category: event.category,
            processId: event.processId,
            threadId: event.threadId,
            level: event.level,
            ...event.rawData,
          },
          threat_score: severity === 'critical' ? 80 : severity === 'warning' ? 50 : 10,
        };

        const { data: logData, error: logError } = await supabase
          .from('security_logs')
          .insert(logEntry)
          .select()
          .single();

        if (logError) {
          console.error('Error inserting log:', logError);
          continue;
        }

        processedLogs.push(logData);

        // Create alert for critical/warning events
        if (severity === 'critical' || severity === 'warning') {
          const alertEntry = {
            title: `Windows Event: ${event.source}`,
            description: event.message,
            severity,
            location: event.computer || 'Windows Agent',
            log_id: logData?.id,
          };

          const { data: alertData, error: alertError } = await supabase
            .from('alerts')
            .insert(alertEntry)
            .select()
            .single();

          if (!alertError && alertData) {
            processedAlerts.push(alertData);
          }
        }
      }

      return new Response(JSON.stringify({
        success: true,
        processed: processedLogs.length,
        alerts: processedAlerts.length,
        logs: processedLogs,
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // GET endpoint for testing/status
    if (req.method === 'GET') {
      return new Response(JSON.stringify({
        status: 'active',
        message: 'Windows Event Log API is ready to receive events',
        endpoints: {
          POST: 'Send Windows events in the body as { event: {...} } or { events: [...] }',
        },
        eventFormat: {
          source: 'string (required) - Event source like Edge, Chrome, Security',
          level: 'string (required) - Information, Warning, Error, Critical, Verbose',
          message: 'string (required) - Event message',
          eventId: 'number (optional) - Windows Event ID',
          computer: 'string (optional) - Computer name',
          category: 'string (optional) - Event category',
          user: 'string (optional) - User name',
          timestamp: 'string (optional) - ISO timestamp',
          rawData: 'object (optional) - Additional raw data',
        },
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response('Method not allowed', { 
      status: 405,
      headers: corsHeaders 
    });

  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error processing Windows event:', message);
    return new Response(JSON.stringify({ 
      success: false, 
      error: message 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
