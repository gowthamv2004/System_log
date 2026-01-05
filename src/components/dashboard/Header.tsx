import { Shield, Bell, Settings, User, Activity, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";

export function Header() {
  const navigate = useNavigate();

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
            variant="ghost" 
            size="sm" 
            className="gap-2 hidden sm:flex"
            onClick={() => navigate("/setup-guide")}
          >
            <BookOpen className="w-4 h-4" />
            <span>Setup Guide</span>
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
              <p className="text-sm font-medium">Admin</p>
              <p className="text-xs text-muted-foreground">Sector HQ</p>
            </div>
          </Button>
        </div>
      </div>
    </header>
  );
}
