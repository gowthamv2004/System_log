import { useState } from "react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const Index = () => {
  const { user, role, signOut, isAdmin } = useAuth();
  const { logs, isConnected } = useRealtimeLogs();
  const [activeTab, setActiveTab] = useState("dashboard");

  const criticalCount = logs.filter((l) => l.severity === "critical").length;
  const warningCount = logs.filter((l) => l.severity === "warning").length;

  return (
    <div className="min-h-screen bg-background">
      <Header />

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
          </div>
          <Button variant="ghost" size="sm" onClick={signOut} className="gap-2">
            <LogOut className="w-4 h-4" />
            Sign Out
          </Button>
        </div>
      </div>

      <main className="container mx-auto px-4 py-6 space-y-6">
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
                value={184}
                subtitle="Across 12 locations"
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
                <LiveLogsTable />
              </div>

              {/* Right Column - Locations & Alerts */}
              <div className="space-y-6">
                <LocationStatus />
                <RecentAlerts />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="logs" className="mt-6">
            <SystemLogsTable />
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
