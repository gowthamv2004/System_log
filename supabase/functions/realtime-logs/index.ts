import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Simulated log data for different CRPF locations
const locations = [
  { name: "Delhi HQ", systems: ["Firewall-01", "Server-DB-01", "IDS-Main", "VPN-Gateway"] },
  { name: "Mumbai Sector", systems: ["Firewall-02", "Server-DB-02", "Router-Core", "Mail-Server"] },
  { name: "Kolkata Unit", systems: ["Firewall-03", "Endpoint-156", "IDS-Secondary", "Backup-Srv"] },
  { name: "Chennai Office", systems: ["Firewall-04", "Server-Web-01", "DNS-Primary", "LDAP-Server"] },
  { name: "Bangalore Center", systems: ["Firewall-05", "Server-DB-03", "Proxy-Main", "Antivirus-Srv"] },
  { name: "Hyderabad Unit", systems: ["Firewall-06", "Server-App-01", "WAF-01", "SIEM-Collector"] },
];

// Original security events
const securityEventTypes = [
  { event: "Failed login attempt detected", severity: "warning" },
  { event: "Successful authentication", severity: "info" },
  { event: "Firewall rule triggered", severity: "warning" },
  { event: "System health check passed", severity: "success" },
  { event: "Unusual network traffic detected", severity: "warning" },
  { event: "Port scan blocked", severity: "critical" },
  { event: "Brute force attack detected", severity: "critical" },
  { event: "Configuration backup completed", severity: "success" },
  { event: "Certificate renewal successful", severity: "success" },
  { event: "Malware signature updated", severity: "info" },
  { event: "Unauthorized access attempt blocked", severity: "critical" },
  { event: "Database connection established", severity: "info" },
  { event: "Service restarted successfully", severity: "success" },
  { event: "Intrusion detection alert", severity: "critical" },
  { event: "SSL handshake failure", severity: "warning" },
  { event: "User session timeout", severity: "info" },
  { event: "Packet inspection completed", severity: "info" },
  { event: "DDoS mitigation activated", severity: "critical" },
  { event: "VPN tunnel established", severity: "success" },
  { event: "Phishing email quarantined", severity: "warning" },
];

// Windows Event Log style events - simulating real Windows events
const windowsEventSources = [
  "Microsoft-Windows-Security-Auditing",
  "Microsoft-Windows-Kernel-General",
  "Microsoft-Windows-IsolatedUserMode",
  "Microsoft-Windows-Sysmon",
  "Microsoft-Windows-TaskScheduler",
  "Microsoft-Windows-WindowsUpdateClient",
  "Microsoft-Windows-DNS-Client",
  "Microsoft-Windows-WLAN-AutoConfig",
  "Software Protection Platform Service",
  "Service Control Manager",
  "Application Error",
  "Windows Error Reporting",
];

// Browser/Application events
const applicationEvents = [
  { source: "Edge", events: [
    { event: "Browser started", severity: "info", category: "Application" },
    { event: "New tab opened: google.com", severity: "info", category: "Navigation" },
    { event: "Download started: document.pdf", severity: "info", category: "Download" },
    { event: "Extension loaded: uBlock Origin", severity: "info", category: "Extension" },
    { event: "Browsing history cleared", severity: "warning", category: "Privacy" },
    { event: "Password saved for facebook.com", severity: "info", category: "Credential" },
    { event: "Popup blocked from malicious-site.com", severity: "warning", category: "Security" },
    { event: "Certificate error on suspicious-site.xyz", severity: "critical", category: "Security" },
    { event: "Browser crashed and recovered", severity: "warning", category: "Stability" },
    { event: "InPrivate browsing session started", severity: "info", category: "Privacy" },
  ]},
  { source: "Chrome", events: [
    { event: "Browser launched", severity: "info", category: "Application" },
    { event: "Navigated to: youtube.com", severity: "info", category: "Navigation" },
    { event: "Form autofilled on amazon.com", severity: "info", category: "Autofill" },
    { event: "Safe Browsing blocked access to phishing site", severity: "critical", category: "Security" },
    { event: "Extension install attempted", severity: "warning", category: "Extension" },
    { event: "Sync completed with Google account", severity: "success", category: "Sync" },
    { event: "Memory usage high - tabs suspended", severity: "warning", category: "Performance" },
    { event: "Developer tools opened", severity: "info", category: "Debug" },
    { event: "JavaScript error on page", severity: "warning", category: "Error" },
    { event: "Incognito window opened", severity: "info", category: "Privacy" },
  ]},
  { source: "Firefox", events: [
    { event: "Browser process started", severity: "info", category: "Application" },
    { event: "Add-on updated: NoScript", severity: "info", category: "Extension" },
    { event: "Tracking protection blocked content", severity: "info", category: "Privacy" },
    { event: "Container tab opened", severity: "info", category: "Privacy" },
    { event: "Bookmark synced", severity: "success", category: "Sync" },
  ]},
];

