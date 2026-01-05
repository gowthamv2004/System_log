import { useState, useEffect } from "react";
import { Search, Filter, ChevronDown, Monitor, Radio, Database, Globe, Shield, Cpu, HardDrive, Wifi, Eye, Layers, Activity, Users, Server, Settings } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { LogDetailModal } from "./LogDetailModal";

interface LogEntry {
  id: string;
  timestamp: string;
  location: string;
  system: string;
  event: string;
  severity: "info" | "warning" | "critical" | "success";
  source: string | null;
  raw_data?: unknown;
  threat_score?: number | null;
  analyzed?: boolean | null;
}

const severityConfig = {
  critical: { variant: "critical" as const, label: "CRITICAL", className: "bg-destructive text-destructive-foreground" },
  warning: { variant: "warning" as const, label: "WARNING", className: "bg-warning text-warning-foreground" },
  info: { variant: "info" as const, label: "INFO", className: "bg-primary/20 text-primary" },
  success: { variant: "success" as const, label: "SUCCESS", className: "bg-success/20 text-success" },
};

// System icons mapping for Windows-style logs
const getSystemIcon = (system: string) => {
  const systemLower = system.toLowerCase();
  
  // Browser applications
  if (systemLower.includes("edge") || systemLower.includes("chrome") || systemLower.includes("firefox")) {
    return Globe;
  }
  
  // Security related
  if (systemLower.includes("security") || systemLower.includes("auditing") || 
      systemLower.includes("defender") || systemLower.includes("protection") ||
      systemLower.includes("sysmon") || systemLower.includes("firewall")) {
    return Shield;
  }
  
  // Kernel and system core
  if (systemLower.includes("kernel") || systemLower.includes("isolated") || 
      systemLower.includes("usermode") || systemLower.includes("service control")) {
    return Cpu;
  }
  
  // Storage related
  if (systemLower.includes("disk") || systemLower.includes("storage") || 
      systemLower.includes("ntfs") || systemLower.includes("backup")) {
    return HardDrive;
  }
  
  // Network related
  if (systemLower.includes("network") || systemLower.includes("wifi") || 
      systemLower.includes("tcp") || systemLower.includes("dns") || 
      systemLower.includes("wlan") || systemLower.includes("vpn")) {
    return Wifi;
  }
  
  // Task scheduler
  if (systemLower.includes("task") || systemLower.includes("scheduler")) {
    return Radio;
  }
  
  // Database related
  if (systemLower.includes("database") || systemLower.includes("db") || systemLower.includes("sql")) {
    return Database;
  }
  
  return Monitor;
};

// Log type categories based on IT System Log Analyzer requirements
export type LogCategory = "system" | "security" | "application" | "service" | "network" | "user" | "realtime";

const logCategoryConfig: Record<LogCategory, { label: string; icon: typeof Shield; color: string }> = {
  system: { label: "System", icon: Cpu, color: "text-blue-500" },
  security: { label: "Security", icon: Shield, color: "text-red-500" },
  application: { label: "Application", icon: Globe, color: "text-green-500" },
  service: { label: "Service", icon: Radio, color: "text-purple-500" },
  network: { label: "Network", icon: Wifi, color: "text-cyan-500" },
  user: { label: "User Activity", icon: Eye, color: "text-orange-500" },
  realtime: { label: "Real-Time", icon: Activity, color: "text-pink-500" },
};

const getLogCategory = (system: string, event: string): LogCategory => {
  const systemLower = system.toLowerCase();
  const eventLower = event.toLowerCase();
  const combined = `${systemLower} ${eventLower}`;
  
  // Security Logs - Authentication, access control, audit events
  if (systemLower.includes("security") || systemLower.includes("defender") || 
      systemLower.includes("sysmon") || systemLower.includes("firewall") ||
      systemLower.includes("protection") || systemLower.includes("auditing") ||
      combined.includes("login") || combined.includes("logon") ||
      combined.includes("authentication") || combined.includes("password") ||
      combined.includes("privilege") || combined.includes("audit") ||
      combined.includes("failed attempt") || combined.includes("unauthorized") ||
      combined.includes("access denied") || combined.includes("brute")) {
    return "security";
  }
  
  // User Activity Logs - Account management, role changes
  if (combined.includes("user account") || combined.includes("user created") ||
      combined.includes("user deleted") || combined.includes("password change") ||
      combined.includes("role") || combined.includes("permission") ||
      combined.includes("profile") || combined.includes("account")) {
    return "user";
  }
  
  // Network & Connectivity Logs
  if (systemLower.includes("network") || systemLower.includes("wifi") || 
      systemLower.includes("tcp") || systemLower.includes("dns") || 
      systemLower.includes("wlan") || systemLower.includes("vpn") ||
      systemLower.includes("dhcp") || systemLower.includes("http") ||
      combined.includes("connection") || combined.includes("interface") ||
      combined.includes("outbound") || combined.includes("inbound") ||
      combined.includes("firewall") || combined.includes("tunnel")) {
    return "network";
  }
  
  // Service Control Logs - Service management
  if (systemLower.includes("service control") || systemLower.includes("scm") ||
      combined.includes("service started") || combined.includes("service stopped") ||
      combined.includes("service installed") || combined.includes("service removed") ||
      combined.includes("service restart") || combined.includes("dependency")) {
    return "service";
  }
  
  // Application Logs - Browser, apps, runtime errors
  if (systemLower.includes("edge") || systemLower.includes("chrome") || 
      systemLower.includes("firefox") || systemLower.includes("task") ||
      systemLower.includes("update") || systemLower.includes("scheduler") ||
      combined.includes("application") || combined.includes("app crash") ||
      combined.includes("runtime error") || combined.includes("exception") ||
      combined.includes("api") || combined.includes("backend")) {
    return "application";
  }
  
  // System Logs (default) - Kernel, hardware, drivers, power
  return "system";
};

