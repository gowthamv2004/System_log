import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Windows Event Log structure
interface WindowsEventLog {
  eventId?: number;
  source?: string;
  level?: string;
  message?: string;
  timestamp?: string;
  computer?: string;
  category?: string;
  user?: string | null;
  processId?: number;
  threadId?: number;
  logType?: string;
  rawData?: Record<string, unknown>;
}

// Input validation constants
const MAX_EVENTS_PER_REQUEST = 100;
const MAX_MESSAGE_LENGTH = 5000;
const MAX_STRING_LENGTH = 500;

// Validate a single event
function validateEvent(event: unknown, index: number): { valid: boolean; error?: string; data?: WindowsEventLog } {
  if (!event || typeof event !== 'object') {
    return { valid: false, error: `Event at index ${index} must be an object` };
  }

  const e = event as Record<string, unknown>;

  // Sanitize and validate fields
  const sanitized: WindowsEventLog = {};

  if (e.eventId !== undefined) {
    if (typeof e.eventId !== 'number' || e.eventId < 0 || e.eventId > 65535) {
      return { valid: false, error: `Event ${index}: eventId must be a number between 0 and 65535` };
    }
    sanitized.eventId = e.eventId;
  }

  if (e.source !== undefined) {
    if (typeof e.source !== 'string') {
      return { valid: false, error: `Event ${index}: source must be a string` };
    }
    sanitized.source = e.source.slice(0, MAX_STRING_LENGTH);
  }

  if (e.level !== undefined) {
    if (typeof e.level !== 'string') {
      return { valid: false, error: `Event ${index}: level must be a string` };
    }
    sanitized.level = e.level.slice(0, 50);
  }

  if (e.message !== undefined) {
    if (typeof e.message !== 'string') {
      return { valid: false, error: `Event ${index}: message must be a string` };
    }
    sanitized.message = e.message.slice(0, MAX_MESSAGE_LENGTH);
  }

  if (e.timestamp !== undefined) {
    if (typeof e.timestamp !== 'string') {
      return { valid: false, error: `Event ${index}: timestamp must be a string` };
    }
    sanitized.timestamp = e.timestamp.slice(0, 50);
  }

  if (e.computer !== undefined) {
    if (typeof e.computer !== 'string') {
      return { valid: false, error: `Event ${index}: computer must be a string` };
    }
    sanitized.computer = e.computer.slice(0, MAX_STRING_LENGTH);
  }

  if (e.category !== undefined && e.category !== null) {
    if (typeof e.category !== 'string') {
      return { valid: false, error: `Event ${index}: category must be a string` };
    }
    sanitized.category = e.category.slice(0, MAX_STRING_LENGTH);
  }

  if (e.user !== undefined && e.user !== null) {
    if (typeof e.user !== 'string') {
      return { valid: false, error: `Event ${index}: user must be a string` };
    }
    sanitized.user = e.user.slice(0, MAX_STRING_LENGTH);
  }

  if (e.logType !== undefined) {
    if (typeof e.logType !== 'string') {
      return { valid: false, error: `Event ${index}: logType must be a string` };
    }
    sanitized.logType = e.logType.slice(0, 100);
  }

  // Raw data is optional, just ensure it's an object if present
  if (e.rawData !== undefined && typeof e.rawData === 'object') {
    sanitized.rawData = e.rawData as Record<string, unknown>;
  }

  return { valid: true, data: sanitized };
}

type LogCategory = "system" | "security" | "application" | "network" | "service" | "user";

function getLogCategory(event: WindowsEventLog): LogCategory {
  const source = (event.source || '').toLowerCase();
  const message = (event.message || '').toLowerCase();
  const logType = (event.logType || '').toLowerCase();
  const combined = `${source} ${message}`;
  
  // Security logs
  if (logType === 'security' || source.includes('security') || 
      source.includes('audit') || source.includes('sysmon') ||
      source.includes('defender') || source.includes('firewall') ||
      combined.includes('logon') || combined.includes('login') ||
      combined.includes('authentication') || combined.includes('password') ||
      combined.includes('privilege') || combined.includes('access')) {
    return 'security';
  }
  
  // User activity
  if (combined.includes('user account') || combined.includes('user created') ||
      combined.includes('user deleted') || combined.includes('password change') ||
      combined.includes('role') || combined.includes('permission')) {
    return 'user';
  }
  
  // Network logs
  if (source.includes('tcpip') || source.includes('dns') || 
      source.includes('dhcp') || source.includes('network') ||
      source.includes('vpn') || source.includes('wlan') ||
      combined.includes('connection') || combined.includes('firewall')) {
    return 'network';
  }
  
  // Service logs
  if (source.includes('service control') || source.includes('scm') ||
      combined.includes('service started') || combined.includes('service stopped')) {
    return 'service';
  }
  
  // Application logs
  if (logType === 'application' || source.includes('application') ||
      source.includes('edge') || source.includes('chrome')) {
    return 'application';
  }
  
  return 'system';
}

