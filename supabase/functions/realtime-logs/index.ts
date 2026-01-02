import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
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
  
  // Create Supabase client for realtime subscription
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, supabaseKey);

  let realtimeChannel: ReturnType<typeof supabase.channel> | null = null;

  socket.onopen = async () => {
    console.log("WebSocket connection opened - Real-time only mode");
    
    // Fetch recent logs from database
    const { data: recentLogs, error } = await supabase
      .from("security_logs")
      .select("*")
      .order("timestamp", { ascending: false })
      .limit(50);

    if (error) {
      console.error("Error fetching recent logs:", error);
    } else if (recentLogs && recentLogs.length > 0) {
      console.log(`Sending ${recentLogs.length} recent logs`);
      socket.send(JSON.stringify({
        type: "initial",
        logs: recentLogs.reverse() // Send oldest first
      }));
    } else {
      console.log("No existing logs found");
      socket.send(JSON.stringify({
        type: "initial",
        logs: []
      }));
    }

    // Subscribe to real-time database changes
    realtimeChannel = supabase
      .channel("security-logs-realtime")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "security_logs",
        },
        (payload) => {
          console.log("New log received from database:", payload.new);
          if (socket.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({
              type: "log",
              data: payload.new
            }));
          }
        }
      )
      .subscribe((status) => {
        console.log("Realtime subscription status:", status);
      });
  };

  socket.onmessage = (event) => {
    console.log("Received message:", event.data);
    try {
      const message = JSON.parse(event.data);
      
      if (message.type === "ping") {
        socket.send(JSON.stringify({ type: "pong" }));
      } else if (message.type === "filter") {
        console.log("Filter requested:", message.filter);
      }
    } catch (error) {
      console.error("Error parsing message:", error);
    }
  };

  socket.onerror = (error) => {
    console.error("WebSocket error:", error);
  };

  socket.onclose = async () => {
    console.log("WebSocket connection closed");
    if (realtimeChannel) {
      await supabase.removeChannel(realtimeChannel);
    }
  };

  return response;
});
