import { useState, useEffect } from "react";
import { Users, Shield, Settings, UserCheck, Save, RefreshCw, Key, Copy, Trash2, Plus, MapPin, UserPlus } from "lucide-react";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { format } from "date-fns";

interface UserWithRole {
  id: string;
  user_id: string;
  email: string;
  full_name: string | null;
  location: string | null;
  role: "admin" | "analyst";
  created_at: string;
}

interface SystemSettings {
  warning_threshold: number;
  critical_threshold: number;
  email_alerts_enabled: boolean;
}

interface AgentApiKey {
  id: string;
  location: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  last_used_at: string | null;
}

// Generate a secure random API key
function generateApiKey(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const prefix = 'crpf_agent_';
  let key = prefix;
  for (let i = 0; i < 32; i++) {
    key += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return key;
}

// Hash function for API key
async function hashApiKey(apiKey: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(apiKey);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Available locations for the system
const LOCATIONS = [
  "Delhi HQ",
  "Mumbai Sector",
  "Bangalore Center",
  "Chennai Office",
  "Kolkata Region",
  "Hyderabad Zone",
  "Pune Office",
  "Ahmedabad Center",
  "Jaipur Office",
  "Lucknow Region",
  "Chandigarh Zone",
  "Bhopal Center",
];

export function AdminPanel() {
  const { user } = useAuth();
  const [users, setUsers] = useState<UserWithRole[]>([]);
  const [apiKeys, setApiKeys] = useState<AgentApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiKeysLoading, setApiKeysLoading] = useState(true);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);
  const [settings, setSettings] = useState<SystemSettings>({
    warning_threshold: 10,
    critical_threshold: 3,
    email_alerts_enabled: true,
  });
  const [savingSettings, setSavingSettings] = useState(false);
  
  // New API key dialog state
  const [newKeyDialogOpen, setNewKeyDialogOpen] = useState(false);
  const [newKeyLocation, setNewKeyLocation] = useState("");
  const [newKeyDescription, setNewKeyDescription] = useState("");
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);
  const [creatingKey, setCreatingKey] = useState(false);

  // Add user dialog state
  const [addUserDialogOpen, setAddUserDialogOpen] = useState(false);
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newUserFullName, setNewUserFullName] = useState("");
  const [newUserLocation, setNewUserLocation] = useState("");
  const [newUserRole, setNewUserRole] = useState<"admin" | "analyst">("analyst");
  const [creatingUser, setCreatingUser] = useState(false);

  useEffect(() => {
    fetchUsers();
    fetchSettings();
    fetchApiKeys();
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
          location: profile.location,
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

  const fetchApiKeys = async () => {
    setApiKeysLoading(true);
    try {
      const { data, error } = await supabase
        .from("agent_api_keys")
        .select("id, location, description, is_active, created_at, last_used_at")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setApiKeys(data || []);
    } catch (error) {
      console.error("Error fetching API keys:", error);
      toast.error("Failed to load API keys");
    } finally {
      setApiKeysLoading(false);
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

  const updateUserLocation = async (userId: string, newLocation: string) => {
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ location: newLocation })
        .eq("user_id", userId);

      if (error) throw error;

      setUsers((prev) =>
        prev.map((u) => (u.user_id === userId ? { ...u, location: newLocation } : u))
      );

      toast.success(`User location updated to ${newLocation}`);
    } catch (error) {
      console.error("Error updating location:", error);
      toast.error("Failed to update user location");
    }
  };

  const createApiKey = async () => {
    if (!newKeyLocation) {
      toast.error("Please select a location");
      return;
    }

    setCreatingKey(true);
    try {
      const apiKey = generateApiKey();
      const apiKeyHash = await hashApiKey(apiKey);

      const { error } = await supabase.from("agent_api_keys").insert({
        location: newKeyLocation,
        description: newKeyDescription || null,
        api_key_hash: apiKeyHash,
        created_by: user?.id,
      });

      if (error) throw error;

      setGeneratedKey(apiKey);
      fetchApiKeys();
      toast.success("API key created successfully");
    } catch (error) {
      console.error("Error creating API key:", error);
      toast.error("Failed to create API key");
    } finally {
      setCreatingKey(false);
    }
  };

  const toggleApiKeyStatus = async (keyId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from("agent_api_keys")
        .update({ is_active: !currentStatus })
        .eq("id", keyId);

      if (error) throw error;

      setApiKeys((prev) =>
        prev.map((k) => (k.id === keyId ? { ...k, is_active: !currentStatus } : k))
      );

      toast.success(`API key ${!currentStatus ? "activated" : "deactivated"}`);
    } catch (error) {
      console.error("Error toggling API key:", error);
      toast.error("Failed to update API key status");
    }
  };

  const deleteApiKey = async (keyId: string) => {
    try {
      const { error } = await supabase
        .from("agent_api_keys")
        .delete()
        .eq("id", keyId);

      if (error) throw error;

      setApiKeys((prev) => prev.filter((k) => k.id !== keyId));
      toast.success("API key deleted");
    } catch (error) {
      console.error("Error deleting API key:", error);
      toast.error("Failed to delete API key");
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  };

  const resetNewKeyDialog = () => {
    setNewKeyLocation("");
    setNewKeyDescription("");
    setGeneratedKey(null);
    setNewKeyDialogOpen(false);
  };

  const createUser = async () => {
    if (!newUserEmail || !newUserPassword) {
      toast.error("Email and password are required");
      return;
    }

    if (newUserPassword.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }

    setCreatingUser(true);
    try {
      // Use the edge function or admin API to create user
      const { data, error } = await supabase.functions.invoke("create-user", {
        body: {
          email: newUserEmail,
          password: newUserPassword,
          full_name: newUserFullName || null,
          location: newUserRole === "analyst" ? newUserLocation : null,
          role: newUserRole,
        },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      toast.success(`User ${newUserEmail} created successfully`);
      resetAddUserDialog();
      fetchUsers();
    } catch (error: any) {
      console.error("Error creating user:", error);
      toast.error(error.message || "Failed to create user");
    } finally {
      setCreatingUser(false);
    }
  };

  const resetAddUserDialog = () => {
    setNewUserEmail("");
    setNewUserPassword("");
    setNewUserFullName("");
    setNewUserLocation("");
    setNewUserRole("analyst");
    setAddUserDialogOpen(false);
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
  const activeKeysCount = apiKeys.filter((k) => k.is_active).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Admin Panel</h2>
          <p className="text-muted-foreground">
            Manage users, roles, agent API keys, and system settings
          </p>
        </div>
        <Button onClick={() => { fetchUsers(); fetchApiKeys(); }} variant="outline" className="gap-2">
          <RefreshCw className="w-4 h-4" />
          Refresh
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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

        <Card className="glass-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Active Agent Keys
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <Key className="w-8 h-8 text-warning" />
              <span className="text-3xl font-bold text-foreground">
                {activeKeysCount}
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
          <TabsTrigger value="api-keys" className="gap-2">
            <Key className="w-4 h-4" />
            Agent API Keys
          </TabsTrigger>
          <TabsTrigger value="settings" className="gap-2">
            <Settings className="w-4 h-4" />
            Alert Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="users">
          <Card className="glass-card">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>User Management</CardTitle>
                <CardDescription>
                  View and manage user roles and assigned locations. Assign admin privileges or analyst access.
                </CardDescription>
              </div>
              <Dialog open={addUserDialogOpen} onOpenChange={setAddUserDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="gap-2">
                    <UserPlus className="w-4 h-4" />
                    Add User
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add New User</DialogTitle>
                    <DialogDescription>
                      Create a new user account with role and location assignment.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>Email *</Label>
                      <Input
                        type="email"
                        placeholder="user@example.com"
                        value={newUserEmail}
                        onChange={(e) => setNewUserEmail(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Password *</Label>
                      <Input
                        type="password"
                        placeholder="Minimum 6 characters"
                        value={newUserPassword}
                        onChange={(e) => setNewUserPassword(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Full Name</Label>
                      <Input
                        placeholder="John Doe"
                        value={newUserFullName}
                        onChange={(e) => setNewUserFullName(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Role *</Label>
                      <Select value={newUserRole} onValueChange={(v: "admin" | "analyst") => setNewUserRole(v)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="analyst">Analyst (Branch User)</SelectItem>
                          <SelectItem value="admin">Admin (HQ Access)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {newUserRole === "analyst" && (
                      <div className="space-y-2">
                        <Label>Location *</Label>
                        <Select value={newUserLocation} onValueChange={setNewUserLocation}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select branch location" />
                          </SelectTrigger>
                          <SelectContent>
                            {LOCATIONS.map((loc) => (
                              <SelectItem key={loc} value={loc}>
                                {loc}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-muted-foreground">
                          Analyst will only see logs from this location
                        </p>
                      </div>
                    )}
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setAddUserDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={createUser} disabled={creatingUser}>
                      {creatingUser ? (
                        <RefreshCw className="w-4 h-4 animate-spin mr-2" />
                      ) : (
                        <UserPlus className="w-4 h-4 mr-2" />
                      )}
                      Create User
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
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
                        <TableHead>Location</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead>Joined</TableHead>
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
                            <Select
                              value={userItem.location || ""}
                              onValueChange={(value) =>
                                updateUserLocation(userItem.user_id, value)
                              }
                              disabled={userItem.role === "admin"}
                            >
                              <SelectTrigger className="w-40">
                                <SelectValue placeholder="Assign location" />
                              </SelectTrigger>
                              <SelectContent>
                                {LOCATIONS.map((loc) => (
                                  <SelectItem key={loc} value={loc}>
                                    {loc}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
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
                              <SelectTrigger className="w-28">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="analyst">Analyst</SelectItem>
                                <SelectItem value="admin">Admin</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell className="text-muted-foreground text-sm">
                            {new Date(userItem.created_at).toLocaleDateString()}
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

        <TabsContent value="api-keys">
          <Card className="glass-card">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Agent API Keys</CardTitle>
                <CardDescription>
                  Manage API keys for Windows endpoint agents. Each key is tied to a specific location.
                </CardDescription>
              </div>
              <Dialog open={newKeyDialogOpen} onOpenChange={setNewKeyDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="gap-2">
                    <Plus className="w-4 h-4" />
                    Create API Key
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create Agent API Key</DialogTitle>
                    <DialogDescription>
                      Create a new API key for a Windows endpoint agent. The key will only be shown once.
                    </DialogDescription>
                  </DialogHeader>
                  
                  {generatedKey ? (
                    <div className="space-y-4">
                      <div className="p-4 bg-warning/10 border border-warning/30 rounded-lg">
                        <p className="text-sm font-medium text-warning mb-2">
                          ⚠️ Save this key now - it won't be shown again!
                        </p>
                        <div className="flex items-center gap-2">
                          <code className="flex-1 p-2 bg-background rounded text-xs font-mono break-all">
                            {generatedKey}
                          </code>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => copyToClipboard(generatedKey)}
                          >
                            <Copy className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button onClick={resetNewKeyDialog}>Done</Button>
                      </DialogFooter>
                    </div>
                  ) : (
                    <>
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label>Location *</Label>
                          <Select value={newKeyLocation} onValueChange={setNewKeyLocation}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select location for this agent" />
                            </SelectTrigger>
                            <SelectContent>
                              {LOCATIONS.map((loc) => (
                                <SelectItem key={loc} value={loc}>
                                  {loc}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <p className="text-xs text-muted-foreground">
                            The agent will only be able to submit logs for this location
                          </p>
                        </div>
                        <div className="space-y-2">
                          <Label>Description (optional)</Label>
                          <Input
                            placeholder="e.g., Server Room Agent, Firewall Monitor"
                            value={newKeyDescription}
                            onChange={(e) => setNewKeyDescription(e.target.value)}
                          />
                        </div>
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setNewKeyDialogOpen(false)}>
                          Cancel
                        </Button>
                        <Button onClick={createApiKey} disabled={creatingKey}>
                          {creatingKey ? (
                            <RefreshCw className="w-4 h-4 animate-spin mr-2" />
                          ) : (
                            <Key className="w-4 h-4 mr-2" />
                          )}
                          Generate Key
                        </Button>
                      </DialogFooter>
                    </>
                  )}
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              {apiKeysLoading ? (
                <div className="flex items-center justify-center py-8">
                  <RefreshCw className="w-6 h-6 animate-spin text-primary" />
                </div>
              ) : apiKeys.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Key className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No API keys created yet</p>
                  <p className="text-sm">Create an API key to enable Windows agent log submission</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Location</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead>Last Used</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {apiKeys.map((key) => (
                        <TableRow key={key.id}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <MapPin className="w-4 h-4 text-primary" />
                              <span className="font-medium">{key.location}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {key.description || "—"}
                          </TableCell>
                          <TableCell>
                            <Badge variant={key.is_active ? "success" : "secondary"}>
                              {key.is_active ? "Active" : "Inactive"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {format(new Date(key.created_at), "MMM d, yyyy")}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {key.last_used_at
                              ? format(new Date(key.last_used_at), "MMM d, HH:mm")
                              : "Never"}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => toggleApiKeyStatus(key.id, key.is_active)}
                              >
                                {key.is_active ? "Disable" : "Enable"}
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => deleteApiKey(key.id)}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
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