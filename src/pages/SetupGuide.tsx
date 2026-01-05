import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Shield,
  ArrowLeft,
  Download,
  Terminal,
  CheckCircle,
  Copy,
  Server,
  Settings,
  AlertTriangle,
  Monitor,
  Wifi,
  Globe,
  Cpu,
  Eye,
  Radio,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const CENTER_LOCATIONS = [
  "Delhi Center",
  "Mumbai Center", 
  "Chennai Center",
  "Kolkata Center",
  "Bangalore Center",
  "Hyderabad Center",
  "Pune Center",
  "Ahmedabad Center",
  "Jaipur Center",
  "Lucknow Center",
  "Chandigarh Center",
  "Bhopal Center",
];

const LOG_CATEGORIES = [
  { name: "System Logs", icon: Cpu, color: "text-blue-500", description: "Kernel, hardware, drivers, power events" },
  { name: "Security Logs", icon: Shield, color: "text-red-500", description: "Login attempts, authentication, audit events" },
  { name: "Application Logs", icon: Globe, color: "text-green-500", description: "App crashes, errors, runtime issues" },
  { name: "Service Control", icon: Radio, color: "text-purple-500", description: "Service start/stop, installations" },
  { name: "Network Logs", icon: Wifi, color: "text-cyan-500", description: "Connection events, VPN, firewall" },
  { name: "User Activity", icon: Eye, color: "text-orange-500", description: "Account changes, permissions" },
];

