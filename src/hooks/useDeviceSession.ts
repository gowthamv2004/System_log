import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

interface DeviceSession {
  id: string;
  user_id: string;
  device_name: string;
  device_type: string | null;
  browser: string | null;
  os: string | null;
  ip_address: string | null;
  location: string | null;
  is_active: boolean;
  last_seen_at: string;
  created_at: string;
}

interface DeviceInfo {
  deviceName: string;
  deviceType: string;
  browser: string;
  os: string;
}

function getDeviceInfo(): DeviceInfo {
  const userAgent = navigator.userAgent;
  
  // Detect OS
  let os = "Unknown OS";
  if (userAgent.includes("Windows NT 10")) os = "Windows 10/11";
  else if (userAgent.includes("Windows")) os = "Windows";
  else if (userAgent.includes("Mac OS X")) os = "macOS";
  else if (userAgent.includes("Linux")) os = "Linux";
  else if (userAgent.includes("Android")) os = "Android";
  else if (userAgent.includes("iOS") || userAgent.includes("iPhone") || userAgent.includes("iPad")) os = "iOS";

  // Detect Browser
  let browser = "Unknown Browser";
  if (userAgent.includes("Firefox")) browser = "Firefox";
  else if (userAgent.includes("Edg")) browser = "Microsoft Edge";
  else if (userAgent.includes("Chrome")) browser = "Chrome";
  else if (userAgent.includes("Safari")) browser = "Safari";
  else if (userAgent.includes("Opera") || userAgent.includes("OPR")) browser = "Opera";

  // Detect Device Type
  let deviceType = "Desktop";
  if (/Mobi|Android|iPhone|iPad|iPod|tablet/i.test(userAgent)) {
    deviceType = userAgent.includes("iPad") || (userAgent.includes("Android") && !userAgent.includes("Mobile")) 
      ? "Tablet" 
      : "Mobile";
  }

  // Generate device name
  const deviceName = `${os} - ${browser} (${deviceType})`;

  return { deviceName, deviceType, browser, os };
}

export function useDeviceSession() {
  const { user, location, isAuthenticated } = useAuth();
  const [session, setSession] = useState<DeviceSession | null>(null);
  const [allSessions, setAllSessions] = useState<DeviceSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const registerDevice = useCallback(async () => {
    if (!user) return null;

    const deviceInfo = getDeviceInfo();
    
    // Check if device session already exists for this user/browser combo
    const { data: existingSessions } = await supabase
      .from("device_sessions")
      .select("*")
      .eq("user_id", user.id)
      .eq("device_name", deviceInfo.deviceName)
      .eq("is_active", true)
      .single();

    if (existingSessions) {
      // Update last seen
      await supabase
        .from("device_sessions")
        .update({ last_seen_at: new Date().toISOString() })
        .eq("id", existingSessions.id);
      
      setSession(existingSessions);
      return existingSessions;
    }

    // Create new device session
    const { data: newSession, error } = await supabase
      .from("device_sessions")
      .insert({
        user_id: user.id,
        device_name: deviceInfo.deviceName,
        device_type: deviceInfo.deviceType,
        browser: deviceInfo.browser,
        os: deviceInfo.os,
        location: location,
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      console.error("Error registering device:", error);
      return null;
    }

    setSession(newSession);
    return newSession;
  }, [user, location]);

  const deactivateSession = useCallback(async () => {
    if (!session) return;
    
    await supabase
      .from("device_sessions")
      .update({ is_active: false })
      .eq("id", session.id);
    
    setSession(null);
  }, [session]);

  const fetchAllActiveSessions = useCallback(async () => {
    const { data, error } = await supabase
      .from("device_sessions")
      .select("*")
      .eq("is_active", true)
      .order("last_seen_at", { ascending: false });

    if (!error && data) {
      setAllSessions(data);
    }
  }, []);

  // Register device on login
  useEffect(() => {
    if (isAuthenticated && user) {
      setIsLoading(true);
      registerDevice().finally(() => setIsLoading(false));
    }
  }, [isAuthenticated, user, registerDevice]);

  // Subscribe to realtime device session changes
  useEffect(() => {
    if (!isAuthenticated) return;

    fetchAllActiveSessions();

    const channel = supabase
      .channel("device-sessions-realtime")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "device_sessions",
        },
        () => {
          fetchAllActiveSessions();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isAuthenticated, fetchAllActiveSessions]);

  // Update last seen periodically
  useEffect(() => {
    if (!session) return;

    const interval = setInterval(async () => {
      await supabase
        .from("device_sessions")
        .update({ last_seen_at: new Date().toISOString() })
        .eq("id", session.id);
    }, 30000); // Every 30 seconds

    return () => clearInterval(interval);
  }, [session]);

  // Deactivate on page unload
  useEffect(() => {
    const handleUnload = () => {
      if (session) {
        // Use sendBeacon for reliable unload tracking
        navigator.sendBeacon?.(
          `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/device_sessions?id=eq.${session.id}`,
          JSON.stringify({ is_active: false })
        );
      }
    };

    window.addEventListener("beforeunload", handleUnload);
    return () => window.removeEventListener("beforeunload", handleUnload);
  }, [session]);

  return {
    currentSession: session,
    allSessions,
    isLoading,
    registerDevice,
    deactivateSession,
    refreshSessions: fetchAllActiveSessions,
  };
}
