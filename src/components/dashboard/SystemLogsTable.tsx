import { useState, useEffect } from "react";
import { Search, Filter, ChevronDown, Monitor, Wifi, WifiOff, Radio, Database } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

interface LogEntry {
  id: string;
  timestamp: string;
  location: string;
  system: string;
  event: string;
  severity: "info" | "warning" | "critical" | "success";
  source: string | null;
}

const severityConfig = {
  critical: { variant: "critical" as const, label: "CRITICAL", className: "bg-destructive text-destructive-foreground" },
  warning: { variant: "warning" as const, label: "WARNING", className: "bg-warning text-warning-foreground" },
  info: { variant: "info" as const, label: "INFO", className: "bg-primary/20 text-primary" },
  success: { variant: "success" as const, label: "SUCCESS", className: "bg-success/20 text-success" },
};

export function SystemLogsTable() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const [newLogIds, setNewLogIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchLogs();
    
    // Subscribe to realtime updates
    const channel = supabase
      .channel("system-logs-changes")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "security_logs",
        },
        (payload) => {
          const newLog = payload.new as LogEntry;
          setLogs((prev) => [newLog, ...prev].slice(0, 100));
          setNewLogIds((prev) => new Set([...prev, newLog.id]));
          
          // Remove highlight after animation
          setTimeout(() => {
            setNewLogIds((prev) => {
              const next = new Set(prev);
              next.delete(newLog.id);
              return next;
            });
          }, 2000);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchLogs = async () => {
    try {
      const { data, error } = await supabase
        .from("security_logs")
        .select("id, timestamp, location, system, event, severity, source")
        .order("timestamp", { ascending: false })
        .limit(100);

      if (error) throw error;
      setLogs(data || []);
    } catch (error) {
      console.error("Error fetching logs:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredLogs = logs.filter((log) => {
    const matchesSearch =
      log.event.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.system.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (log.source?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);
    const matchesSeverity =
      severityFilter === "all" || log.severity === severityFilter;
    return matchesSearch && matchesSeverity;
  });

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toISOString().slice(0, 19).replace("T", " ");
  };

  // Generate a display ID based on index
  const getDisplayId = (index: number) => {
    return logs.length - index;
  };

  return (
    <div className="glass-card animate-fade-in" style={{ animationDelay: "0.3s" }}>
      <div className="p-4 border-b border-border/50">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div className="flex items-center gap-3">
            <Database className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-semibold text-foreground">
              System Logs
            </h2>
            <Badge variant="outline" className="text-xs">
              {logs.length} Records
            </Badge>
          </div>
          <div className="flex gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search logs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 bg-secondary/50 border-border/50 w-full sm:w-64"
              />
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="gap-2 bg-secondary/50">
                  <Filter className="w-4 h-4" />
                  <span className="hidden sm:inline">Level</span>
                  <ChevronDown className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setSeverityFilter("all")}>
                  All Levels
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSeverityFilter("critical")}>
                  Critical
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSeverityFilter("warning")}>
                  Warning
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSeverityFilter("info")}>
                  Info
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setSeverityFilter("success")}>
                  Success
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button onClick={fetchLogs} variant="outline" size="icon">
              <Radio className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Radio className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : (
          <table className="w-full">
            <thead className="sticky top-0 bg-card z-10 border-b border-border/50">
              <tr>
                <th className="text-left p-4 text-xs font-bold text-foreground uppercase tracking-wider w-16">
                  ID
                </th>
                <th className="text-left p-4 text-xs font-bold text-foreground uppercase tracking-wider">
                  Source
                </th>
                <th className="text-left p-4 text-xs font-bold text-foreground uppercase tracking-wider w-28">
                  Level
                </th>
                <th className="text-left p-4 text-xs font-bold text-foreground uppercase tracking-wider">
                  Message
                </th>
                <th className="text-left p-4 text-xs font-bold text-foreground uppercase tracking-wider w-44">
                  Timestamp
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/30">
              {filteredLogs.map((log, index) => (
                <tr
                  key={log.id}
                  className={cn(
                    "log-row transition-all duration-500 hover:bg-secondary/30",
                    newLogIds.has(log.id) && "bg-primary/10 animate-fade-in"
                  )}
                >
                  <td className="p-4 font-mono text-sm font-semibold text-foreground">
                    {getDisplayId(index)}
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <Monitor className="w-4 h-4 text-pink-400" />
                      <span className="font-semibold text-sm text-foreground">
                        {log.location}
                      </span>
                    </div>
                  </td>
                  <td className="p-4">
                    <span
                      className={cn(
                        "px-2 py-1 text-xs font-bold rounded",
                        severityConfig[log.severity]?.className || "bg-muted text-muted-foreground"
                      )}
                    >
                      {severityConfig[log.severity]?.label || log.severity.toUpperCase()}
                    </span>
                  </td>
                  <td className="p-4 text-sm text-foreground">
                    {log.event}
                  </td>
                  <td className="p-4 font-mono text-sm text-muted-foreground whitespace-nowrap">
                    {formatTimestamp(log.timestamp)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {!loading && filteredLogs.length === 0 && (
        <div className="p-8 text-center text-muted-foreground">
          {logs.length === 0
            ? "No logs found in database"
            : "No logs found matching your criteria"}
        </div>
      )}

      <div className="p-3 border-t border-border/50 text-xs text-muted-foreground flex items-center justify-between">
        <span>Showing {filteredLogs.length} of {logs.length} logs</span>
        <span className="font-mono">Database records</span>
      </div>
    </div>
  );
}