export default function SetupGuide() {
  const navigate = useNavigate();
  const [copiedSection, setCopiedSection] = useState<string | null>(null);

  const copyToClipboard = (text: string, section: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(section);
    toast.success("Copied to clipboard!");
    setTimeout(() => setCopiedSection(null), 2000);
  };

  const basicCommand = `.\\WindowsEventCollector.ps1 -CenterLocation "Your Center Name" -RealTime`;
  
  const fullCommand = `.\\WindowsEventCollector.ps1 -CenterLocation "Delhi Center" -LogNames @("Security", "Application", "System") -MaxEvents 100 -IntervalSeconds 30 -RealTime`;

  const downloadUrl = "/scripts/WindowsEventCollector.ps1";

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/20">
                <Shield className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-foreground tracking-tight">
                  Setup Guide
                </h1>
                <p className="text-xs text-muted-foreground">
                  Windows Event Collector Configuration
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Introduction */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Monitor className="w-5 h-5 text-primary" />
              IT System Log Analyzer - Setup Guide
            </CardTitle>
            <CardDescription>
              Follow these steps to configure Windows machines to send real-time logs to the dashboard
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {LOG_CATEGORIES.map((cat) => (
                <div key={cat.name} className="flex items-center gap-2 p-3 rounded-lg bg-secondary/50">
                  <cat.icon className={`w-4 h-4 ${cat.color}`} />
                  <div>
                    <p className="text-sm font-medium">{cat.name}</p>
                    <p className="text-xs text-muted-foreground">{cat.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Steps */}
        <div className="space-y-6">
          {/* Step 1 */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold">
                  1
                </div>
                <div>
                  <CardTitle className="text-lg">Download the PowerShell Script</CardTitle>
                  <CardDescription>Get the Windows Event Collector script</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row gap-4">
                <a href={downloadUrl} download="WindowsEventCollector.ps1">
                  <Button className="gap-2">
                    <Download className="w-4 h-4" />
                    Download Script
                  </Button>
                </a>
                <div className="text-sm text-muted-foreground">
                  <p>File: <code className="bg-secondary px-2 py-1 rounded">WindowsEventCollector.ps1</code></p>
                  <p className="mt-1">Save this file to a location on your Windows machine</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Step 2 */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold">
                  2
                </div>
                <div>
                  <CardTitle className="text-lg">Open PowerShell as Administrator</CardTitle>
                  <CardDescription>The script requires elevated privileges to read event logs</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-start gap-3 p-4 bg-warning/10 border border-warning/20 rounded-lg">
                  <AlertTriangle className="w-5 h-5 text-warning mt-0.5" />
                  <div className="text-sm">
                    <p className="font-medium text-warning">Administrator Required</p>
                    <p className="text-muted-foreground">
                      Right-click on PowerShell and select "Run as Administrator" to access Windows Event Logs
                    </p>
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-medium">Steps:</p>
                  <ol className="list-decimal list-inside text-sm text-muted-foreground space-y-1">
                    <li>Press <kbd className="bg-secondary px-1.5 py-0.5 rounded text-xs">Win + X</kbd></li>
                    <li>Select "Windows PowerShell (Admin)" or "Terminal (Admin)"</li>
                    <li>Navigate to the folder where you saved the script</li>
                  </ol>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Step 3 */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold">
                  3
                </div>
                <div>
                  <CardTitle className="text-lg">Run the Script</CardTitle>
                  <CardDescription>Execute with your center location</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="basic" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="basic">Basic Command</TabsTrigger>
                  <TabsTrigger value="advanced">Advanced Options</TabsTrigger>
                </TabsList>
                
                <TabsContent value="basic" className="mt-4 space-y-4">
                  <div className="relative">
                    <pre className="bg-secondary/50 p-4 rounded-lg text-sm overflow-x-auto font-mono">
                      {basicCommand}
                    </pre>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="absolute top-2 right-2"
                      onClick={() => copyToClipboard(basicCommand, "basic")}
                    >
                      {copiedSection === "basic" ? (
                        <CheckCircle className="w-4 h-4 text-success" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Replace <code className="bg-secondary px-1.5 py-0.5 rounded">"Your Center Name"</code> with your actual center name from the list below.
                  </p>
                </TabsContent>

                <TabsContent value="advanced" className="mt-4 space-y-4">
                  <div className="relative">
                    <pre className="bg-secondary/50 p-4 rounded-lg text-sm overflow-x-auto font-mono whitespace-pre-wrap">
                      {fullCommand}
                    </pre>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="absolute top-2 right-2"
                      onClick={() => copyToClipboard(fullCommand, "full")}
                    >
                      {copiedSection === "full" ? (
                        <CheckCircle className="w-4 h-4 text-success" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                  
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Parameters:</p>
                    <div className="grid gap-2 text-sm">
                      <div className="flex gap-2">
                        <code className="bg-secondary px-2 py-1 rounded whitespace-nowrap">-CenterLocation</code>
                        <span className="text-muted-foreground">Your center name for location filtering</span>
                      </div>
                      <div className="flex gap-2">
                        <code className="bg-secondary px-2 py-1 rounded whitespace-nowrap">-LogNames</code>
                        <span className="text-muted-foreground">Windows logs to monitor (Security, Application, System)</span>
                      </div>
                      <div className="flex gap-2">
                        <code className="bg-secondary px-2 py-1 rounded whitespace-nowrap">-MaxEvents</code>
                        <span className="text-muted-foreground">Maximum events per batch (default: 100)</span>
                      </div>
                      <div className="flex gap-2">
                        <code className="bg-secondary px-2 py-1 rounded whitespace-nowrap">-IntervalSeconds</code>
                        <span className="text-muted-foreground">Collection interval in seconds (default: 30)</span>
                      </div>
                      <div className="flex gap-2">
                        <code className="bg-secondary px-2 py-1 rounded whitespace-nowrap">-RealTime</code>
                        <span className="text-muted-foreground">Enable continuous real-time monitoring</span>
                      </div>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {/* Center Locations */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <Server className="w-5 h-5 text-primary" />
                <div>
                  <CardTitle className="text-lg">Available Center Locations</CardTitle>
                  <CardDescription>Use one of these exact names for the -CenterLocation parameter</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                {CENTER_LOCATIONS.map((location) => (
                  <Button
                    key={location}
                    variant="outline"
                    size="sm"
                    className="justify-start gap-2"
                    onClick={() => {
                      const cmd = `.\\WindowsEventCollector.ps1 -CenterLocation "${location}" -RealTime`;
                      copyToClipboard(cmd, location);
                    }}
                  >
                    <Copy className="w-3 h-3" />
                    {location}
                  </Button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-4">
                Click on a location to copy the complete command with that center name
              </p>
            </CardContent>
          </Card>

          {/* Step 4 */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold">
                  4
                </div>
                <div>
                  <CardTitle className="text-lg">Verify Connection</CardTitle>
                  <CardDescription>Check that logs are appearing in the dashboard</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-start gap-3 p-4 bg-success/10 border border-success/20 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-success mt-0.5" />
                  <div className="text-sm">
                    <p className="font-medium text-success">Success Indicators</p>
                    <ul className="text-muted-foreground mt-1 space-y-1">
                      <li>• Script shows "API connection successful"</li>
                      <li>• Script shows "Sent X events" messages</li>
                      <li>• Dashboard shows new logs appearing in real-time</li>
                    </ul>
                  </div>
                </div>
                
                <Button onClick={() => navigate("/")} className="gap-2">
                  <Terminal className="w-4 h-4" />
                  Go to Dashboard
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Troubleshooting */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <Settings className="w-5 h-5 text-primary" />
                <div>
                  <CardTitle className="text-lg">Troubleshooting</CardTitle>
                  <CardDescription>Common issues and solutions</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="border-b border-border pb-4">
                  <p className="font-medium text-sm">Execution Policy Error</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    If you see "script cannot be loaded because running scripts is disabled", run:
                  </p>
                  <div className="relative mt-2">
                    <pre className="bg-secondary/50 p-3 rounded-lg text-sm font-mono">
                      Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
                    </pre>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="absolute top-1 right-1"
                      onClick={() => copyToClipboard("Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser", "policy")}
                    >
                      {copiedSection === "policy" ? (
                        <CheckCircle className="w-4 h-4 text-success" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                </div>

                <div className="border-b border-border pb-4">
                  <p className="font-medium text-sm">Access Denied</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Make sure you're running PowerShell as Administrator
                  </p>
                </div>

                <div>
                  <p className="font-medium text-sm">No Events Found</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    The script looks for new events since the last 5 minutes. Generate some activity (login, open apps) and wait for the next collection interval.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
