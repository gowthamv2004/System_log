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

const eventTypes = [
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

const generateLogEntry = () => {
  const location = locations[Math.floor(Math.random() * locations.length)];
  const system = location.systems[Math.floor(Math.random() * location.systems.length)];
  const eventType = eventTypes[Math.floor(Math.random() * eventTypes.length)];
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
  };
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
    
    // Send initial batch of logs
    const initialLogs = Array.from({ length: 5 }, () => generateLogEntry());
    socket.send(JSON.stringify({
      type: "initial",
      logs: initialLogs
    }));

    // Start sending real-time logs every 2-5 seconds
    const sendLog = () => {
      if (socket.readyState === WebSocket.OPEN) {
        const log = generateLogEntry();
        console.log(`Sending log: ${log.event} from ${log.location}`);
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
