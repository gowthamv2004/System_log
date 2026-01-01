import { useState, useEffect } from "react";
import { Users, Shield, Settings, UserCheck, UserX, Save, RefreshCw } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";

interface UserWithRole {
  id: string;
  user_id: string;
  email: string;
  full_name: string | null;
  role: "admin" | "analyst";
  created_at: string;
}

interface SystemSettings {
  warning_threshold: number;
  critical_threshold: number;
  email_alerts_enabled: boolean;
}

export function AdminPanel() {
  const { user } = useAuth();
  const [users, setUsers] = useState<UserWithRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);
  const [settings, setSettings] = useState<SystemSettings>({
    warning_threshold: 10,
    critical_threshold: 3,
    email_alerts_enabled: true,
  });
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    fetchUsers();
    fetchSettings();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      // Fetch profiles with their roles
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("*");

      if (profilesError) throw profilesError;

      const { data: roles, error: rolesError } = await supabase
        .from("user_roles")
        .select("*");

      if (rolesError) throw rolesError;

      // Combine profiles with roles
      const usersWithRoles: UserWithRole[] = (profiles || []).map((profile) => {
        const userRole = roles?.find((r) => r.user_id === profile.user_id);
        return {
          id: profile.id,
          user_id: profile.user_id,
          email: profile.email || "",
          full_name: profile.full_name,
          role: (userRole?.role as "admin" | "analyst") || "analyst",
          created_at: profile.created_at,
        };
      });

      setUsers(usersWithRoles);
    } catch (error) {
      console.error("Error fetching users:", error);
      toast.error("Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  const fetchSettings = async () => {
    if (!user?.id) return;
    
    try {
      const { data, error } = await supabase
        .from("alert_settings")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setSettings({
          warning_threshold: data.warning_threshold || 10,
          critical_threshold: data.critical_threshold || 3,
          email_alerts_enabled: data.email_alerts_enabled ?? true,
        });
      }
    } catch (error) {
      console.error("Error fetching settings:", error);
    }
  };

  const updateUserRole = async (userId: string, newRole: "admin" | "analyst") => {
    setUpdatingUserId(userId);
    try {
      const { error } = await supabase
        .from("user_roles")
        .update({ role: newRole })
        .eq("user_id", userId);

      if (error) throw error;

      setUsers((prev) =>
        prev.map((u) => (u.user_id === userId ? { ...u, role: newRole } : u))
      );

      toast.success(`User role updated to ${newRole}`);
    } catch (error) {
      console.error("Error updating role:", error);
      toast.error("Failed to update user role");
    } finally {
      setUpdatingUserId(null);
    }
  };

  const saveSettings = async () => {
    if (!user?.id) return;
    
    setSavingSettings(true);
    try {
      const { error } = await supabase
        .from("alert_settings")
        .update({
          warning_threshold: settings.warning_threshold,
          critical_threshold: settings.critical_threshold,
          email_alerts_enabled: settings.email_alerts_enabled,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", user.id);

      if (error) throw error;

      toast.success("Settings saved successfully");
    } catch (error) {
      console.error("Error saving settings:", error);
      toast.error("Failed to save settings");
    } finally {
      setSavingSettings(false);
    }
  };

  const adminCount = users.filter((u) => u.role === "admin").length;
  const analystCount = users.filter((u) => u.role === "analyst").length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Admin Panel</h2>
          <p className="text-muted-foreground">
            Manage users, roles, and system settings
          </p>
        </div>
        <Button onClick={fetchUsers} variant="outline" className="gap-2">
          <RefreshCw className="w-4 h-4" />
          Refresh
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Users
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <Users className="w-8 h-8 text-primary" />
              <span className="text-3xl font-bold text-foreground">
                {users.length}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Administrators
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <Shield className="w-8 h-8 text-destructive" />
              <span className="text-3xl font-bold text-foreground">
                {adminCount}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Analysts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <UserCheck className="w-8 h-8 text-success" />
              <span className="text-3xl font-bold text-foreground">
                {analystCount}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="users" className="space-y-4">
        <TabsList>
          <TabsTrigger value="users" className="gap-2">
            <Users className="w-4 h-4" />
            User Management
          </TabsTrigger>
          <TabsTrigger value="settings" className="gap-2">
            <Settings className="w-4 h-4" />
            Alert Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="users">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle>User Management</CardTitle>
              <CardDescription>
                View and manage user roles. Assign admin privileges or analyst access.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <RefreshCw className="w-6 h-6 animate-spin text-primary" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>User</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Current Role</TableHead>
                        <TableHead>Joined</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {users.map((userItem) => (
                        <TableRow key={userItem.id}>
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-2">
                              {userItem.role === "admin" ? (
                                <Shield className="w-4 h-4 text-destructive" />
                              ) : (
                                <UserCheck className="w-4 h-4 text-success" />
                              )}
                              {userItem.full_name || "—"}
                            </div>
                          </TableCell>
                          <TableCell className="font-mono text-sm">
                            {userItem.email}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                userItem.role === "admin" ? "critical" : "info"
                              }
                            >
                              {userItem.role.toUpperCase()}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-muted-foreground text-sm">
                            {new Date(userItem.created_at).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            <Select
                              value={userItem.role}
                              onValueChange={(value: "admin" | "analyst") =>
                                updateUserRole(userItem.user_id, value)
                              }
                              disabled={
                                updatingUserId === userItem.user_id ||
                                userItem.user_id === user?.id
                              }
                            >
                              <SelectTrigger className="w-32">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="analyst">Analyst</SelectItem>
                                <SelectItem value="admin">Admin</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  {users.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      No users found
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle>System-Wide Alert Settings</CardTitle>
              <CardDescription>
                Configure thresholds for generating alerts across the system.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="warning-threshold">
                    Warning Alert Threshold
                  </Label>
                  <Input
                    id="warning-threshold"
                    type="number"
                    min={1}
                    max={100}
                    value={settings.warning_threshold}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        warning_threshold: parseInt(e.target.value) || 10,
                      }))
                    }
                    className="bg-secondary/50"
                  />
                  <p className="text-xs text-muted-foreground">
                    Number of warning events before triggering an alert
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="critical-threshold">
                    Critical Alert Threshold
                  </Label>
                  <Input
                    id="critical-threshold"
                    type="number"
                    min={1}
                    max={100}
                    value={settings.critical_threshold}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        critical_threshold: parseInt(e.target.value) || 3,
                      }))
                    }
                    className="bg-secondary/50"
                  />
                  <p className="text-xs text-muted-foreground">
                    Number of critical events before triggering an alert
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border/50 p-4">
                <div className="space-y-0.5">
                  <Label>Email Notifications</Label>
                  <p className="text-sm text-muted-foreground">
                    Receive email alerts for critical security events
                  </p>
                </div>
                <Switch
                  checked={settings.email_alerts_enabled}
                  onCheckedChange={(checked) =>
                    setSettings((prev) => ({
                      ...prev,
                      email_alerts_enabled: checked,
                    }))
                  }
                />
              </div>

              <Button
                onClick={saveSettings}
                disabled={savingSettings}
                className="gap-2"
              >
                {savingSettings ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Save Settings
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
