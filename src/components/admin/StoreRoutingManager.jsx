import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, Save } from "lucide-react";
import { toast } from "@/components/ui/use-toast";

const REGIONS = ["North", "South", "East", "West", "Central"];

const EMPTY = {
  plant_code: "", plant_name: "", region: "",
  l1_approver_name: "", l1_approver_email: "",
  l2_approver_name: "", l2_approver_email: "",
  hq_pool_new_article: "", hq_pool_movement: "", hq_pool_block: "",
};

export default function StoreRoutingManager() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);

  const { data: routes = [], isLoading } = useQuery({
    queryKey: ["storeRoutes"],
    queryFn: () => base44.entities.StoreApprovalRoute.list("plant_code"),
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.StoreApprovalRoute.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["storeRoutes"] });
      setForm(EMPTY);
      toast({ title: "Route added" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.StoreApprovalRoute.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["storeRoutes"] });
      setEditingId(null);
      toast({ title: "Route updated" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.StoreApprovalRoute.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["storeRoutes"] }),
  });

  const handleSubmit = () => {
    if (!form.plant_code) return;
    if (editingId) {
      updateMutation.mutate({ id: editingId, data: { ...form, active: true } });
    } else {
      createMutation.mutate({ ...form, active: true });
    }
  };

  const startEdit = (r) => {
    setForm({
      plant_code: r.plant_code || "", plant_name: r.plant_name || "", region: r.region || "",
      l1_approver_name: r.l1_approver_name || "", l1_approver_email: r.l1_approver_email || "",
      l2_approver_name: r.l2_approver_name || "", l2_approver_email: r.l2_approver_email || "",
      hq_pool_new_article: r.hq_pool_new_article || "",
      hq_pool_movement: r.hq_pool_movement || "",
      hq_pool_block: r.hq_pool_block || "",
    });
    setEditingId(r.id);
  };

  const Field = ({ label, fkey, placeholder, mono = false, maxLen }) => (
    <div>
      <p className="text-[10px] text-muted-foreground mb-0.5">{label}</p>
      <Input
        value={form[fkey]}
        onChange={(e) => setForm((f) => ({ ...f, [fkey]: maxLen ? e.target.value.toUpperCase().slice(0, maxLen) : e.target.value }))}
        placeholder={placeholder}
        className={`h-7 text-xs ${mono ? "font-mono" : ""}`}
        maxLength={maxLen}
      />
    </div>
  );

  return (
    <Card className="border shadow-sm">
      <CardHeader className="py-3 px-4 border-b bg-muted/30">
        <CardTitle className="text-sm font-semibold">Store → HQ Approval Routing Matrix ({routes.length} stores)</CardTitle>
      </CardHeader>
      <CardContent className="p-4">
        <p className="text-xs text-muted-foreground mb-3">
          Map each SAP Plant Code to its L1 Area Manager, L2 Regional Supervisor, and HQ functional pools for L3/L4 routing.
        </p>

        {/* Form */}
        <div className="border rounded p-3 bg-muted/10 mb-4">
          <p className="text-xs font-semibold mb-2">{editingId ? "Edit Route" : "Add New Store Route"}</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-2">
            <Field label="Plant Code *" fkey="plant_code" placeholder="ST01" mono maxLen={4} />
            <Field label="Plant / Store Name" fkey="plant_name" placeholder="Limpopo Store" />
            <div>
              <p className="text-[10px] text-muted-foreground mb-0.5">Region</p>
              <Select value={form.region} onValueChange={(v) => setForm((f) => ({ ...f, region: v }))}>
                <SelectTrigger className="h-7 text-xs"><SelectValue placeholder="Region" /></SelectTrigger>
                <SelectContent>
                  {REGIONS.map((r) => <SelectItem key={r} value={r} className="text-xs">{r}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-2">
            <Field label="L1 Area Manager Name" fkey="l1_approver_name" placeholder="John Smith" />
            <Field label="L1 Area Manager Email" fkey="l1_approver_email" placeholder="area.manager@example.test" />
            <Field label="L2 Regional Supervisor" fkey="l2_approver_name" placeholder="Jane Doe" />
            <Field label="L2 Supervisor Email" fkey="l2_approver_email" placeholder="regional@example.test" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 mb-3">
            <Field label="HQ Pool — New Article (L3/L4)" fkey="hq_pool_new_article" placeholder="hq.commercial@example.test" />
            <Field label="HQ Pool — Movement Posting" fkey="hq_pool_movement" placeholder="hq.finance@example.test" />
            <Field label="HQ Pool — Article Block" fkey="hq_pool_block" placeholder="hq.masterdata@example.test" />
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={handleSubmit} disabled={!form.plant_code} className="gap-1">
              {editingId ? <><Save className="w-3 h-3" /> Update</> : <><Plus className="w-3 h-3" /> Add Route</>}
            </Button>
            {editingId && (
              <Button size="sm" variant="outline" onClick={() => { setEditingId(null); setForm(EMPTY); }}>Cancel</Button>
            )}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b bg-muted/20">
                <th className="text-left px-2 py-1.5 font-semibold">Plant</th>
                <th className="text-left px-2 py-1.5 font-semibold">Store Name</th>
                <th className="text-left px-2 py-1.5 font-semibold">Region</th>
                <th className="text-left px-2 py-1.5 font-semibold">L1 Area Manager</th>
                <th className="text-left px-2 py-1.5 font-semibold">L2 Supervisor</th>
                <th className="text-left px-2 py-1.5 font-semibold">HQ — New Article</th>
                <th className="text-left px-2 py-1.5 font-semibold">HQ — Movement</th>
                <th className="text-left px-2 py-1.5 font-semibold">HQ — Block</th>
                <th className="px-2 py-1.5"></th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={9} className="text-center py-8 text-muted-foreground">Loading...</td></tr>
              ) : routes.length === 0 ? (
                <tr><td colSpan={9} className="text-center py-8 text-muted-foreground">No routes configured. Add a store route above.</td></tr>
              ) : routes.map((r) => (
                <tr key={r.id} className="border-b hover:bg-muted/10 cursor-pointer" onClick={() => startEdit(r)}>
                  <td className="px-2 py-1.5 font-mono font-bold text-primary">{r.plant_code}</td>
                  <td className="px-2 py-1.5">{r.plant_name || "—"}</td>
                  <td className="px-2 py-1.5">{r.region || "—"}</td>
                  <td className="px-2 py-1.5">
                    <div>{r.l1_approver_name || "—"}</div>
                    <div className="text-muted-foreground">{r.l1_approver_email || ""}</div>
                  </td>
                  <td className="px-2 py-1.5">
                    <div>{r.l2_approver_name || "—"}</div>
                    <div className="text-muted-foreground">{r.l2_approver_email || ""}</div>
                  </td>
                  <td className="px-2 py-1.5 text-muted-foreground">{r.hq_pool_new_article || "—"}</td>
                  <td className="px-2 py-1.5 text-muted-foreground">{r.hq_pool_movement || "—"}</td>
                  <td className="px-2 py-1.5 text-muted-foreground">{r.hq_pool_block || "—"}</td>
                  <td className="px-2 py-1.5" onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => deleteMutation.mutate(r.id)} className="p-0.5 hover:bg-red-50 rounded">
                      <Trash2 className="w-3 h-3 text-red-400" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}