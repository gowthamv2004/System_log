import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Input validation schema (manual validation since zod not available in Deno by default)
interface LogInput {
  timestamp?: string;
  location: string;
  system: string;
  event: string;
  severity: 'info' | 'success' | 'warning' | 'critical';
  source?: string;
  raw_data?: Record<string, unknown>;
}

function validateLog(log: unknown): { valid: boolean; error?: string; data?: LogInput } {
  if (!log || typeof log !== 'object') {
    return { valid: false, error: 'Log must be an object' };
  }

  const l = log as Record<string, unknown>;

  // Required fields
  if (typeof l.event !== 'string' || l.event.length === 0) {
    return { valid: false, error: 'event is required and must be a non-empty string' };
  }
  if (l.event.length > 2000) {
    return { valid: false, error: 'event must be less than 2000 characters' };
  }

  if (typeof l.system !== 'string' || l.system.length === 0) {
    return { valid: false, error: 'system is required and must be a non-empty string' };
  }
  if (l.system.length > 500) {
    return { valid: false, error: 'system must be less than 500 characters' };
  }

  if (typeof l.location !== 'string' || l.location.length === 0) {
    return { valid: false, error: 'location is required and must be a non-empty string' };
  }
  if (l.location.length > 200) {
    return { valid: false, error: 'location must be less than 200 characters' };
  }

  const validSeverities = ['info', 'success', 'warning', 'critical'];
  if (typeof l.severity !== 'string' || !validSeverities.includes(l.severity)) {
    return { valid: false, error: `severity must be one of: ${validSeverities.join(', ')}` };
  }

  // Optional fields
  if (l.source !== undefined && typeof l.source !== 'string') {
    return { valid: false, error: 'source must be a string' };
  }
  if (typeof l.source === 'string' && l.source.length > 500) {
    return { valid: false, error: 'source must be less than 500 characters' };
  }

  if (l.timestamp !== undefined && typeof l.timestamp !== 'string') {
    return { valid: false, error: 'timestamp must be a string' };
  }

  return {
    valid: true,
    data: {
      timestamp: l.timestamp as string | undefined,
      location: l.location as string,
      system: l.system as string,
      event: l.event as string,
      severity: l.severity as LogInput['severity'],
      source: l.source as string | undefined,
      raw_data: l.raw_data as Record<string, unknown> | undefined,
    }
  };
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

    // Parse and validate request body
    const body = await req.json();
    
    if (!body.log) {
      return new Response(
        JSON.stringify({ error: 'Missing log object in request body' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const validation = validateLog(body.log);
    if (!validation.valid) {
      return new Response(
        JSON.stringify({ error: `Validation failed: ${validation.error}` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const log = validation.data!;

    // Use service role for insert (RLS requires service role for INSERT)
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
        timestamp: log.timestamp || new Date().toISOString(),
        location: log.location,
        system: log.system,
        event: log.event,
        severity: severity,
        source: log.source,
        raw_data: log.raw_data || log,
      })
      .select()
      .single();

    if (logError) {
      console.error('Error inserting log:', logError);
      throw logError;
    }

    console.log(`Stored log: ${log.event} from ${log.location} by user ${claimsData.user.email}`);

    // Check if we need to create an alert for critical/warning events
    if (severity === 'critical' || severity === 'warning') {
      const { error: alertError } = await supabase
        .from('alerts')
        .insert({
          log_id: insertedLog.id,
          title: log.event,
          description: `${log.system} at ${log.location} - Source: ${log.source || 'Unknown'}`,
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
