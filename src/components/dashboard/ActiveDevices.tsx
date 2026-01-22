import { Monitor, Smartphone, Tablet, Laptop, Clock, MapPin, User } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useDeviceSession } from "@/hooks/useDeviceSession";
import { formatDistanceToNow } from "date-fns";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

interface DeviceWithUser {
  id: string;
  user_id: string;
  device_name: string;
  device_type: string | null;
  browser: string | null;
  os: string | null;
  location: string | null;
  is_active: boolean;
  last_seen_at: string;
  created_at: string;
  user_email?: string;
  user_role?: string;
}

function getDeviceIcon(deviceType: string | null) {
  switch (deviceType?.toLowerCase()) {
    case "mobile":
      return Smartphone;
    case "tablet":
      return Tablet;
    case "laptop":
      return Laptop;
    default:
      return Monitor;
  }
}

export function ActiveDevices() {
  const { allSessions, currentSession, refreshSessions } = useDeviceSession();
  const [devicesWithUsers, setDevicesWithUsers] = useState<DeviceWithUser[]>([]);

  useEffect(() => {
    const fetchUserDetails = async () => {
      if (allSessions.length === 0) {
        setDevicesWithUsers([]);
        return;
      }

      // Get user emails from profiles
      const userIds = [...new Set(allSessions.map((s) => s.user_id))];
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, email, location")
        .in("user_id", userIds);

      const { data: roles } = await supabase
        .from("user_roles")
        .select("user_id, role")
        .in("user_id", userIds);

      const profileMap = new Map(profiles?.map((p) => [p.user_id, p]) || []);
      const roleMap = new Map(roles?.map((r) => [r.user_id, r.role]) || []);

      const enrichedSessions = allSessions.map((session) => ({
        ...session,
        user_email: profileMap.get(session.user_id)?.email || "Unknown",
        user_role: roleMap.get(session.user_id) || "analyst",
      }));

      setDevicesWithUsers(enrichedSessions);
    };

    fetchUserDetails();
  }, [allSessions]);

  // Refresh every 10 seconds
  useEffect(() => {
    const interval = setInterval(refreshSessions, 10000);
    return () => clearInterval(interval);
  }, [refreshSessions]);

  return (
    <Card className="glass-card">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Monitor className="w-4 h-4 text-primary" />
          Active Devices
          <Badge variant="success" className="ml-auto">
            {allSessions.length} Online
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[300px] pr-4">
          <div className="space-y-3">
            {devicesWithUsers.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                No active devices
              </p>
            ) : (
              devicesWithUsers.map((device) => {
                const DeviceIcon = getDeviceIcon(device.device_type);
                const isCurrentDevice = device.id === currentSession?.id;

                return (
                  <div
                    key={device.id}
                    className={`p-3 rounded-lg border transition-colors ${
                      isCurrentDevice
                        ? "bg-primary/10 border-primary/30"
                        : "bg-secondary/30 border-border/50 hover:bg-secondary/50"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`p-2 rounded-lg ${
                          isCurrentDevice ? "bg-primary/20" : "bg-secondary"
                        }`}
                      >
                        <DeviceIcon
                          className={`w-4 h-4 ${
                            isCurrentDevice ? "text-primary" : "text-muted-foreground"
                          }`}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium truncate">
                            {device.device_name}
                          </p>
                          {isCurrentDevice && (
                            <Badge variant="info" className="text-[10px] px-1.5 py-0">
                              You
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <User className="w-3 h-3 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground truncate">
                            {device.user_email}
                          </span>
                          <Badge
                            variant={device.user_role === "admin" ? "critical" : "default"}
                            className="text-[10px] px-1.5 py-0"
                          >
                            {device.user_role}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                          {device.location && (
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3 h-3" />
                              {device.location}
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatDistanceToNow(new Date(device.last_seen_at), {
                              addSuffix: true,
                            })}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
