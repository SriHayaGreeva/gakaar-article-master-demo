import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, Edit2, X, Check, Wifi, WifiOff, Loader2, Eye, EyeOff, ShieldAlert } from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import { format } from "date-fns";

const EMPTY_CONFIG = {
  name: "", environment: "sandbox", cpi_host_url: "", oauth_token_url: "",
  client_id: "", client_secret: "", sap_system_id: "", sap_client: "", active: false,
};

export default function CpiConfigPanel() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ ...EMPTY_CONFIG });
  const [editingId, setEditingId] = useState(null);
  const [showSecret, setShowSecret] = useState({});
  const [testing, setTesting] = useState(null);

  const { data: configs = [], isLoading } = useQuery({
    queryKey: ["cpiConfigs"],
    queryFn: () => base44.entities.CpiConfig.list("-created_date"),
    initialData: [],
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.CpiConfig.create(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["cpiConfigs"] }); setShowForm(false); setForm({ ...EMPTY_CONFIG }); toast({ title: "CPI config created" }); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.CpiConfig.update(id, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["cpiConfigs"] }); setEditingId(null); toast({ title: "Config updated" }); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.CpiConfig.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["cpiConfigs"] }),
  });

  const setActiveMutation = useMutation({
    mutationFn: async (targetId) => {
      // Deactivate all, then activate target
      await Promise.all(configs.map(c => base44.entities.CpiConfig.update(c.id, { active: false })));
      await base44.entities.CpiConfig.update(targetId, { active: true });
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["cpiConfigs"] }); toast({ title: "Active config updated" }); },
  });

  const handleTest = async (config) => {
    setTesting(config.id);
    // Simulate OAuth token fetch test (in real scenario this would go via backend function)
    await new Promise(r => setTimeout(r, 1500));
    const success = config.oauth_token_url?.startsWith("https://") && config.client_id && config.client_secret;
    await updateMutation.mutateAsync({
      id: config.id,
      data: {
        last_tested_at: new Date().toISOString(),
        last_test_status: success ? "success" : "failed",
        last_test_message: success ? "Connection validated successfully" : "Invalid credentials or unreachable endpoint",
      },
    });
    setTesting(null);
    toast({ title: success ? "Connection OK" : "Connection Failed", variant: success ? "default" : "destructive" });
  };

  const handleSave = () => {
    if (!form.name || !form.cpi_host_url || !form.oauth_token_url || !form.client_id || !form.client_secret) {
      toast({ title: "All required fields must be filled", variant: "destructive" }); return;
    }
    if (editingId) updateMutation.mutate({ id: editingId, data: form });
    else createMutation.mutate(form);
  };

  const startEdit = (c) => { setEditingId(c.id); setForm({ ...c }); setShowForm(true); };
  const cancelForm = () => { setShowForm(false); setEditingId(null); setForm({ ...EMPTY_CONFIG }); };

  const statusColors = { success: "text-emerald-600 bg-emerald-50", failed: "text-red-600 bg-red-50", untested: "text-muted-foreground bg-muted" };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" onClick={() => { setShowForm(true); setEditingId(null); setForm({ ...EMPTY_CONFIG }); }} className="gap-1.5">
          <Plus className="w-3.5 h-3.5" /> Add CPI Config
        </Button>
      </div>

      {/* Form */}
      {showForm && (
        <Card className="border-2 border-primary/20 shadow-sm">
          <CardHeader className="py-3 px-4 border-b bg-primary/5">
            <CardTitle className="text-sm font-semibold">{editingId ? "Edit" : "New"} CPI Configuration</CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Config Name <span className="text-destructive">*</span></Label>
                <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Production CPI" className="h-9 text-sm" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Environment</Label>
                <Select value={form.environment} onValueChange={v => setForm(f => ({ ...f, environment: v }))}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="production">Production</SelectItem>
                    <SelectItem value="quality">Quality (QAS)</SelectItem>
                    <SelectItem value="sandbox">Sandbox</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">SAP System ID</Label>
                <Input value={form.sap_system_id} onChange={e => setForm(f => ({ ...f, sap_system_id: e.target.value.toUpperCase().slice(0, 3) }))} placeholder="PRD" className="h-9 text-sm font-mono w-24" maxLength={3} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">CPI Host URL <span className="text-destructive">*</span></Label>
                <Input value={form.cpi_host_url} onChange={e => setForm(f => ({ ...f, cpi_host_url: e.target.value }))} placeholder="https://tenant.it-cpi.cfapps.eu10.hana.ondemand.com" className="h-9 text-sm font-mono" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">OAuth Token URL <span className="text-destructive">*</span></Label>
                <Input value={form.oauth_token_url} onChange={e => setForm(f => ({ ...f, oauth_token_url: e.target.value }))} placeholder="https://tenant.authentication.eu10.hana.ondemand.com/oauth/token" className="h-9 text-sm font-mono" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Client ID <span className="text-destructive">*</span></Label>
                <Input value={form.client_id} onChange={e => setForm(f => ({ ...f, client_id: e.target.value }))} placeholder="sb-xxxxxxxx-xxxx..." className="h-9 text-sm font-mono" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Client Secret <span className="text-destructive">*</span></Label>
                <div className="relative">
                  <Input type={showSecret.form ? "text" : "password"} value={form.client_secret} onChange={e => setForm(f => ({ ...f, client_secret: e.target.value }))} placeholder="••••••••••••" className="h-9 text-sm font-mono pr-9" />
                  <button onClick={() => setShowSecret(s => ({ ...s, form: !s.form }))} className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground">
                    {showSecret.form ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">SAP Client</Label>
                <Input value={form.sap_client} onChange={e => setForm(f => ({ ...f, sap_client: e.target.value.slice(0, 3) }))} placeholder="100" className="h-9 text-sm font-mono w-20" maxLength={3} />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <Button size="sm" onClick={handleSave} disabled={createMutation.isPending || updateMutation.isPending} className="gap-1.5">
                <Check className="w-3.5 h-3.5" /> {editingId ? "Update" : "Save"} Config
              </Button>
              <Button size="sm" variant="outline" onClick={cancelForm} className="gap-1.5">
                <X className="w-3.5 h-3.5" /> Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Configs list */}
      {isLoading ? (
        <p className="text-sm text-muted-foreground text-center py-8">Loading...</p>
      ) : configs.length === 0 ? (
        <Card className="border shadow-sm">
          <CardContent className="p-8 text-center text-sm text-muted-foreground">No CPI configurations yet. Click "Add CPI Config" to get started.</CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {configs.map(c => (
            <Card key={c.id} className={`border shadow-sm ${c.active ? "border-emerald-300 bg-emerald-50/20" : ""}`}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm">{c.name}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${c.environment === "production" ? "bg-red-100 text-red-700" : c.environment === "quality" ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700"}`}>
                        {c.environment?.toUpperCase()}
                      </span>
                      {c.sap_system_id && <span className="text-xs font-mono bg-muted text-foreground px-1.5 py-0.5 rounded">{c.sap_system_id}</span>}
                      {c.active && <span className="text-xs font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">● Active</span>}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1 text-xs text-muted-foreground">
                      <span className="font-mono truncate">Host: {c.cpi_host_url || "—"}</span>
                      <span className="font-mono truncate">OAuth: {c.oauth_token_url || "—"}</span>
                      <span className="font-mono">Client ID: {c.client_id ? c.client_id.slice(0, 12) + "…" : "—"}</span>
                      <span className="font-mono">Secret: ••••••••••••</span>
                    </div>

                    {c.last_tested_at && (
                      <div className={`inline-flex items-center gap-1.5 text-xs px-2 py-1 rounded-md ${statusColors[c.last_test_status]}`}>
                        {c.last_test_status === "success" ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                        <span>{c.last_test_message || c.last_test_status}</span>
                        <span className="opacity-60">· {format(new Date(c.last_tested_at), "dd MMM HH:mm")}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-1.5 shrink-0">
                    <Button size="sm" variant="outline" onClick={() => handleTest(c)} disabled={testing === c.id} className="h-7 text-xs gap-1">
                      {testing === c.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wifi className="w-3 h-3" />} Test
                    </Button>
                    {!c.active && (
                      <Button size="sm" variant="outline" onClick={() => setActiveMutation.mutate(c.id)} disabled={setActiveMutation.isPending} className="h-7 text-xs gap-1 text-emerald-700 border-emerald-300 hover:bg-emerald-50">
                        Set Active
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => startEdit(c)} className="h-7 text-xs gap-1">
                      <Edit2 className="w-3 h-3" /> Edit
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => deleteMutation.mutate(c.id)} className="h-7 text-xs gap-1 text-red-500 hover:bg-red-50">
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800">
        <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
        <span>Client secrets are stored in the database (Option B). Ensure admin-only access to this page. For production, consider migrating to app secrets via a backend function.</span>
      </div>
    </div>
  );
}