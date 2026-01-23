import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Shield,
  AlertTriangle,
  Server,
  Activity,
  Eye,
  Clock,
  LogOut,
  User,
  Settings,
  MapPin,
  Loader2,
} from "lucide-react";
import { Header } from "@/components/dashboard/Header";
import { StatCard } from "@/components/dashboard/StatCard";
import { LiveLogsTable } from "@/components/dashboard/LiveLogsTable";
import { SystemLogsTable } from "@/components/dashboard/SystemLogsTable";
import { LocationStatus } from "@/components/dashboard/LocationStatus";
import { RecentAlerts } from "@/components/dashboard/RecentAlerts";
import { ThreatChart } from "@/components/dashboard/ThreatChart";
import { AIAnalysisPanel } from "@/components/dashboard/AIAnalysisPanel";
import { AlertsManager } from "@/components/dashboard/AlertsManager";
import { AdminPanel } from "@/components/dashboard/AdminPanel";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useRealtimeLogs } from "@/hooks/useRealtimeLogs";
import { useDeviceSession } from "@/hooks/useDeviceSession";
import { useLogTelemetry } from "@/hooks/useLogTelemetry";
import { ActiveDevices } from "@/components/dashboard/ActiveDevices";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const Index = () => {
  const navigate = useNavigate();
  const { user, role, location, signOut, isAdmin, isAuthenticated, isLoading } = useAuth();
  const { logs, isConnected, refetch } = useRealtimeLogs({ location, isAdmin });
  const { currentSession, allSessions, deactivateSession } = useDeviceSession();
  // Browser telemetry: logs generated every 15s for this device
  useLogTelemetry();
  const [activeTab, setActiveTab] = useState("dashboard");

  // Listen for log generation events to refetch
  useEffect(() => {
    const handleLogsGenerated = () => {
      refetch();
    };
    window.addEventListener('logs-generated', handleLogsGenerated);
    return () => window.removeEventListener('logs-generated', handleLogsGenerated);
  }, [refetch]);

  // Redirect to auth if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      navigate("/auth");
    }
  }, [isLoading, isAuthenticated, navigate]);

  // Show loading while checking auth
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Don't render if not authenticated
  if (!isAuthenticated) {
    return null;
  }

  const criticalCount = logs.filter((l) => l.severity === "critical").length;
  const warningCount = logs.filter((l) => l.severity === "warning").length;

  const handleSignOut = async () => {
    await deactivateSession();
    await signOut();
  };

  return (
    <div className="min-h-screen bg-background">
      <Header 
        userLocation={location} 
        isAdmin={isAdmin} 
        deviceId={currentSession?.id}
        deviceName={currentSession?.device_name}
      />

      {/* User Info Bar */}
      <div className="border-b border-border/50 bg-card/50">
        <div className="container mx-auto px-4 py-2 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm">{user?.email}</span>
            </div>
            <Badge variant={isAdmin ? "critical" : "info"} className="text-xs">
              {role?.toUpperCase() || "ANALYST"}
            </Badge>
            {location && !isAdmin && (
              <Badge variant="outline" className="text-xs gap-1">
                <MapPin className="w-3 h-3" />
                {location}
              </Badge>
            )}
            {isAdmin && (
              <Badge variant="success" className="text-xs">
                All Centers Access
              </Badge>
            )}
          </div>
          <Button variant="ghost" size="sm" onClick={handleSignOut} className="gap-2">
            <LogOut className="w-4 h-4" />
            Sign Out
          </Button>
        </div>
        {/* Current device indicator */}
        {currentSession && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
            <span>Device: {currentSession.device_name}</span>
          </div>
        )}
      </div>

      <main className="container mx-auto px-4 py-6 space-y-6">
        {/* Location Header for non-admin users */}
        {!isAdmin && location && (
          <div className="bg-primary/10 border border-primary/20 rounded-lg p-4 flex items-center gap-3">
            <MapPin className="w-5 h-5 text-primary" />
            <div>
              <h2 className="font-semibold">Viewing logs for: {location}</h2>
              <p className="text-sm text-muted-foreground">
                You can only see security logs from your assigned center
              </p>
            </div>
          </div>
        )}

        {/* Navigation Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className={`grid w-full max-w-2xl ${isAdmin ? "grid-cols-5" : "grid-cols-4"}`}>
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="logs">System Logs</TabsTrigger>
            <TabsTrigger value="analysis">AI Analysis</TabsTrigger>
            <TabsTrigger value="alerts">Alerts</TabsTrigger>
            {isAdmin && (
              <TabsTrigger value="admin" className="gap-1">
                <Settings className="w-3 h-3" />
                Admin
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="dashboard" className="mt-6 space-y-6">
            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                title="Active Threats"
                value={criticalCount}
                subtitle="Requires immediate attention"
                icon={AlertTriangle}
                variant="danger"
                trend={criticalCount > 0 ? { value: criticalCount, isPositive: false } : undefined}
              />
              <StatCard
                title="Systems Monitored"
                value={isAdmin ? 184 : 15}
                subtitle={isAdmin ? "Across 12 locations" : location || "Your center"}
                icon={Server}
                variant="default"
              />
              <StatCard
                title="Events Today"
                value={logs.length}
                subtitle={`${warningCount} warnings`}
                icon={Activity}
                variant="default"
                trend={{ value: 12, isPositive: true }}
              />
              <StatCard
                title="Threat Detection"
                value="99.7%"
                subtitle="AI-powered analysis"
                icon={Eye}
                variant="success"
              />
            </div>

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column - Chart & Logs */}
              <div className="lg:col-span-2 space-y-6">
                <ThreatChart />
                <LiveLogsTable logs={logs} isConnected={isConnected} />
              </div>

              {/* Right Column - Devices, Locations & Alerts */}
              <div className="space-y-6">
                {isAdmin && <ActiveDevices />}
                {isAdmin && <LocationStatus />}
                <RecentAlerts />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="logs" className="mt-6">
            <SystemLogsTable location={location} isAdmin={isAdmin} />
          </TabsContent>

          <TabsContent value="analysis" className="mt-6">
            <AIAnalysisPanel logs={logs} />
          </TabsContent>

          <TabsContent value="alerts" className="mt-6">
            <AlertsManager />
          </TabsContent>

          {isAdmin && (
            <TabsContent value="admin" className="mt-6">
              <AdminPanel />
            </TabsContent>
          )}
        </Tabs>

        {/* Footer */}
        <footer className="text-center py-6 border-t border-border/50">
          <div className="flex items-center justify-center gap-2 text-muted-foreground text-sm">
            <Shield className="w-4 h-4 text-primary" />
            <span>CRPF IT Security Operations Center</span>
            <span className="mx-2">•</span>
            <Clock className="w-4 h-4" />
            <span>Last Updated: Just Now</span>
            <span className="mx-2">•</span>
            <div className={`w-2 h-2 rounded-full ${isConnected ? "bg-success" : "bg-destructive"}`} />
            <span>{isConnected ? "Connected" : "Disconnected"}</span>
          </div>
        </footer>
      </main>
    </div>
  );
};

export default Index;
