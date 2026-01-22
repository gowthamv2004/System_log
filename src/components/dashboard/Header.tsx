import { Shield, Bell, Settings, User, Activity, Play, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface HeaderProps {
  userLocation?: string | null;
  isAdmin?: boolean;
  deviceId?: string | null;
  deviceName?: string | null;
}

export function Header({ userLocation, isAdmin, deviceId, deviceName }: HeaderProps) {
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerateLogs = async () => {
    setIsGenerating(true);
    try {
      // Generate for user's location, or random locations if admin
      const location = isAdmin ? undefined : (userLocation || 'Delhi HQ');
      
      const { data, error } = await supabase.functions.invoke('generate-logs', {
        body: { 
          count: 10, 
          location,
          device_id: deviceId,
          device_name: deviceName
        }
      });
      
      if (error) throw error;
      toast.success(`Generated ${data.count} logs for ${deviceName || location || 'all locations'}`);
      
      // Dispatch event to trigger refetch
      window.dispatchEvent(new Event('logs-generated'));
    } catch (error) {
      console.error('Error generating logs:', error);
      toast.error('Failed to generate logs');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <header className="border-b border-border/50 bg-card/50 backdrop-blur-xl sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/20 glow-primary">
              <Shield className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-foreground tracking-tight">
                CRPF Log Analyzer
              </h1>
              <p className="text-xs text-muted-foreground">
                Centralized Security Monitoring
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary/50 text-sm">
            <Activity className="w-4 h-4 text-success animate-pulse" />
            <span className="text-muted-foreground">System Status:</span>
            <span className="text-success font-medium">Operational</span>
          </div>

          <Button 
            variant="default" 
            size="sm" 
            className="gap-2"
            onClick={handleGenerateLogs}
            disabled={isGenerating}
          >
            {isGenerating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-4 h-4" />
            )}
            <span className="hidden sm:inline">
              {isGenerating ? 'Generating...' : 'Generate Logs'}
            </span>
          </Button>

          <Button variant="ghost" size="icon" className="relative">
            <Bell className="w-5 h-5" />
            <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-destructive rounded-full text-[10px] font-bold flex items-center justify-center text-destructive-foreground">
              4
            </span>
          </Button>

          <Button variant="ghost" size="icon">
            <Settings className="w-5 h-5" />
          </Button>

          <div className="w-px h-6 bg-border/50 mx-2 hidden sm:block" />

          <Button variant="ghost" className="gap-2 hidden sm:flex">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
              <User className="w-4 h-4 text-primary" />
            </div>
            <div className="text-left">
              <p className="text-sm font-medium">{isAdmin ? 'Admin' : 'Analyst'}</p>
              <p className="text-xs text-muted-foreground">{userLocation || 'All Centers'}</p>
            </div>
          </Button>
        </div>
      </div>
    </header>
  );
}
