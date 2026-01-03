import { useState, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";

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
  error: string | null;
}

const MAX_LOGS = 100;

export function useRealtimeLogs(): UseRealtimeLogsReturn {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  useEffect(() => {
    // Fetch initial logs from database
    const fetchLogs = async () => {
      const { data, error: fetchError } = await supabase
        .from("security_logs")
        .select("*")
        .order("timestamp", { ascending: false })
        .limit(MAX_LOGS);

      if (fetchError) {
        console.error("Error fetching logs:", fetchError);
        setError("Failed to fetch logs");
      } else {
        setLogs(data || []);
      }
    };

    fetchLogs();

    // Subscribe to realtime database changes
    channelRef.current = supabase
      .channel("security-logs-realtime")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "security_logs",
        },
        (payload) => {
          console.log("New log received:", payload.new);
          setLogs((prevLogs) => {
            const newLogs = [payload.new as LogEntry, ...prevLogs];
            return newLogs.slice(0, MAX_LOGS);
          });
        }
      )
      .subscribe((status) => {
        console.log("Realtime subscription status:", status);
        setIsConnected(status === "SUBSCRIBED");
        if (status === "CHANNEL_ERROR") {
          setError("Realtime connection error");
        }
      });

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
    };
  }, []);

  return {
    logs,
    isConnected,
    error,
  };
}
