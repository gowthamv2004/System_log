import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const data = [
  { time: "00:00", threats: 4, warnings: 12, normal: 45 },
  { time: "04:00", threats: 3, warnings: 8, normal: 52 },
  { time: "08:00", threats: 7, warnings: 15, normal: 48 },
  { time: "12:00", threats: 12, warnings: 22, normal: 41 },
  { time: "16:00", threats: 8, warnings: 18, normal: 44 },
  { time: "20:00", threats: 5, warnings: 14, normal: 50 },
  { time: "Now", threats: 6, warnings: 16, normal: 47 },
];

export function ThreatChart() {
  return (
    <div className="glass-card p-6 animate-fade-in" style={{ animationDelay: "0.5s" }}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Threat Activity (24h)
          </h2>
          <p className="text-sm text-muted-foreground">
            Security events distribution over time
          </p>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-destructive" />
            <span className="text-muted-foreground">Critical</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-warning" />
            <span className="text-muted-foreground">Warning</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-success" />
            <span className="text-muted-foreground">Normal</span>
          </div>
        </div>
      </div>

      <div className="h-64">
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
            />
            <Area
              type="monotone"
              dataKey="warnings"
              stroke="hsl(38, 92%, 50%)"
              fillOpacity={1}
              fill="url(#colorWarnings)"
              strokeWidth={2}
            />
            <Area
              type="monotone"
              dataKey="threats"
              stroke="hsl(0, 72%, 51%)"
              fillOpacity={1}
              fill="url(#colorThreats)"
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