interface SystemLogsTableProps {
  location?: string | null;
  isAdmin?: boolean;
}

export function SystemLogsTable({ location, isAdmin = false }: SystemLogsTableProps) {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const [logTypeFilter, setLogTypeFilter] = useState<string>("all");
  const [newLogIds, setNewLogIds] = useState<Set<string>>(new Set());
  const [selectedLog, setSelectedLog] = useState<LogEntry | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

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
          
          // Filter by location if not admin
          if (!isAdmin && location && newLog.location !== location) {
            return;
          }
          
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
  }, [location, isAdmin]);

  const fetchLogs = async () => {
    try {
      let query = supabase
        .from("security_logs")
        .select("id, timestamp, location, system, event, severity, source, raw_data, threat_score, analyzed")
        .order("timestamp", { ascending: false })
        .limit(100);

      // Filter by location if not admin
      if (!isAdmin && location) {
        query = query.eq("location", location);
      }

      const { data, error } = await query;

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
    const matchesLogType =
      logTypeFilter === "all" || getLogCategory(log.system, log.event) === logTypeFilter;
    return matchesSearch && matchesSeverity && matchesLogType;
  });

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toISOString().slice(0, 19).replace("T", " ");
  };

  // Generate a display ID based on index
  const getDisplayId = (index: number) => {
    return logs.length - index;
  };

  const handleLogClick = (log: LogEntry) => {
    setSelectedLog(log);
    setModalOpen(true);
  };

  return (
    <>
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
                    <Layers className="w-4 h-4" />
                    <span className="hidden sm:inline">
                      {logTypeFilter === "all" ? "Type" : logTypeFilter.charAt(0).toUpperCase() + logTypeFilter.slice(1)}
                    </span>
                    <ChevronDown className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>Log Category</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setLogTypeFilter("all")}>
                    <Database className="w-4 h-4 mr-2" />
                    All Categories
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setLogTypeFilter("system")}>
                    <Cpu className="w-4 h-4 mr-2 text-blue-500" />
                    System Logs
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setLogTypeFilter("security")}>
                    <Shield className="w-4 h-4 mr-2 text-red-500" />
                    Security Logs
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setLogTypeFilter("application")}>
                    <Globe className="w-4 h-4 mr-2 text-green-500" />
                    Application Logs
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setLogTypeFilter("service")}>
                    <Radio className="w-4 h-4 mr-2 text-purple-500" />
                    Service Control Logs
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setLogTypeFilter("network")}>
                    <Wifi className="w-4 h-4 mr-2 text-cyan-500" />
                    Network Logs
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setLogTypeFilter("user")}>
                    <Eye className="w-4 h-4 mr-2 text-orange-500" />
                    User Activity Logs
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="gap-2 bg-secondary/50">
                    <Filter className="w-4 h-4" />
                    <span className="hidden sm:inline">
                      {severityFilter === "all" ? "Level" : severityFilter.charAt(0).toUpperCase() + severityFilter.slice(1)}
                    </span>
                    <ChevronDown className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>Severity Level</DropdownMenuLabel>
                  <DropdownMenuSeparator />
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
                  <th className="text-left p-4 text-xs font-bold text-foreground uppercase tracking-wider w-24">
                    Category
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
                  <th className="text-left p-4 text-xs font-bold text-foreground uppercase tracking-wider w-20">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {filteredLogs.map((log, index) => {
                  const SystemIcon = getSystemIcon(log.system);
                  const category = getLogCategory(log.system, log.event);
                  const categoryInfo = logCategoryConfig[category];
                  const CategoryIcon = categoryInfo.icon;
                  return (
                    <tr
                      key={log.id}
                      className={cn(
                        "log-row transition-all duration-500 hover:bg-secondary/30 cursor-pointer",
                        newLogIds.has(log.id) && "bg-primary/10 animate-fade-in"
                      )}
                      onClick={() => handleLogClick(log)}
                    >
                      <td className="p-4 font-mono text-sm font-semibold text-foreground">
                        {getDisplayId(index)}
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1.5">
                          <CategoryIcon className={cn("w-4 h-4", categoryInfo.color)} />
                          <span className={cn("text-xs font-medium", categoryInfo.color)}>
                            {categoryInfo.label}
                          </span>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <SystemIcon className="w-4 h-4 text-primary" />
                          <div className="flex flex-col">
                            <span className="font-semibold text-sm text-foreground">
                              {log.system}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {log.location}
                            </span>
                          </div>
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
                      <td className="p-4 text-sm text-foreground max-w-md truncate">
                        {log.event}
                      </td>
                      <td className="p-4 font-mono text-sm text-muted-foreground whitespace-nowrap">
                        {formatTimestamp(log.timestamp)}
                      </td>
                      <td className="p-4">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLogClick(log);
                          }}
                          className="gap-1 text-primary hover:text-primary"
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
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
          <span className="font-mono">Click on a row to view details</span>
        </div>
      </div>

      <LogDetailModal
        log={selectedLog}
        open={modalOpen}
        onOpenChange={setModalOpen}
      />
    </>
  );
}