// System/Service events
const systemEvents = [
  { source: "Microsoft-Windows-Security-Auditing", events: [
    { event: "An account was successfully logged on", severity: "info", eventId: 4624 },
    { event: "An account failed to log on", severity: "warning", eventId: 4625 },
    { event: "User Account Management: Account created", severity: "info", eventId: 4720 },
    { event: "Special privileges assigned to new logon", severity: "info", eventId: 4672 },
    { event: "A logon was attempted using explicit credentials", severity: "warning", eventId: 4648 },
    { event: "An attempt was made to access an object", severity: "info", eventId: 4663 },
    { event: "The audit log was cleared", severity: "critical", eventId: 1102 },
    { event: "A user account was locked out", severity: "warning", eventId: 4740 },
  ]},
  { source: "Microsoft-Windows-Kernel-General", events: [
    { event: "The operating system started", severity: "info", eventId: 12 },
    { event: "The operating system is shutting down", severity: "info", eventId: 13 },
    { event: "System time was changed", severity: "warning", eventId: 1 },
    { event: "Power transition occurred", severity: "info", eventId: 20 },
  ]},
  { source: "Microsoft-Windows-Sysmon", events: [
    { event: "Process Create: powershell.exe", severity: "info", eventId: 1 },
    { event: "Network connection detected to 192.168.1.1", severity: "info", eventId: 3 },
    { event: "File created: C:\\Windows\\Temp\\suspicious.exe", severity: "warning", eventId: 11 },
    { event: "Registry value set: Run key modified", severity: "warning", eventId: 13 },
    { event: "WMI event subscription detected", severity: "critical", eventId: 19 },
    { event: "DNS query: malware-c2-server.com", severity: "critical", eventId: 22 },
  ]},
  { source: "Software Protection Platform Service", events: [
    { event: "Windows license validated successfully", severity: "success", eventId: 1003 },
    { event: "License notification scheduled", severity: "info", eventId: 1066 },
    { event: "Activation status check completed", severity: "info", eventId: 8198 },
  ]},
  { source: "Service Control Manager", events: [
    { event: "The Windows Defender service entered the running state", severity: "success", eventId: 7036 },
    { event: "The Windows Update service entered the stopped state", severity: "info", eventId: 7036 },
    { event: "Service failed to start due to timeout", severity: "warning", eventId: 7000 },
    { event: "A service has crashed unexpectedly", severity: "critical", eventId: 7034 },
  ]},
  { source: "Microsoft-Windows-TaskScheduler", events: [
    { event: "Task Scheduler started scheduled task: WindowsBackup", severity: "info", eventId: 100 },
    { event: "Scheduled task completed successfully", severity: "success", eventId: 102 },
    { event: "Task failed to start due to missing dependencies", severity: "warning", eventId: 101 },
  ]},
  { source: "Microsoft-Windows-IsolatedUserMode", events: [
    { event: "Credential Guard initialized", severity: "info", eventId: 12 },
    { event: "Secure kernel mode enabled", severity: "success", eventId: 14 },
    { event: "Virtual Secure Mode started", severity: "info", eventId: 1 },
  ]},
  { source: "Microsoft-Windows-WindowsUpdateClient", events: [
    { event: "Installing update KB5034441", severity: "info", eventId: 19 },
    { event: "Update installation successful", severity: "success", eventId: 20 },
    { event: "Restart required to complete update", severity: "warning", eventId: 21 },
    { event: "Update failed with error 0x80070005", severity: "critical", eventId: 20 },
  ]},
];

// Computer names for simulation
const computerNames = [
  "DESKTOP-GOWTHAM",
  "LAPTOP-ANALYST01",
  "WORKSTATION-SEC",
  "SERVER-DC01",
  "ADMIN-PC",
  "DEV-MACHINE",
];

const users = [
  "GOWTHAM",
  "Administrator",
  "SYSTEM",
  "NetworkService",
  "LocalService",
  "analyst01",
  "admin",
];

