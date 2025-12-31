import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Brain, Loader2, AlertTriangle, Shield, TrendingUp, Lightbulb } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface LogEntry {
  id?: string;
  timestamp: string;
  location: string;
  system: string;
  event: string;
  severity: string;
  source: string;
}

interface AIAnalysisProps {
  logs: LogEntry[];
}

interface AnalysisResult {
  threatLevel?: string;
  summary?: string;
  patterns?: string[];
  threats?: { name: string; severity: string; description: string }[];
  recommendations?: string[];
  concerns?: string[];
}

export function AIAnalysisPanel({ logs }: AIAnalysisProps) {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);

  const handleAnalyze = async () => {
    if (logs.length === 0) {
      toast.error("No logs to analyze");
      return;
    }

    setIsAnalyzing(true);
    try {
      const { data, error } = await supabase.functions.invoke("analyze-logs", {
        body: { logs: logs.slice(0, 50), analysisType: "threat" },
      });

      if (error) throw error;

      setAnalysis(data.analysis);
      toast.success("Analysis complete");
    } catch (error: any) {
      console.error("Analysis error:", error);
      if (error.message?.includes("429")) {
        toast.error("Rate limit exceeded. Please try again later.");
      } else if (error.message?.includes("402")) {
        toast.error("AI credits exhausted. Please add more credits.");
      } else {
        toast.error("Failed to analyze logs");
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getThreatLevelColor = (level: string) => {
    switch (level?.toUpperCase()) {
      case "CRITICAL":
        return "critical";
      case "HIGH":
        return "critical";
      case "MEDIUM":
        return "warning";
      case "LOW":
        return "success";
      default:
        return "info";
    }
  };

  return (
    <Card className="glass-card border-primary/20">
      <CardHeader className="flex flex-row items-center justify-between">
        <div className="flex items-center gap-2">
          <Brain className="w-5 h-5 text-primary" />
          <CardTitle className="text-lg">AI Threat Analysis</CardTitle>
        </div>
        <Button
          onClick={handleAnalyze}
          disabled={isAnalyzing || logs.length === 0}
          size="sm"
          className="gap-2"
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <Brain className="w-4 h-4" />
              Analyze Logs
            </>
          )}
        </Button>
      </CardHeader>
      <CardContent>
        {!analysis ? (
          <div className="text-center py-8 text-muted-foreground">
            <Brain className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>Click "Analyze Logs" to run AI-powered threat detection</p>
            <p className="text-sm mt-1">Analyzes patterns, anomalies, and security threats</p>
          </div>
        ) : (
          <div className="space-y-4 animate-fade-in">
            {/* Threat Level */}
            {analysis.threatLevel && (
              <div className="flex items-center gap-3 p-3 rounded-lg bg-background/50">
                <Shield className="w-6 h-6 text-primary" />
                <div>
                  <p className="text-sm text-muted-foreground">Overall Threat Level</p>
                  <Badge variant={getThreatLevelColor(analysis.threatLevel)} className="mt-1">
                    {analysis.threatLevel}
                  </Badge>
                </div>
              </div>
            )}

            {/* Summary */}
            {analysis.summary && (
              <div className="p-3 rounded-lg bg-background/50">
                <p className="text-sm font-medium mb-2">Summary</p>
                <p className="text-sm text-muted-foreground">{analysis.summary}</p>
              </div>
            )}

            {/* Patterns Detected */}
            {analysis.patterns && analysis.patterns.length > 0 && (
              <div className="p-3 rounded-lg bg-background/50">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp className="w-4 h-4 text-primary" />
                  <p className="text-sm font-medium">Patterns Detected</p>
                </div>
                <ul className="space-y-1">
                  {analysis.patterns.map((pattern, i) => (
                    <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                      <span className="text-primary">•</span>
                      {pattern}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Threats */}
            {analysis.threats && analysis.threats.length > 0 && (
              <div className="p-3 rounded-lg bg-background/50">
                <div className="flex items-center gap-2 mb-2">
                  <AlertTriangle className="w-4 h-4 text-warning" />
                  <p className="text-sm font-medium">Identified Threats</p>
                </div>
                <div className="space-y-2">
                  {analysis.threats.map((threat, i) => (
                    <div key={i} className="p-2 rounded bg-background/80 border border-border/50">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium">{threat.name}</span>
                        <Badge variant={getThreatLevelColor(threat.severity)} className="text-xs">
                          {threat.severity}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">{threat.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recommendations */}
            {analysis.recommendations && analysis.recommendations.length > 0 && (
              <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
                <div className="flex items-center gap-2 mb-2">
                  <Lightbulb className="w-4 h-4 text-primary" />
                  <p className="text-sm font-medium text-primary">Recommendations</p>
                </div>
                <ul className="space-y-1">
                  {analysis.recommendations.map((rec, i) => (
                    <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                      <span className="text-primary font-bold">{i + 1}.</span>
                      {rec}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
