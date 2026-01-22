import { useState, useEffect, useRef, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface LogEntry {
  id: string;
  timestamp: string;
  location: string;
  system: string;
  event: string;
  severity: "critical" | "warning" | "info" | "success";
  source: string;
  device_id?: string | null;
  device_name?: string | null;
}

interface UseRealtimeLogsOptions {
  location?: string | null;
  isAdmin?: boolean;
}

interface UseRealtimeLogsReturn {
  logs: LogEntry[];
  isConnected: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

const MAX_LOGS = 100;

export function useRealtimeLogs(options: UseRealtimeLogsOptions = {}): UseRealtimeLogsReturn {
  const { location, isAdmin = false } = options;
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const fetchLogs = useCallback(async () => {
    let query = supabase
      .from("security_logs")
      .select("*")
      .order("timestamp", { ascending: false })
      .limit(MAX_LOGS);

    // Filter by location if not admin and location is set
    if (!isAdmin && location) {
      query = query.eq("location", location);
    }

    const { data, error: fetchError } = await query;

    if (fetchError) {
      console.error("Error fetching logs:", fetchError);
      setError("Failed to fetch logs");
    } else {
      setLogs(data || []);
    }
  }, [isAdmin, location]);

  useEffect(() => {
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
          const newLog = payload.new as LogEntry;
          
          // Filter by location if not admin
          if (!isAdmin && location && newLog.location !== location) {
            return; // Skip logs from other locations
          }

          setLogs((prevLogs) => {
            const newLogs = [newLog, ...prevLogs];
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
  }, [location, isAdmin, fetchLogs]);

  return {
    logs,
    isConnected,
    error,
    refetch: fetchLogs,
  };
}
