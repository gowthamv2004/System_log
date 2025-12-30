import { useState } from "react";
import { Search, Filter, ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface LogEntry {
  id: string;
  timestamp: string;
  location: string;
  system: string;
  event: string;
  severity: "critical" | "warning" | "info" | "success";
  source: string;
}

const mockLogs: LogEntry[] = [
  {
    id: "1",
    timestamp: "2025-12-30 14:23:45",
    location: "Delhi HQ",
    system: "Firewall-01",
    event: "Multiple failed login attempts detected",
    severity: "critical",
    source: "192.168.1.45",
  },
  {
    id: "2",
    timestamp: "2025-12-30 14:22:12",
    location: "Mumbai Sector",
    system: "Server-DB-02",
    event: "Unusual data transfer pattern identified",
    severity: "warning",
    source: "10.0.2.88",
  },
  {
    id: "3",
    timestamp: "2025-12-30 14:21:33",
    location: "Kolkata Unit",
    system: "IDS-Main",
    event: "Port scan activity blocked",
    severity: "warning",
    source: "External",
  },
  {
    id: "4",
    timestamp: "2025-12-30 14:20:55",
    location: "Chennai Office",
    system: "VPN-Gateway",
    event: "New device authenticated successfully",
    severity: "info",
    source: "172.16.0.12",
  },
  {
    id: "5",
    timestamp: "2025-12-30 14:19:22",
    location: "Bangalore Center",
    system: "Endpoint-156",
    event: "System patch applied successfully",
    severity: "success",
    source: "Local",
  },
  {
    id: "6",
    timestamp: "2025-12-30 14:18:01",
    location: "Hyderabad Unit",
    system: "Mail-Server",
    event: "Phishing attempt quarantined",
    severity: "critical",
    source: "External",
  },
  {
    id: "7",
    timestamp: "2025-12-30 14:17:44",
    location: "Pune Sector",
    system: "Router-Core",
    event: "Configuration backup completed",
    severity: "info",
    source: "System",
  },
  {
    id: "8",
    timestamp: "2025-12-30 14:16:30",
    location: "Jaipur Office",
    system: "Antivirus-Srv",
    event: "Malware signature database updated",
    severity: "success",
    source: "System",
  },
];

const severityConfig = {
  critical: { variant: "critical" as const, label: "CRITICAL" },
  warning: { variant: "warning" as const, label: "WARNING" },
  info: { variant: "info" as const, label: "INFO" },
  success: { variant: "success" as const, label: "OK" },
};

export function LogsTable() {
  const [searchQuery, setSearchQuery] = useState("");
  const [severityFilter, setSeverityFilter] = useState<string>("all");

  const filteredLogs = mockLogs.filter((log) => {
    const matchesSearch =
      log.event.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.system.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSeverity =
      severityFilter === "all" || log.severity === severityFilter;
    return matchesSearch && matchesSeverity;
  });

  return (
    <div className="glass-card animate-fade-in" style={{ animationDelay: "0.3s" }}>
      <div className="p-4 border-b border-border/50">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">
            System Logs
          </h2>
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
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border/50">
              <th className="text-left p-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Timestamp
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
              <tr key={log.id} className="log-row border-b border-border/30">
                <td className="p-4 font-mono text-sm text-muted-foreground">
                  {log.timestamp}
                </td>
                <td className="p-4 text-sm text-foreground">{log.location}</td>
                <td className="p-4 font-mono text-sm text-primary">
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
                <td className="p-4 font-mono text-sm text-muted-foreground">
                  {log.source}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filteredLogs.length === 0 && (
        <div className="p-8 text-center text-muted-foreground">
          No logs found matching your criteria
        </div>
      )}
    </div>
  );
}
