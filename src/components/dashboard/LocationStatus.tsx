import { useState, useEffect } from "react";
import { MapPin, Server, AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { formatDistanceToNow } from "date-fns";

interface LocationData {
  name: string;
  systemsCount: number;
  status: "online" | "warning" | "critical";
  activeAlerts: number;
  lastSync: string;
}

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
  const [locations, setLocations] = useState<LocationData[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalSystems, setTotalSystems] = useState(0);

  useEffect(() => {
    fetchLocationData();

    // Subscribe to realtime updates
    const channel = supabase
      .channel("location-status-updates")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "security_logs",
        },
        () => {
          fetchLocationData();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "alerts",
        },
        () => {
          fetchLocationData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchLocationData = async () => {
    try {
      // Get unique locations from security_logs
      const { data: logsData, error: logsError } = await supabase
        .from("security_logs")
        .select("location, system, severity, timestamp")
        .order("timestamp", { ascending: false });

      if (logsError) throw logsError;

      // Get unacknowledged alerts
      const { data: alertsData, error: alertsError } = await supabase
        .from("alerts")
        .select("location, severity")
        .eq("acknowledged", false);

      if (alertsError) throw alertsError;

      // Process data by location
      const locationMap: Record<string, {
        systems: Set<string>;
        criticalCount: number;
        warningCount: number;
        lastTimestamp: string | null;
        alertCount: number;
      }> = {};

      // Process logs
      (logsData || []).forEach((log) => {
        if (!log.location) return;
        
        if (!locationMap[log.location]) {
          locationMap[log.location] = {
            systems: new Set(),
            criticalCount: 0,
            warningCount: 0,
            lastTimestamp: null,
            alertCount: 0,
          };
        }

        const loc = locationMap[log.location];
        loc.systems.add(log.system);
        
        if (log.severity === "critical") loc.criticalCount++;
        if (log.severity === "warning") loc.warningCount++;
        
        if (!loc.lastTimestamp || new Date(log.timestamp) > new Date(loc.lastTimestamp)) {
          loc.lastTimestamp = log.timestamp;
        }
      });

      // Process alerts
      (alertsData || []).forEach((alert) => {
        if (!alert.location) return;
        
        if (locationMap[alert.location]) {
          locationMap[alert.location].alertCount++;
        }
      });

      // Convert to array and calculate status
      const processedLocations: LocationData[] = Object.entries(locationMap)
        .map(([name, data]) => {
          let status: "online" | "warning" | "critical" = "online";
          
          if (data.alertCount > 0) {
            // Check if any critical alerts exist
            const hasCriticalAlert = alertsData?.some(
              a => a.location === name && a.severity === "critical"
            );
            status = hasCriticalAlert ? "critical" : "warning";
          } else if (data.criticalCount > 0) {
            status = "critical";
          } else if (data.warningCount > 0) {
            status = "warning";
          }

          return {
            name,
            systemsCount: data.systems.size,
            status,
            activeAlerts: data.alertCount,
            lastSync: data.lastTimestamp
              ? formatDistanceToNow(new Date(data.lastTimestamp), { addSuffix: true })
              : "Never",
          };
        })
        .sort((a, b) => {
          // Sort by status priority (critical first, then warning, then online)
          const priority = { critical: 0, warning: 1, online: 2 };
          return priority[a.status] - priority[b.status];
        });

      setLocations(processedLocations);
      setTotalSystems(processedLocations.reduce((sum, loc) => sum + loc.systemsCount, 0));
    } catch (error) {
      console.error("Error fetching location data:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="glass-card p-6 animate-fade-in" style={{ animationDelay: "0.2s" }}>
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="glass-card p-6 animate-fade-in" style={{ animationDelay: "0.2s" }}>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-foreground">
          Location Status
        </h2>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Server className="w-4 h-4" />
          <span>{totalSystems} Systems</span>
        </div>
      </div>

      {locations.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <MapPin className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p>No location data available</p>
          <p className="text-xs mt-1">Start collecting logs to see location status</p>
        </div>
      ) : (
        <div className="space-y-3 max-h-[400px] overflow-y-auto">
          {locations.map((location) => {
            const config = statusConfig[location.status];
            const StatusIcon = config.icon;

            return (
              <div
                key={location.name}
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
                        {location.systemsCount} system{location.systemsCount !== 1 ? "s" : ""} • Last sync: {location.lastSync}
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
      )}
    </div>
  );
}
