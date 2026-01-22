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
    { event: 'User authentication successful: admin@company.com', severity: 'success' },
    { event: 'Failed login attempt: unknown_user (3 attempts)', severity: 'warning' },
    { event: 'Account locked out: john.doe after 5 failed attempts', severity: 'critical' },
    { event: 'Password changed for user: sarah.smith', severity: 'info' },
    { event: 'New user account created: new.employee', severity: 'info' },
    { event: 'Privilege escalation detected: user to admin', severity: 'critical' },
    { event: 'Security policy updated: password complexity enabled', severity: 'info' },
    { event: 'Audit policy changed by administrator', severity: 'warning' },
    { event: 'Suspicious login from unusual location: 192.168.1.100', severity: 'warning' },
    { event: 'Brute force attack detected from IP: 45.33.32.156', severity: 'critical' },
  ],
  application: [
    { event: 'Microsoft Edge started successfully', severity: 'info' },
    { event: 'Chrome browser crash detected - memory exhaustion', severity: 'warning' },
    { event: 'Microsoft Office Word application started', severity: 'info' },
    { event: 'Visual Studio Code update installed', severity: 'success' },
    { event: 'Application error: Outlook.exe stopped responding', severity: 'warning' },
    { event: 'Teams meeting connection established', severity: 'success' },
    { event: 'Firefox: SSL certificate verification failed', severity: 'warning' },
    { event: 'Application crash: explorer.exe - Access violation', severity: 'critical' },
    { event: 'Slack desktop app connected to workspace', severity: 'success' },
    { event: 'Zoom client updated to version 5.16.0', severity: 'info' },
  ],
  service: [
    { event: 'Windows Defender Antivirus service started', severity: 'success' },
    { event: 'Print Spooler service stopped unexpectedly', severity: 'warning' },
    { event: 'SQL Server service restarted automatically', severity: 'warning' },
    { event: 'IIS Web Server service started', severity: 'success' },
    { event: 'Background Intelligent Transfer Service running', severity: 'info' },
    { event: 'Windows Search service indexing completed', severity: 'success' },
    { event: 'Remote Desktop Services accepting connections', severity: 'info' },
    { event: 'Suspicious service installed: cryptominer.exe', severity: 'critical' },
    { event: 'Docker Desktop service initialized', severity: 'success' },
    { event: 'VMware Tools service updated', severity: 'info' },
  ],
  network: [
    { event: 'Network adapter connected: Ethernet0', severity: 'success' },
    { event: 'WiFi connected to network: Corporate-5G', severity: 'success' },
    { event: 'VPN tunnel established: company-vpn.com', severity: 'success' },
    { event: 'DNS resolution failed for api.suspicious-domain.xyz', severity: 'warning' },
    { event: 'Firewall blocked inbound connection from 185.220.101.1', severity: 'warning' },
    { event: 'Network interface disconnected: WiFi', severity: 'info' },
    { event: 'Outbound connection blocked to known malware C2 server', severity: 'critical' },
    { event: 'DHCP lease renewed: 192.168.1.50', severity: 'info' },
    { event: 'Port scan detected from external IP: 45.33.32.156', severity: 'critical' },
    { event: 'SSL/TLS handshake completed with mail.company.com', severity: 'success' },
  ],
  user_activity: [
    { event: 'User logon: john.doe at workstation WS-001', severity: 'info' },
    { event: 'User logoff: sarah.smith from RDP session', severity: 'info' },
    { event: 'File accessed: Confidential_Report.xlsx', severity: 'info' },
    { event: 'USB device connected: SanDisk USB Drive', severity: 'warning' },
    { event: 'Screen locked by user after 5 minutes idle', severity: 'info' },
    { event: 'Bulk file deletion detected: 150 files removed', severity: 'warning' },
    { event: 'User permission modified: added to Admins group', severity: 'warning' },
    { event: 'Remote session started from home network', severity: 'info' },
    { event: 'Sensitive data copied to external drive', severity: 'critical' },
    { event: 'After-hours login detected: 2:30 AM local time', severity: 'warning' },
  ],
};

const systems = [
  'WORKSTATION-001', 'WORKSTATION-002', 'SERVER-DC01', 'SERVER-WEB01',
  'LAPTOP-ADMIN', 'DESKTOP-HR01', 'SERVER-DB01', 'WORKSTATION-DEV',
  'LAPTOP-SALES01', 'SERVER-FILE01'
];

const sources = [
  'Windows Event Log', 'Security Center', 'Windows Defender',
  'Application Monitor', 'Network Monitor', 'User Activity Tracker',
  'Service Manager', 'Firewall', 'Audit Log', 'System Monitor'
];

function getRandomElement<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

const locations = [
  'Delhi HQ', 'Mumbai Sector', 'Bangalore Center', 'Chennai Office',
  'Kolkata Unit', 'Hyderabad Unit'
];

function generateLog(location?: string, deviceId?: string, deviceName?: string) {
  const categories = Object.keys(logTemplates) as (keyof typeof logTemplates)[];
  const category = getRandomElement(categories);
  const template = getRandomElement(logTemplates[category]);
  const logLocation = location || getRandomElement(locations);
  
  return {
    event: template.event,
    severity: template.severity,
    system: getRandomElement(systems),
    location: logLocation,
    source: getRandomElement(sources),
    device_id: deviceId || null,
    device_name: deviceName || null,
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

    console.log(`Generate logs requested by user: ${claimsData.user.email}`);

    // Validate request body
    const body = await req.json().catch(() => ({}));
    let count = body.count ?? 10;
    const location = body.location;
    const deviceId = body.device_id;
    const deviceName = body.device_name;

    // Validate count
    if (typeof count !== 'number' || count < 1) {
      count = 10;
    }
    count = Math.min(count, 50); // Max 50 logs per request

    // Validate location if provided
    if (location !== undefined && typeof location !== 'string') {
      return new Response(
        JSON.stringify({ error: 'location must be a string' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const sanitizedLocation = location ? location.slice(0, 200) : undefined;
    const sanitizedDeviceName = deviceName ? deviceName.slice(0, 200) : undefined;

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const logs = Array.from({ length: count }, () => generateLog(sanitizedLocation, deviceId, sanitizedDeviceName));
    
    const { data, error } = await supabase
      .from('security_logs')
      .insert(logs)
      .select();

    if (error) throw error;

    // Create alerts for critical/warning events
    const alertLogs = logs.filter(l => l.severity === 'critical' || l.severity === 'warning');
    if (alertLogs.length > 0 && data) {
      const alerts = alertLogs.map((log, index) => {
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

    console.log(`Generated ${logs.length} sample logs for ${sanitizedLocation || 'random locations'}`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        count: logs.length, 
        location: sanitizedLocation || 'random',
        message: `Generated ${logs.length} test logs`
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
