import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Monitor,
  Clock,
  MapPin,
  Server,
  Shield,
  AlertTriangle,
  Info,
  CheckCircle,
  XCircle,
  Code,
  Brain,
  Loader2,
  Copy,
  Check,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";

interface LogEntry {
  id: string;
  timestamp: string;
  location: string;
  system: string;
  event: string;
  severity: "info" | "warning" | "critical" | "success";
  source: string | null;
  raw_data?: unknown;
  threat_score?: number | null;
  analyzed?: boolean | null;
}

interface LogDetailModalProps {
  log: LogEntry | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const severityConfig = {
  critical: {
    icon: XCircle,
    label: "CRITICAL",
    className: "bg-destructive text-destructive-foreground",
    iconClass: "text-destructive",
  },
  warning: {
    icon: AlertTriangle,
    label: "WARNING",
    className: "bg-warning text-warning-foreground",
    iconClass: "text-warning",
  },
  info: {
    icon: Info,
    label: "INFO",
    className: "bg-primary/20 text-primary",
    iconClass: "text-primary",
  },
  success: {
    icon: CheckCircle,
    label: "SUCCESS",
    className: "bg-success/20 text-success",
    iconClass: "text-success",
  },
};

export function LogDetailModal({ log, open, onOpenChange }: LogDetailModalProps) {
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<{
    threat_level: string;
    summary: string;
    patterns: string[];
    recommendations: string[];
  } | null>(null);
  const [copied, setCopied] = useState(false);

  if (!log) return null;

  const config = severityConfig[log.severity];
  const SeverityIcon = config.icon;

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return {
      date: date.toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      }),
      time: date.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      }),
      iso: date.toISOString(),
    };
  };

  const timestamp = formatTimestamp(log.timestamp);

  const analyzeLog = async () => {
    setAnalyzing(true);
    try {
      const { data, error } = await supabase.functions.invoke("analyze-logs", {
        body: { logIds: [log.id] },
      });

      if (error) throw error;

      setAnalysis({
        threat_level: data.threat_level || "low",
        summary: data.summary || "No significant threats detected.",
        patterns: data.patterns_detected || [],
        recommendations: data.recommendations || [],
      });

      toast({
        title: "Analysis Complete",
        description: "AI threat analysis has been completed.",
      });
    } catch (error) {
      console.error("Error analyzing log:", error);
      toast({
        title: "Analysis Failed",
        description: "Failed to analyze log entry.",
        variant: "destructive",
      });
    } finally {
      setAnalyzing(false);
    }
  };

  const copyRawData = async () => {
    const rawText = JSON.stringify(log.raw_data || log, null, 2);
    await navigator.clipboard.writeText(rawText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({
      title: "Copied",
      description: "Raw data copied to clipboard.",
    });
  };

  const getThreatLevelBadge = (level: string) => {
    const levels: Record<string, string> = {
      critical: "bg-destructive text-destructive-foreground",
      high: "bg-destructive/80 text-destructive-foreground",
      medium: "bg-warning text-warning-foreground",
      low: "bg-success/20 text-success",
    };
    return levels[level.toLowerCase()] || levels.low;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] p-0 gap-0 bg-card border-border/50">
        <DialogHeader className="p-6 pb-4 border-b border-border/50">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className={cn("p-2 rounded-lg", config.className)}>
                <SeverityIcon className="w-5 h-5" />
              </div>
              <div>
                <DialogTitle className="text-xl font-semibold text-foreground">
                  {log.system}
                </DialogTitle>
                <DialogDescription className="text-muted-foreground mt-1">
                  Event ID: {log.id.slice(0, 8).toUpperCase()}
                </DialogDescription>
              </div>
            </div>
            <Badge className={cn("px-3 py-1", config.className)}>
              {config.label}
            </Badge>
          </div>
        </DialogHeader>

        <Tabs defaultValue="details" className="flex-1">
          <TabsList className="w-full justify-start rounded-none border-b border-border/50 bg-transparent px-6 h-12">
            <TabsTrigger
              value="details"
              className="data-[state=active]:bg-secondary/50 rounded-md px-4"
            >
              <Info className="w-4 h-4 mr-2" />
              Details
            </TabsTrigger>
            <TabsTrigger
              value="raw"
              className="data-[state=active]:bg-secondary/50 rounded-md px-4"
            >
              <Code className="w-4 h-4 mr-2" />
              Raw Data
            </TabsTrigger>
            <TabsTrigger
              value="analysis"
              className="data-[state=active]:bg-secondary/50 rounded-md px-4"
            >
              <Brain className="w-4 h-4 mr-2" />
              AI Analysis
            </TabsTrigger>
          </TabsList>

          <ScrollArea className="h-[400px]">
            <TabsContent value="details" className="p-6 m-0 space-y-6">
              <div className="glass-card p-4">
                <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  Event Message
                </h4>
                <p className="text-foreground text-base leading-relaxed">
                  {log.event}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="glass-card p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="w-4 h-4 text-primary" />
                    <span className="text-sm font-semibold text-muted-foreground uppercase">
                      Timestamp
                    </span>
                  </div>
                  <p className="text-foreground font-mono text-sm">{timestamp.date}</p>
                  <p className="text-primary font-mono text-sm">{timestamp.time}</p>
                </div>

                <div className="glass-card p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <MapPin className="w-4 h-4 text-primary" />
                    <span className="text-sm font-semibold text-muted-foreground uppercase">
                      Location
                    </span>
                  </div>
                  <p className="text-foreground">{log.location}</p>
                </div>

                <div className="glass-card p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Server className="w-4 h-4 text-primary" />
                    <span className="text-sm font-semibold text-muted-foreground uppercase">
                      System
                    </span>
                  </div>
                  <p className="text-foreground">{log.system}</p>
                </div>

                <div className="glass-card p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Monitor className="w-4 h-4 text-primary" />
                    <span className="text-sm font-semibold text-muted-foreground uppercase">
                      Source
                    </span>
                  </div>
                  <p className="text-foreground">{log.source || "System"}</p>
                </div>
              </div>

              {log.threat_score !== null && log.threat_score !== undefined && (
                <div className="glass-card p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Shield className="w-4 h-4 text-primary" />
                    <span className="text-sm font-semibold text-muted-foreground uppercase">
                      Threat Score
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex-1 bg-secondary rounded-full h-3 overflow-hidden">
                      <div
                        className={cn(
                          "h-full transition-all duration-500",
                          log.threat_score >= 70
                            ? "bg-destructive"
                            : log.threat_score >= 40
                            ? "bg-warning"
                            : "bg-success"
                        )}
                        style={{ width: `${log.threat_score}%` }}
                      />
                    </div>
                    <span className="font-mono font-bold text-foreground">
                      {log.threat_score}/100
                    </span>
                  </div>
                </div>
              )}
            </TabsContent>

            <TabsContent value="raw" className="p-6 m-0">
              <div className="flex justify-between items-center mb-4">
                <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                  Raw Event Data
                </h4>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={copyRawData}
                  className="gap-2"
                >
                  {copied ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  {copied ? "Copied" : "Copy"}
                </Button>
              </div>
              <div className="glass-card p-4 font-mono text-sm overflow-x-auto">
                <pre className="text-foreground whitespace-pre-wrap break-words">
                  {JSON.stringify(log.raw_data || log, null, 2)}
                </pre>
              </div>
            </TabsContent>

            <TabsContent value="analysis" className="p-6 m-0 space-y-4">
              {!analysis ? (
                <div className="text-center py-8">
                  <Brain className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground mb-4">
                    Run AI-powered threat analysis on this log entry
                  </p>
                  <Button
                    onClick={analyzeLog}
                    disabled={analyzing}
                    className="gap-2"
                  >
                    {analyzing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Brain className="w-4 h-4" />
                        Analyze with AI
                      </>
                    )}
                  </Button>
                </div>
              ) : (
                <>
                  <div className="glass-card p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-sm font-semibold text-muted-foreground uppercase">
                        Threat Level
                      </h4>
                      <Badge className={getThreatLevelBadge(analysis.threat_level)}>
                        {analysis.threat_level.toUpperCase()}
                      </Badge>
                    </div>
                    <p className="text-foreground">{analysis.summary}</p>
                  </div>

                  {analysis.patterns.length > 0 && (
                    <div className="glass-card p-4">
                      <h4 className="text-sm font-semibold text-muted-foreground uppercase mb-3">
                        Patterns Detected
                      </h4>
                      <ul className="space-y-2">
                        {analysis.patterns.map((pattern, index) => (
                          <li
                            key={index}
                            className="flex items-start gap-2 text-foreground"
                          >
                            <AlertTriangle className="w-4 h-4 text-warning mt-0.5" />
                            {pattern}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {analysis.recommendations.length > 0 && (
                    <div className="glass-card p-4">
                      <h4 className="text-sm font-semibold text-muted-foreground uppercase mb-3">
                        Recommendations
                      </h4>
                      <ul className="space-y-2">
                        {analysis.recommendations.map((rec, index) => (
                          <li
                            key={index}
                            className="flex items-start gap-2 text-foreground"
                          >
                            <CheckCircle className="w-4 h-4 text-success mt-0.5" />
                            {rec}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <Button
                    variant="outline"
                    onClick={analyzeLog}
                    disabled={analyzing}
                    className="gap-2"
                  >
                    {analyzing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Re-analyzing...
                      </>
                    ) : (
                      <>
                        <Brain className="w-4 h-4" />
                        Re-analyze
                      </>
                    )}
                  </Button>
                </>
              )}
            </TabsContent>
          </ScrollArea>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