function mapSeverity(level: string): 'info' | 'warning' | 'critical' | 'success' {
  const normalizedLevel = level?.toLowerCase() || '';
  
  if (normalizedLevel === 'critical' || normalizedLevel === 'error') {
    return 'critical';
  }
  if (normalizedLevel === 'warning') {
    return 'warning';
  }
  if (normalizedLevel === 'verbose' || normalizedLevel === 'debug') {
    return 'success';
  }
  return 'info';
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const expectedApiKey = Deno.env.get('SUPABASE_ANON_KEY');
  
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  try {
    // API key authentication for external agents (PowerShell script)
    // The apikey header is validated against the Supabase anon key
    const apiKey = req.headers.get('apikey');
    
    if (!apiKey || apiKey !== expectedApiKey) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized: Invalid or missing API key' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (req.method === 'POST') {
      const body = await req.json();
      
      // Handle both single event and batch events
      let events: unknown[] = [];
      if (body.events && Array.isArray(body.events)) {
        events = body.events;
      } else if (body.event) {
        events = [body.event];
      } else if (!body.events && !body.event) {
        // If body itself looks like an event
        events = [body];
      }

      // Validate event count
      if (events.length === 0) {
        return new Response(
          JSON.stringify({ error: 'No events provided' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (events.length > MAX_EVENTS_PER_REQUEST) {
        return new Response(
          JSON.stringify({ error: `Maximum ${MAX_EVENTS_PER_REQUEST} events per request` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Validate and sanitize all events
      const validatedEvents: WindowsEventLog[] = [];
      for (let i = 0; i < events.length; i++) {
        const validation = validateEvent(events[i], i);
        if (!validation.valid) {
          return new Response(
            JSON.stringify({ error: validation.error }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        validatedEvents.push(validation.data!);
      }

      console.log(`Received ${validatedEvents.length} validated Windows event(s)`);

      const processedLogs = [];
      const alertsToCreate = [];
      
      for (const event of validatedEvents) {
        const category = getLogCategory(event);
        const severity = mapSeverity(event.level || 'Information');
        
        // Extract hostname from rawData.originalComputer if available
        const rawData = event.rawData || {};
        const hostname = (rawData.originalComputer as string) || event.computer || 'Unknown';
        const locationName = event.computer || 'Unknown';
        
        const logEntry = {
          timestamp: event.timestamp || new Date().toISOString(),
          location: locationName,
          system: event.logType || event.source || 'Windows',  // Use logType (Security/System/Application) as system
          event: event.message || `Event ID: ${event.eventId}`,
          severity,
          source: event.source || 'Windows Event Log',  // Provider name as source
          device_name: hostname,  // Real computer hostname
          raw_data: {
            eventId: event.eventId,
            category: event.category,
            logType: event.logType,
            processId: event.processId,
            threadId: event.threadId,
            analysisCategory: category,
            user: event.user,
            originalComputer: hostname,
            ...rawData,
          },
          threat_score: severity === 'critical' ? 80 : severity === 'warning' ? 50 : 10,
        };

        processedLogs.push(logEntry);

        // Create alert for critical/warning events
        if (severity === 'critical' || severity === 'warning') {
          alertsToCreate.push({
            title: logEntry.event.slice(0, 200),
            description: `${logEntry.source} on ${hostname}`,
            severity,
            location: locationName,
          });
        }
      }

      // Batch insert logs
      const { data: insertedLogs, error: logsError } = await supabase
        .from('security_logs')
        .insert(processedLogs)
        .select('id');

      if (logsError) {
        console.error('Error inserting logs:', logsError);
        throw logsError;
      }

      // Create alerts with log IDs
      if (alertsToCreate.length > 0 && insertedLogs) {
        const alertsWithLogIds = alertsToCreate.map((alert, index) => ({
          ...alert,
          log_id: insertedLogs[index]?.id,
        })).filter(a => a.log_id);

        if (alertsWithLogIds.length > 0) {
          const { error: alertsError } = await supabase
            .from('alerts')
            .insert(alertsWithLogIds);

          if (alertsError) {
            console.error('Error creating alerts:', alertsError);
          }
        }
      }

      console.log(`Processed ${processedLogs.length} Windows events, created ${alertsToCreate.length} alerts`);

      return new Response(
        JSON.stringify({
          success: true,
          processed: processedLogs.length,
          alerts: alertsToCreate.length,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (req.method === 'GET') {
      // Status endpoint
      return new Response(
        JSON.stringify({
          status: 'active',
          message: 'Windows Event Log collector is running',
          endpoints: {
            POST: 'Submit Windows events',
            GET: 'Status check',
          },
          limits: {
            maxEventsPerRequest: MAX_EVENTS_PER_REQUEST,
            maxMessageLength: MAX_MESSAGE_LENGTH,
          },
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: unknown) {
    console.error('Error processing Windows events:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
