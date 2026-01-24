import { useState, useEffect } from "react";
import { Search, Filter, ChevronDown, Radio, WifiOff, Monitor } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LogEntry } from "@/hooks/useRealtimeLogs";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const severityConfig = {
  critical: { variant: "critical" as const, label: "CRITICAL" },
  warning: { variant: "warning" as const, label: "WARNING" },
  info: { variant: "info" as const, label: "INFO" },
  success: { variant: "success" as const, label: "OK" },
};

interface LiveLogsTableProps {
  logs: LogEntry[];
  isConnected: boolean;
  error?: string | null;
}

export function LiveLogsTable({ logs, isConnected, error }: LiveLogsTableProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const [newLogIds, setNewLogIds] = useState<Set<string>>(new Set());

  // Track new logs for animation
  useEffect(() => {
    if (logs.length > 0) {
      const latestId = logs[0]?.id;
      if (latestId) {
        setNewLogIds((prev) => new Set([...prev, latestId]));
        // Remove from new set after animation
        setTimeout(() => {
          setNewLogIds((prev) => {
            const next = new Set(prev);
            next.delete(latestId);
            return next;
          });
        }, 2000);
      }
    }
  }, [logs]);

  const filteredLogs = logs.filter((log) => {
    const matchesSearch =
      log.event.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.system.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSeverity =
      severityFilter === "all" || log.severity === severityFilter;
    return matchesSearch && matchesSeverity;
  });

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
  };

  return (
    <div className="glass-card animate-fade-in" style={{ animationDelay: "0.3s" }}>
      <div className="p-4 border-b border-border/50">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-semibold text-foreground">
              Live System Logs
            </h2>
            <div className="flex items-center gap-2">
              {isConnected ? (
                <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-success/20 text-success text-xs font-medium">
                  <Radio className="w-3 h-3 animate-pulse" />
                  <span>Live</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-destructive/20 text-destructive text-xs font-medium">
                  <WifiOff className="w-3 h-3" />
                  <span>Disconnected</span>
                </div>
              )}
            </div>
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
                  <span className="hidden sm:inline">Severity</span>
                  <ChevronDown className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setSeverityFilter("all")}>
                  All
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
          </div>
        </div>
        {error && (
          <p className="mt-2 text-sm text-destructive">{error}</p>
        )}
      </div>

      <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
        <table className="w-full">
          <thead className="sticky top-0 bg-card z-10">
            <tr className="border-b border-border/50">
              <th className="text-left p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Time
              </th>
              <th className="text-left p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Device
              </th>
              <th className="text-left p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Location
              </th>
              <th className="text-left p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                System
              </th>
              <th className="text-left p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Event
              </th>
              <th className="text-left p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Severity
              </th>
              <th className="text-left p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Source
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredLogs.map((log) => (
              <tr
                key={log.id}
                className={cn(
                  "log-row border-b border-border/30 transition-all duration-500",
                  newLogIds.has(log.id) && "bg-primary/10 animate-fade-in"
                )}
              >
                <td className="p-4 font-mono text-sm text-muted-foreground whitespace-nowrap">
                  {formatTimestamp(log.timestamp)}
                </td>
                <td className="p-4 text-sm whitespace-nowrap">
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div className="flex items-center gap-1.5 text-foreground">
                          <Monitor className="w-3 h-3 text-primary" />
                          <span className="truncate max-w-[200px]">
                            {/* Prefer hostname from raw_data, fall back to device_name, then location */}
                            {(() => {
                              const rawData = (log as { raw_data?: Record<string, unknown> }).raw_data;
                              if (rawData?.originalComputer && typeof rawData.originalComputer === 'string') {
                                return rawData.originalComputer;
                              }
                              if (log.device_name && !log.device_name.includes(' - ')) {
                                return log.device_name;
                              }
                              return log.device_name || log.location || 'Unknown';
                            })()}
                          </span>
                        </div>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>
                          {(() => {
                            const rawData = (log as { raw_data?: Record<string, unknown> }).raw_data;
                            if (rawData?.originalComputer && typeof rawData.originalComputer === 'string') {
                              return rawData.originalComputer;
                            }
                            return log.device_name || log.location || 'Unknown';
                          })()}
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </td>
                <td className="p-4 text-sm text-foreground whitespace-nowrap">
                  {log.location}
                </td>
                <td className="p-4 font-mono text-sm text-primary whitespace-nowrap">
                  {log.system}
                </td>
                <td className="p-4 text-sm text-foreground max-w-xs truncate">
                  {log.event}
                </td>
                <td className="p-4">
                  <Badge variant={severityConfig[log.severity].variant}>
                    {severityConfig[log.severity].label}
                  </Badge>
                </td>
                <td className="p-4 font-mono text-sm text-muted-foreground whitespace-nowrap">
                  {log.source}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filteredLogs.length === 0 && (
        <div className="p-8 text-center text-muted-foreground">
          {logs.length === 0
            ? "Waiting for logs from Windows Event Collector..."
            : "No logs found matching your criteria"}
        </div>
      )}

      <div className="p-3 border-t border-border/50 text-xs text-muted-foreground flex items-center justify-between">
        <span>Showing {filteredLogs.length} of {logs.length} logs</span>
        <span className="font-mono">Real-time database subscription</span>
      </div>
    </div>
  );
}
