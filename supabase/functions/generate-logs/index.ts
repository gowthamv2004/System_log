import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const logTemplates = {
  system: [
    { event: 'System startup completed successfully', severity: 'info' },
    { event: 'Kernel power event - system resumed from sleep', severity: 'info' },
    { event: 'Windows Update service started', severity: 'info' },
    { event: 'Driver loaded: Intel(R) Network Adapter', severity: 'success' },
    { event: 'Service Control Manager: Windows Defender started', severity: 'success' },
    { event: 'Disk write cache enabled on volume C:', severity: 'info' },
    { event: 'System clock synchronized with time.windows.com', severity: 'success' },
    { event: 'Critical: Kernel power failure detected', severity: 'critical' },
    { event: 'Warning: Low memory condition detected', severity: 'warning' },
    { event: 'BSOD recovered: IRQL_NOT_LESS_OR_EQUAL', severity: 'critical' },
  ],
  security: [
    { event: 'User authentication successful', severity: 'success' },
    { event: 'Failed login attempt (3 attempts)', severity: 'warning' },
    { event: 'Account locked out after 5 failed attempts', severity: 'critical' },
    { event: 'Password changed for current user', severity: 'info' },
    { event: 'Privilege escalation detected', severity: 'critical' },
    { event: 'Security policy updated: password complexity enabled', severity: 'info' },
    { event: 'Audit policy changed by administrator', severity: 'warning' },
    { event: 'Suspicious login from unusual location', severity: 'warning' },
    { event: 'Brute force attack detected', severity: 'critical' },
  ],
  application: [
    { event: 'Browser started successfully', severity: 'info' },
    { event: 'Application crash detected - memory exhaustion', severity: 'warning' },
    { event: 'Office application started', severity: 'info' },
    { event: 'Application update installed', severity: 'success' },
    { event: 'Application stopped responding', severity: 'warning' },
    { event: 'SSL certificate verification failed', severity: 'warning' },
    { event: 'Application crash: Access violation', severity: 'critical' },
    { event: 'Desktop app connected to workspace', severity: 'success' },
    { event: 'Client updated to latest version', severity: 'info' },
  ],
  service: [
    { event: 'Antivirus service started', severity: 'success' },
    { event: 'Print Spooler service stopped unexpectedly', severity: 'warning' },
    { event: 'Database service restarted automatically', severity: 'warning' },
    { event: 'Web Server service started', severity: 'success' },
    { event: 'Background transfer service running', severity: 'info' },
    { event: 'Search service indexing completed', severity: 'success' },
    { event: 'Remote Desktop Services accepting connections', severity: 'info' },
    { event: 'Suspicious service installed', severity: 'critical' },
    { event: 'Container service initialized', severity: 'success' },
    { event: 'VM Tools service updated', severity: 'info' },
  ],
  network: [
    { event: 'Network adapter connected: Ethernet0', severity: 'success' },
    { event: 'WiFi connected to network', severity: 'success' },
    { event: 'VPN tunnel established', severity: 'success' },
    { event: 'DNS resolution failed', severity: 'warning' },
    { event: 'Firewall blocked inbound connection', severity: 'warning' },
    { event: 'Network interface disconnected', severity: 'info' },
    { event: 'Outbound connection blocked to known malware server', severity: 'critical' },
    { event: 'DHCP lease renewed', severity: 'info' },
    { event: 'Port scan detected from external IP', severity: 'critical' },
    { event: 'SSL/TLS handshake completed', severity: 'success' },
  ],
  user_activity: [
    { event: 'User logon', severity: 'info' },
    { event: 'User logoff', severity: 'info' },
    { event: 'File accessed', severity: 'info' },
    { event: 'USB device connected', severity: 'warning' },
    { event: 'Screen locked after idle', severity: 'info' },
    { event: 'Bulk file deletion detected', severity: 'warning' },
    { event: 'User permission modified', severity: 'warning' },
    { event: 'Remote session started', severity: 'info' },
    { event: 'Sensitive data copied to external drive', severity: 'critical' },
    { event: 'After-hours login detected', severity: 'warning' },
  ],
};

const sources = [
  'Windows Event Log', 'Security Center', 'Windows Defender',
  'Application Monitor', 'Network Monitor', 'User Activity Tracker',
  'Service Manager', 'Firewall', 'Audit Log', 'System Monitor'
];

function getRandomElement<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

interface GenerateOptions {
  location: string;
  deviceId: string | null;
  deviceName: string | null;
}

function generateLog(options: GenerateOptions) {
  const categories = Object.keys(logTemplates) as (keyof typeof logTemplates)[];
  const category = getRandomElement(categories);
  const template = getRandomElement(logTemplates[category]);
  
  return {
    event: template.event,
    severity: template.severity,
    system: options.deviceName || 'Unknown Device',
    location: options.location,
    source: getRandomElement(sources),
    device_id: options.deviceId,
    device_name: options.deviceName,
    raw_data: {
      category,
      logType: category === 'security' ? 'Security' : 
               category === 'application' ? 'Application' : 
               category === 'system' ? 'System' : 'ForwardedEvents',
      eventId: Math.floor(Math.random() * 10000),
      provider: getRandomElement(sources),
      timestamp: new Date().toISOString(),
      generated: true,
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

    const userId = claimsData.user.id;
    console.log(`Generate logs requested by user: ${claimsData.user.email}`);

    // Validate request body
    const body = await req.json().catch(() => ({}));
    let count = body.count ?? 5;
    const deviceId = body.device_id || null;
    const deviceName = body.device_name || null;

    // Validate count
    if (typeof count !== 'number' || count < 1) {
      count = 5;
    }
    count = Math.min(count, 20); // Max 20 logs per request

    // Fetch user profile to get location
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    const { data: profile } = await supabase
      .from('profiles')
      .select('location')
      .eq('user_id', userId)
      .single();
    
    const { data: roleData } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userId)
      .single();

    const isAdmin = roleData?.role === 'admin';
    const userLocation = profile?.location || 'Delhi HQ';
    
    // For admins, use passed location or default to Delhi HQ
    // For regular users, ALWAYS use their profile location (enforce ownership)
    const logLocation = isAdmin 
      ? (body.location || 'Delhi HQ')
      : userLocation;

    const sanitizedDeviceName = deviceName ? String(deviceName).slice(0, 200) : null;

    const logs = Array.from({ length: count }, () => generateLog({
      location: logLocation,
      deviceId,
      deviceName: sanitizedDeviceName,
    }));
    
    const { data, error } = await supabase
      .from('security_logs')
      .insert(logs)
      .select();

    if (error) throw error;

    // Create alerts for critical/warning events
    const alertLogs = logs.filter(l => l.severity === 'critical' || l.severity === 'warning');
    if (alertLogs.length > 0 && data) {
      const alerts = alertLogs.map((log) => {
        const matchingLog = data.find(d => d.event === log.event && d.location === log.location);
        return {
          log_id: matchingLog?.id,
          title: log.event,
          description: `${log.system} at ${log.location} - Source: ${log.source}`,
          severity: log.severity,
          location: log.location,
        };
      }).filter(a => a.log_id);

      if (alerts.length > 0) {
        await supabase.from('alerts').insert(alerts);
      }
    }

    console.log(`Generated ${logs.length} logs for ${logLocation} (device: ${sanitizedDeviceName || 'none'})`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        count: logs.length, 
        location: logLocation,
        device_name: sanitizedDeviceName,
        message: `Generated ${logs.length} logs for ${logLocation}`
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error generating logs:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
