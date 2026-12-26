import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, Edit2, X, Check, ArrowRight } from "lucide-react";
import { toast } from "@/components/ui/use-toast";

const MODULE_OPTIONS = [
  { value: "price_update", label: "M5 — Cost/RSP Price Update" },
  { value: "promotion", label: "M6 — Promotion Creation" },
  { value: "ecom_price_update", label: "M7 — ECom Price Update" },
  { value: "ecom_promotion", label: "M8 — ECom Promotion" },
  { value: "new_article", label: "M1 — New Article" },
  { value: "amend_article", label: "M2 — Amend Article" },
  { value: "block_article", label: "M3 — Block Article" },
  { value: "movement_posting", label: "M4 — Movement Posting" },
];

const EMPTY_FORM = {
  iflow_id: "", iflow_name: "", module_type: "", endpoint_path: "",
  endpoint_url: "", http_method: "POST", payload_format: "json", notes: "", active: true,
};

export default function CpiIflowPanel() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [editingId, setEditingId] = useState(null);

  const { data: configs = [] } = useQuery({
    queryKey: ["cpiConfigs"],
    queryFn: () => base44.entities.CpiConfig.list(),
    initialData: [],
  });

  const { data: mappings = [], isLoading } = useQuery({
    queryKey: ["cpiMappings"],
    queryFn: () => base44.entities.CpiIflowMapping.list("module_type"),
    initialData: [],
  });

  const activeConfig = configs.find(c => c.active);

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.CpiIflowMapping.create(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["cpiMappings"] }); setShowForm(false); setForm({ ...EMPTY_FORM }); toast({ title: "iFlow mapping added" }); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.CpiIflowMapping.update(id, data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["cpiMappings"] }); setEditingId(null); setShowForm(false); toast({ title: "Mapping updated" }); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.CpiIflowMapping.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["cpiMappings"] }),
  });

  const handleSave = () => {
    if (!form.module_type || !form.iflow_id || !form.endpoint_path) {
      toast({ title: "Module, iFlow ID, and Endpoint Path are required", variant: "destructive" }); return;
    }
    const data = { ...form, config_id: activeConfig?.id || "" };
    if (editingId) updateMutation.mutate({ id: editingId, data });
    else createMutation.mutate(data);
  };

  const startEdit = (m) => { setEditingId(m.id); setForm({ ...m }); setShowForm(true); };
  const cancelForm = () => { setShowForm(false); setEditingId(null); setForm({ ...EMPTY_FORM }); };

  const getModuleLabel = (v) => MODULE_OPTIONS.find(m => m.value === v)?.label || v;

  return (
    <div className="space-y-4">
      {!activeConfig && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800">
          ⚠ No active CPI configuration. Go to Connection Config tab and set one as active first.
        </div>
      )}

      <div className="flex justify-end">
        <Button size="sm" onClick={() => { setShowForm(true); setEditingId(null); setForm({ ...EMPTY_FORM }); }} className="gap-1.5">
          <Plus className="w-3.5 h-3.5" /> Add iFlow Mapping
        </Button>
      </div>

      {showForm && (
        <Card className="border-2 border-primary/20 shadow-sm">
          <CardHeader className="py-3 px-4 border-b bg-primary/5">
            <CardTitle className="text-sm font-semibold">{editingId ? "Edit" : "New"} iFlow Mapping</CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">GAKAAR Module <span className="text-destructive">*</span></Label>
                <Select value={form.module_type} onValueChange={v => setForm(f => ({ ...f, module_type: v }))}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="Select module..." /></SelectTrigger>
                  <SelectContent>{MODULE_OPTIONS.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">iFlow ID <span className="text-destructive">*</span></Label>
                <Input value={form.iflow_id} onChange={e => setForm(f => ({ ...f, iflow_id: e.target.value }))} placeholder="e.g. GAKAAR_PriceUpdate_V1" className="h-9 text-sm font-mono" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">iFlow Name</Label>
                <Input value={form.iflow_name} onChange={e => setForm(f => ({ ...f, iflow_name: e.target.value }))} placeholder="Price Update Handler" className="h-9 text-sm" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Endpoint Path <span className="text-destructive">*</span></Label>
                <Input value={form.endpoint_path} onChange={e => setForm(f => ({ ...f, endpoint_path: e.target.value }))} placeholder="/http/price-update" className="h-9 text-sm font-mono" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">HTTP Method</Label>
                <Select value={form.http_method} onValueChange={v => setForm(f => ({ ...f, http_method: v }))}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="POST">POST</SelectItem><SelectItem value="PUT">PUT</SelectItem></SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Payload Format</Label>
                <Select value={form.payload_format} onValueChange={v => setForm(f => ({ ...f, payload_format: v }))}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="json">JSON</SelectItem><SelectItem value="xml">XML</SelectItem></SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Override Endpoint URL (optional)</Label>
              <Input value={form.endpoint_url} onChange={e => setForm(f => ({ ...f, endpoint_url: e.target.value }))} placeholder="Full URL override — leave blank to use host + path" className="h-9 text-sm font-mono" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Notes</Label>
              <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Any notes about this iFlow..." className="text-sm resize-none h-16" />
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={handleSave} disabled={createMutation.isPending || updateMutation.isPending} className="gap-1.5">
                <Check className="w-3.5 h-3.5" /> {editingId ? "Update" : "Save"} Mapping
              </Button>
              <Button size="sm" variant="outline" onClick={cancelForm} className="gap-1.5">
                <X className="w-3.5 h-3.5" /> Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <p className="text-sm text-muted-foreground text-center py-8">Loading...</p>
      ) : mappings.length === 0 ? (
        <Card className="border shadow-sm">
          <CardContent className="p-8 text-center text-sm text-muted-foreground">No iFlow mappings yet. Add mappings to connect GAKAAR modules to SAP CPI iFlows.</CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {mappings.map(m => (
            <Card key={m.id} className={`border shadow-sm ${!m.active ? "opacity-60" : ""}`}>
              <CardContent className="p-3 flex items-center gap-3 flex-wrap">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <div className="px-2 py-1 bg-primary/10 rounded text-xs font-medium text-primary">{getModuleLabel(m.module_type)}</div>
                  <ArrowRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold font-mono truncate">{m.iflow_id}</p>
                    {m.iflow_name && <p className="text-xs text-muted-foreground">{m.iflow_name}</p>}
                  </div>
                  <div className="ml-2 space-y-0.5 hidden md:block">
                    <p className="text-xs font-mono text-muted-foreground">{m.endpoint_path}</p>
                    <div className="flex gap-1.5">
                      <span className="text-[10px] font-mono bg-muted px-1.5 py-0.5 rounded">{m.http_method}</span>
                      <span className="text-[10px] font-mono bg-muted px-1.5 py-0.5 rounded">{m.payload_format?.toUpperCase()}</span>
                      {!m.active && <span className="text-[10px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded">Inactive</span>}
                    </div>
                  </div>
                </div>
                <div className="flex gap-1 shrink-0">
                  <Button size="sm" variant="ghost" onClick={() => startEdit(m)} className="h-7 w-7 p-0"><Edit2 className="w-3 h-3" /></Button>
                  <Button size="sm" variant="ghost" onClick={() => updateMutation.mutate({ id: m.id, data: { active: !m.active } })} className="h-7 text-xs px-2">{m.active ? "Disable" : "Enable"}</Button>
                  <Button size="sm" variant="ghost" onClick={() => deleteMutation.mutate(m.id)} className="h-7 w-7 p-0 text-red-500 hover:bg-red-50"><Trash2 className="w-3 h-3" /></Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}