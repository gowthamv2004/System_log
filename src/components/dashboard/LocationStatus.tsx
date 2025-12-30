import { MapPin, Server, AlertTriangle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface Location {
  id: string;
  name: string;
  systemsCount: number;
  status: "online" | "warning" | "critical";
  activeAlerts: number;
  lastSync: string;
}

const locations: Location[] = [
  {
    id: "1",
    name: "Delhi HQ",
    systemsCount: 45,
    status: "critical",
    activeAlerts: 3,
    lastSync: "2 min ago",
  },
  {
    id: "2",
    name: "Mumbai Sector",
    systemsCount: 32,
    status: "warning",
    activeAlerts: 1,
    lastSync: "1 min ago",
  },
  {
    id: "3",
    name: "Kolkata Unit",
    systemsCount: 28,
    status: "online",
    activeAlerts: 0,
    lastSync: "Just now",
  },
  {
    id: "4",
    name: "Chennai Office",
    systemsCount: 22,
    status: "online",
    activeAlerts: 0,
    lastSync: "3 min ago",
  },
  {
    id: "5",
    name: "Bangalore Center",
    systemsCount: 38,
    status: "warning",
    activeAlerts: 2,
    lastSync: "1 min ago",
  },
  {
    id: "6",
    name: "Hyderabad Unit",
    systemsCount: 19,
    status: "online",
    activeAlerts: 0,
    lastSync: "Just now",
  },
];

const statusConfig = {
  online: {
    color: "bg-success",
    icon: CheckCircle2,
    label: "All Systems Normal",
  },
  warning: {
    color: "bg-warning",
    icon: AlertTriangle,
    label: "Needs Attention",
  },
  critical: {
    color: "bg-destructive",
    icon: AlertTriangle,
    label: "Critical Alert",
  },
};

export function LocationStatus() {
  return (
    <div className="glass-card p-6 animate-fade-in" style={{ animationDelay: "0.2s" }}>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-foreground">
          Location Status
        </h2>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Server className="w-4 h-4" />
          <span>184 Systems</span>
        </div>
      </div>

      <div className="space-y-3">
        {locations.map((location) => {
          const config = statusConfig[location.status];
          const StatusIcon = config.icon;

          return (
            <div
              key={location.id}
              className={cn(
                "p-4 rounded-lg bg-secondary/30 border border-border/30",
                "hover:bg-secondary/50 transition-all cursor-pointer group"
              )}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={cn("pulse-dot", config.color)} />
                  <div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-muted-foreground" />
                      <span className="font-medium text-foreground">
                        {location.name}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {location.systemsCount} systems • Last sync: {location.lastSync}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {location.activeAlerts > 0 && (
                    <span
                      className={cn(
                        "px-2 py-1 rounded text-xs font-medium",
                        location.status === "critical"
                          ? "bg-destructive/20 text-destructive"
                          : "bg-warning/20 text-warning"
                      )}
                    >
                      {location.activeAlerts} Alert{location.activeAlerts > 1 ? "s" : ""}
                    </span>
                  )}
                  <StatusIcon
                    className={cn(
                      "w-5 h-5 transition-transform group-hover:scale-110",
                      location.status === "online" && "text-success",
                      location.status === "warning" && "text-warning",
                      location.status === "critical" && "text-destructive"
                    )}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
