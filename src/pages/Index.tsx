import {
  Shield,
  AlertTriangle,
  Server,
  Activity,
  Eye,
  Clock,
} from "lucide-react";
import { Header } from "@/components/dashboard/Header";
import { StatCard } from "@/components/dashboard/StatCard";
import { LiveLogsTable } from "@/components/dashboard/LiveLogsTable";

import { LocationStatus } from "@/components/dashboard/LocationStatus";
import { RecentAlerts } from "@/components/dashboard/RecentAlerts";
import { ThreatChart } from "@/components/dashboard/ThreatChart";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="container mx-auto px-4 py-6 space-y-6">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Active Threats"
            value={6}
            subtitle="Requires immediate attention"
            icon={AlertTriangle}
            variant="danger"
            trend={{ value: 23, isPositive: false }}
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
            value="2,847"
            subtitle="1,204 analyzed"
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

        {/* Footer */}
        <footer className="text-center py-6 border-t border-border/50">
          <div className="flex items-center justify-center gap-2 text-muted-foreground text-sm">
            <Shield className="w-4 h-4 text-primary" />
            <span>CRPF IT Security Operations Center</span>
            <span className="mx-2">•</span>
            <Clock className="w-4 h-4" />
            <span>Last Updated: Just Now</span>
          </div>
        </footer>
      </main>
    </div>
  );
};

export default Index;
