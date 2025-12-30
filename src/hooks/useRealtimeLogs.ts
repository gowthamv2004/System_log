import { useState, useEffect, useCallback, useRef } from "react";

export interface LogEntry {
  id: string;
  timestamp: string;
  location: string;
  system: string;
  event: string;
  severity: "critical" | "warning" | "info" | "success";
  source: string;
}

interface UseRealtimeLogsReturn {
  logs: LogEntry[];
  isConnected: boolean;
  isConnecting: boolean;
  error: string | null;
  connect: () => void;
  disconnect: () => void;
}

const WS_URL = "wss://hsshcxruxvcatcnpoilw.functions.supabase.co/functions/v1/realtime-logs";
const MAX_LOGS = 50;

export function useRealtimeLogs(): UseRealtimeLogsReturn {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<number | undefined>();

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      console.log("WebSocket already connected");
      return;
    }

    setIsConnecting(true);
    setError(null);
    console.log("Connecting to WebSocket:", WS_URL);

    try {
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log("WebSocket connected successfully");
        setIsConnected(true);
        setIsConnecting(false);
        setError(null);
      };

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          console.log("Received message:", message.type);

          if (message.type === "initial") {
            setLogs(message.logs);
          } else if (message.type === "log") {
            setLogs((prevLogs) => {
              const newLogs = [message.data, ...prevLogs];
              return newLogs.slice(0, MAX_LOGS);
            });
          } else if (message.type === "pong") {
            console.log("Received pong");
          }
        } catch (err) {
          console.error("Error parsing WebSocket message:", err);
        }
      };

      ws.onerror = (event) => {
        console.error("WebSocket error:", event);
        setError("Connection error occurred");
        setIsConnecting(false);
      };

      ws.onclose = (event) => {
        console.log("WebSocket closed:", event.code, event.reason);
        setIsConnected(false);
        setIsConnecting(false);
        wsRef.current = null;

        // Auto-reconnect after 3 seconds if not manually disconnected
        if (event.code !== 1000) {
          console.log("Scheduling reconnect...");
          reconnectTimeoutRef.current = window.setTimeout(() => {
            console.log("Attempting to reconnect...");
            connect();
          }, 3000);
        }
      };
    } catch (err) {
      console.error("Error creating WebSocket:", err);
      setError("Failed to create connection");
      setIsConnecting(false);
    }
  }, []);

  const disconnect = useCallback(() => {
    console.log("Manually disconnecting WebSocket");
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }
    if (wsRef.current) {
      wsRef.current.close(1000, "Manual disconnect");
      wsRef.current = null;
    }
    setIsConnected(false);
    setIsConnecting(false);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close(1000, "Component unmount");
      }
    };
  }, []);

  return {
    logs,
    isConnected,
    isConnecting,
    error,
    connect,
    disconnect,
  };
}
