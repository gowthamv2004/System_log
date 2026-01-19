import { useState, useEffect } from "react";
import { AlertTriangle, Shield, Clock, ExternalLink, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { formatDistanceToNow } from "date-fns";

interface Alert {
  id: string;
  title: string;
  description: string | null;
  severity: "critical" | "warning";
  created_at: string;
  location: string;
  acknowledged: boolean;
}

export function RecentAlerts() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const { isAdmin, location } = useAuth();

  useEffect(() => {
    fetchAlerts();

    // Subscribe to realtime updates
    const channel = supabase
      .channel("recent-alerts-updates")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "alerts",
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const newAlert = payload.new as Alert;
            // RLS will filter, but also check client-side for realtime
            if (isAdmin || newAlert.location === location) {
              setAlerts((prev) => [newAlert, ...prev].slice(0, 5));
            }
          } else if (payload.eventType === "UPDATE") {
            setAlerts((prev) =>
              prev.map((a) => (a.id === payload.new.id ? (payload.new as Alert) : a))
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isAdmin, location]);

  const fetchAlerts = async () => {
    try {
      // RLS handles location filtering automatically
      const { data, error } = await supabase
        .from("alerts")
        .select("id, title, description, severity, created_at, location, acknowledged")
        .eq("acknowledged", false)
        .in("severity", ["critical", "warning"])
        .order("created_at", { ascending: false })
        .limit(5);

      if (error) throw error;
      // Filter to only critical/warning for type safety
      const filteredData = (data || []).filter(
        (a): a is Alert => a.severity === "critical" || a.severity === "warning"
      );
      setAlerts(filteredData);
    } catch (error) {
      console.error("Error fetching recent alerts:", error);
    } finally {
      setLoading(false);
    }
  };

  const criticalCount = alerts.filter((a) => a.severity === "critical").length;

  if (loading) {
    return (
      <div className="glass-card p-6 animate-fade-in" style={{ animationDelay: "0.4s" }}>
        <div className="flex items-center justify-center h-48">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      </div>
    );
  }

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
              {!isAdmin && location && (
                <span className="ml-1">• {location}</span>
              )}
            </p>
          </div>
        </div>
        <Button variant="ghost" size="sm" className="text-primary">
          View All
          <ExternalLink className="w-4 h-4 ml-2" />
        </Button>
      </div>

      <div className="space-y-4">
        {alerts.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Shield className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No active alerts</p>
            <p className="text-sm">
              {isAdmin ? "All systems across all locations are secure" : `${location || "Your center"} is secure`}
            </p>
          </div>
        ) : (
          alerts.map((alert) => (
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
                    <span className="px-1.5 py-0.5 text-[10px] font-bold bg-primary text-primary-foreground rounded">
                      NEW
                    </span>
                  </div>
                  {alert.description && (
                    <p className="text-sm text-muted-foreground mb-2 line-clamp-1">
                      {alert.description}
                    </p>
                  )}
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatDistanceToNow(new Date(alert.created_at), { addSuffix: true })}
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
          ))
        )}
      </div>
    </div>
  );
}