// Generate a standard security log entry
const generateSecurityLogEntry = () => {
  const location = locations[Math.floor(Math.random() * locations.length)];
  const system = location.systems[Math.floor(Math.random() * location.systems.length)];
  const eventType = securityEventTypes[Math.floor(Math.random() * securityEventTypes.length)];
  const now = new Date();
  
  return {
    id: crypto.randomUUID(),
    timestamp: now.toISOString(),
    location: location.name,
    system: system,
    event: eventType.event,
    severity: eventType.severity,
    source: Math.random() > 0.3 
      ? `${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}.${Math.floor(Math.random() * 256)}`
      : "System",
    logType: "security",
  };
};

// Generate a Windows Event Log style entry
const generateWindowsEventLogEntry = () => {
  const now = new Date();
  const computer = computerNames[Math.floor(Math.random() * computerNames.length)];
  const user = users[Math.floor(Math.random() * users.length)];
  
  // 60% chance for system events, 40% for application/browser events
  const isSystemEvent = Math.random() > 0.4;
  
  if (isSystemEvent) {
    const sourceGroup = systemEvents[Math.floor(Math.random() * systemEvents.length)];
    const event = sourceGroup.events[Math.floor(Math.random() * sourceGroup.events.length)];
    
    return {
      id: crypto.randomUUID(),
      timestamp: now.toISOString(),
      location: computer,
      system: sourceGroup.source,
      event: event.event,
      severity: event.severity,
      source: user,
      logType: "windows",
      rawData: {
        eventId: event.eventId,
        computer: computer,
        user: user,
        category: "System",
        level: event.severity === 'critical' ? 'Error' : event.severity === 'warning' ? 'Warning' : 'Information',
      },
    };
  } else {
    const appGroup = applicationEvents[Math.floor(Math.random() * applicationEvents.length)];
    const event = appGroup.events[Math.floor(Math.random() * appGroup.events.length)];
    
    return {
      id: crypto.randomUUID(),
      timestamp: now.toISOString(),
      location: computer,
      system: appGroup.source,
      event: event.event,
      severity: event.severity,
      source: user,
      logType: "application",
      rawData: {
        computer: computer,
        user: user,
        category: event.category,
        level: event.severity === 'critical' ? 'Error' : event.severity === 'warning' ? 'Warning' : 'Information',
      },
    };
  }
};

// Combined log generator - 50/50 split between security and Windows events
const generateLogEntry = () => {
  return Math.random() > 0.5 ? generateSecurityLogEntry() : generateWindowsEventLogEntry();
};

serve(async (req) => {
  const { headers } = req;
  const upgradeHeader = headers.get("upgrade") || "";

  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // Check for WebSocket upgrade
  if (upgradeHeader.toLowerCase() !== "websocket") {
    return new Response("Expected WebSocket connection", { 
      status: 400,
      headers: corsHeaders 
    });
  }

  const { socket, response } = Deno.upgradeWebSocket(req);
  
  let intervalId: number | undefined;

  socket.onopen = () => {
    console.log("WebSocket connection opened");
    
    // Send initial batch of logs (mix of security and Windows events)
    const initialLogs = Array.from({ length: 8 }, () => generateLogEntry());
    socket.send(JSON.stringify({
      type: "initial",
      logs: initialLogs
    }));

    // Start sending real-time logs every 1-4 seconds
    const sendLog = () => {
      if (socket.readyState === WebSocket.OPEN) {
        const log = generateLogEntry();
        console.log(`Sending ${log.logType} log: ${log.event} from ${log.system}`);
        socket.send(JSON.stringify({
          type: "log",
          data: log
        }));
      }
    };

    // Random interval between 1-4 seconds for realistic streaming
    const scheduleNextLog = () => {
      const delay = 1000 + Math.random() * 3000;
      intervalId = setTimeout(() => {
        sendLog();
        scheduleNextLog();
      }, delay);
    };

    scheduleNextLog();
  };

  socket.onmessage = (event) => {
    console.log("Received message:", event.data);
    try {
      const message = JSON.parse(event.data);
      
      if (message.type === "ping") {
        socket.send(JSON.stringify({ type: "pong" }));
      } else if (message.type === "filter") {
        // Could handle filtering here in the future
        console.log("Filter requested:", message.filter);
      }
    } catch (error) {
      console.error("Error parsing message:", error);
    }
  };

  socket.onerror = (error) => {
    console.error("WebSocket error:", error);
  };

  socket.onclose = () => {
    console.log("WebSocket connection closed");
    if (intervalId) {
      clearTimeout(intervalId);
    }
  };

  return response;
});
