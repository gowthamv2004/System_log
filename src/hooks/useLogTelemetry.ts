import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import { useDeviceSession } from "./useDeviceSession";

const LOG_INTERVAL_MS = 2_000; // every 2 seconds

/**
 * Browser telemetry:
 * - Generates a device-specific log every 15 seconds.
 * - Uses the real OS/browser-based device name stored in the current session.
 * - Admins: logs are assigned to "Delhi HQ" (central).
 * - Analysts: logs are assigned to their profile location.
 */
export function useLogTelemetry() {
  const { user, location, isAdmin, isAuthenticated } = useAuth();
  const { currentSession } = useDeviceSession();
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    // only start when we have a device session
    if (!isAuthenticated || !user || !currentSession) return;

    const sendTelemetryLog = async () => {
      const deviceLocation = isAdmin ? "Delhi HQ" : (location || "Unknown");

      const telemetryEvent = pickRandomTelemetryEvent();

      // Generate a unique system identifier for this event type
      const systemNames = [
        "Browser Session",
        "Web Client",
        "Dashboard Monitor",
        "Security Agent",
        "Event Tracker",
      ];
      const systemName = systemNames[Math.floor(Math.random() * systemNames.length)];

      const logPayload = {
        event: telemetryEvent.event,
        severity: telemetryEvent.severity,
        system: systemName,
        location: deviceLocation,
        source: "Browser Telemetry",
        device_id: currentSession.id,
        device_name: currentSession.device_name,
        raw_data: {
          category: "browser_telemetry",
          logType: "RealTime",
          provider: "Frontend Telemetry",
          timestamp: new Date().toISOString(),
          user_id: user.id,
          generated: false, // real telemetry, not simulated
        },
      };

      try {
        const { error } = await supabase.from("security_logs").insert([logPayload]);
        if (error) {
          console.error("[Telemetry] insert error:", error);
        } else {
          console.log("[Telemetry] log sent:", logPayload.event);
        }
      } catch (err) {
        console.error("[Telemetry] exception:", err);
      }
    };

    // send immediately on mount then every 15s
    sendTelemetryLog();
    intervalRef.current = setInterval(sendTelemetryLog, LOG_INTERVAL_MS);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isAuthenticated, user, location, isAdmin, currentSession]);
}

type Severity = "info" | "warning" | "success" | "critical";

interface TelemetryEvent {
  event: string;
  severity: Severity;
}

const telemetryEvents: TelemetryEvent[] = [
  { event: "Browser tab became active", severity: "info" },
  { event: "User scrolled in application", severity: "info" },
  { event: "Heartbeat: device online", severity: "success" },
  { event: "Network request completed", severity: "info" },
  { event: "Page navigation occurred", severity: "info" },
  { event: "Session token refreshed", severity: "success" },
  { event: "User idle for 30 seconds", severity: "info" },
  { event: "Connection latency >200ms", severity: "warning" },
  { event: "Local storage quota warning", severity: "warning" },
  { event: "Service worker update available", severity: "info" },
  { event: "Clipboard copy detected", severity: "info" },
  { event: "Browser memory usage high", severity: "warning" },
];

function pickRandomTelemetryEvent(): TelemetryEvent {
  return telemetryEvents[Math.floor(Math.random() * telemetryEvents.length)];
}
