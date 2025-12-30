import { AlertTriangle, Shield, Clock, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Alert {
  id: string;
  title: string;
  description: string;
  severity: "critical" | "warning";
  time: string;
  location: string;
  isNew: boolean;
}

const alerts: Alert[] = [
  {
    id: "1",
    title: "Brute Force Attack Detected",
    description: "Multiple failed SSH login attempts from external IP",
    severity: "critical",
    time: "5 min ago",
    location: "Delhi HQ",
    isNew: true,
  },
  {
    id: "2",
    title: "Unauthorized Access Attempt",
    description: "Attempted access to restricted directory on Server-DB-02",
    severity: "critical",
    time: "12 min ago",
    location: "Mumbai Sector",
    isNew: true,
  },
  {
    id: "3",
    title: "Suspicious Network Traffic",
    description: "Unusual outbound traffic pattern detected",
    severity: "warning",
    time: "28 min ago",
    location: "Bangalore Center",
    isNew: false,
  },
  {
    id: "4",
    title: "Certificate Expiry Warning",
    description: "SSL certificate expires in 7 days",
    severity: "warning",
    time: "1 hour ago",
    location: "Chennai Office",
    isNew: false,
  },
];

export function RecentAlerts() {
  const criticalCount = alerts.filter((a) => a.severity === "critical").length;

  return (
    <div className="glass-card p-6 animate-fade-in" style={{ animationDelay: "0.4s" }}>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-destructive/20">
            <AlertTriangle className="w-5 h-5 text-destructive" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Recent Alerts
            </h2>
            <p className="text-sm text-muted-foreground">
              {criticalCount} critical, {alerts.length - criticalCount} warning
            </p>
          </div>
        </div>
        <Button variant="ghost" size="sm" className="text-primary">
          View All
          <ExternalLink className="w-4 h-4 ml-2" />
        </Button>
      </div>

      <div className="space-y-4">
        {alerts.map((alert) => (
          <div
            key={alert.id}
            className={cn(
              "p-4 rounded-lg border transition-all hover:bg-secondary/30 cursor-pointer",
              alert.severity === "critical"
                ? "border-destructive/30 bg-destructive/5"
                : "border-warning/30 bg-warning/5"
            )}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <Shield
                    className={cn(
                      "w-4 h-4",
                      alert.severity === "critical"
                        ? "text-destructive"
                        : "text-warning"
                    )}
                  />
                  <span className="font-medium text-foreground truncate">
                    {alert.title}
                  </span>
                  {alert.isNew && (
                    <span className="px-1.5 py-0.5 text-[10px] font-bold bg-primary text-primary-foreground rounded">
                      NEW
                    </span>
                  )}
                </div>
                <p className="text-sm text-muted-foreground mb-2 line-clamp-1">
                  {alert.description}
                </p>
                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {alert.time}
                  </span>
                  <span>{alert.location}</span>
                </div>
              </div>
              <Badge
                variant={alert.severity === "critical" ? "critical" : "warning"}
              >
                {alert.severity}
              </Badge>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
