import { useState, useEffect } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

interface ChartDataPoint {
  time: string;
  threats: number;
  warnings: number;
  normal: number;
}

export function ThreatChart() {
  const [data, setData] = useState<ChartDataPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const { isAdmin, location } = useAuth();

  useEffect(() => {
    fetchChartData();

    // Subscribe to realtime updates
    const channel = supabase
      .channel("threat-chart-updates")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "security_logs",
        },
        () => {
          // Refetch data when new logs come in
          fetchChartData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isAdmin, location]);

  const fetchChartData = async () => {
    try {
      // Get logs from the last 24 hours
      // RLS automatically filters based on user role and location
      const now = new Date();
      const past24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);

      const { data: logs, error } = await supabase
        .from("security_logs")
        .select("timestamp, severity")
        .gte("timestamp", past24h.toISOString())
        .order("timestamp", { ascending: true });

      if (error) throw error;

      // Group logs by 4-hour intervals
      const intervals: Record<string, { threats: number; warnings: number; normal: number }> = {};
      
      // Initialize 6 intervals for the past 24 hours
      for (let i = 0; i < 6; i++) {
        const intervalStart = new Date(now.getTime() - (5 - i) * 4 * 60 * 60 * 1000);
        const hour = intervalStart.getHours();
        const label = i === 5 ? "Now" : `${hour.toString().padStart(2, "0")}:00`;
        intervals[label] = { threats: 0, warnings: 0, normal: 0 };
      }

      // Count logs in each interval
      (logs || []).forEach((log) => {
        const logTime = new Date(log.timestamp);
        const hoursAgo = (now.getTime() - logTime.getTime()) / (1000 * 60 * 60);
        const intervalIndex = Math.floor((24 - hoursAgo) / 4);
        
        if (intervalIndex >= 0 && intervalIndex < 6) {
          const keys = Object.keys(intervals);
          const key = keys[intervalIndex];
          
          if (key && intervals[key]) {
            if (log.severity === "critical") {
              intervals[key].threats++;
            } else if (log.severity === "warning") {
              intervals[key].warnings++;
            } else {
              intervals[key].normal++;
            }
          }
        }
      });

      // Convert to array format for chart
      const chartData: ChartDataPoint[] = Object.entries(intervals).map(([time, counts]) => ({
        time,
        ...counts,
      }));

      setData(chartData);
    } catch (error) {
      console.error("Error fetching chart data:", error);
      // Set empty data on error
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  const totalThreats = data.reduce((sum, d) => sum + d.threats, 0);
  const totalWarnings = data.reduce((sum, d) => sum + d.warnings, 0);
  const totalNormal = data.reduce((sum, d) => sum + d.normal, 0);

  return (
    <div className="glass-card p-6 animate-fade-in" style={{ animationDelay: "0.5s" }}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Threat Activity (24h)
          </h2>
          <p className="text-sm text-muted-foreground">
            {totalThreats + totalWarnings + totalNormal} total events
            {!isAdmin && location && (
              <span className="ml-1">• {location}</span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-destructive" />
            <span className="text-muted-foreground">Critical ({totalThreats})</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-warning" />
            <span className="text-muted-foreground">Warning ({totalWarnings})</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-success" />
            <span className="text-muted-foreground">Normal ({totalNormal})</span>
          </div>
        </div>
      </div>

      <div className="h-64">
        {loading ? (
          <div className="h-full flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : data.length === 0 || (totalThreats === 0 && totalWarnings === 0 && totalNormal === 0) ? (
          <div className="h-full flex items-center justify-center text-muted-foreground">
            No data available for the last 24 hours
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                <linearGradient id="colorThreats" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(0, 72%, 51%)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(0, 72%, 51%)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorWarnings" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(38, 92%, 50%)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(38, 92%, 50%)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorNormal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(142, 71%, 45%)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(142, 71%, 45%)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(222, 30%, 18%)" />
              <XAxis
                dataKey="time"
                stroke="hsl(215, 20%, 55%)"
                fontSize={12}
                tickLine={false}
              />
              <YAxis
                stroke="hsl(215, 20%, 55%)"
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(222, 47%, 8%)",
                  border: "1px solid hsl(222, 30%, 18%)",
                  borderRadius: "8px",
                  color: "hsl(210, 40%, 96%)",
                }}
              />
              <Area
                type="monotone"
                dataKey="normal"
                stroke="hsl(142, 71%, 45%)"
                fillOpacity={1}
                fill="url(#colorNormal)"
                strokeWidth={2}
                name="Normal"
              />
              <Area
                type="monotone"
                dataKey="warnings"
                stroke="hsl(38, 92%, 50%)"
                fillOpacity={1}
                fill="url(#colorWarnings)"
                strokeWidth={2}
                name="Warning"
              />
              <Area
                type="monotone"
                dataKey="threats"
                stroke="hsl(0, 72%, 51%)"
                fillOpacity={1}
                fill="url(#colorThreats)"
                strokeWidth={2}
                name="Critical"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}