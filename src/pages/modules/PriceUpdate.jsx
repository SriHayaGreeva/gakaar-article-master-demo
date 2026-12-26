import React, { useState, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Save, Send, Plus, Trash2, Loader2, Store, Globe, Users } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import { generateRequestId } from "@/lib/constants";
import { toast } from "@/components/ui/use-toast";

const EMPTY_ROW = {
  article_number: "", description: "", uom: "",
  current_cost: "", proposed_cost: "",
  current_rsp: "", proposed_rsp: "",
  reason: "",
};

function CellInput({ value, onChange, placeholder, type = "text", readOnly }) {
  return (
    <input
      type={type}
      value={value || ""}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      readOnly={readOnly}
      className={`w-full h-8 px-2 text-xs border-0 bg-transparent focus:bg-white focus:ring-1 focus:ring-primary/40 focus:outline-none rounded ${readOnly ? "text-muted-foreground cursor-default" : ""}`}
    />
  );
}

// Store Scope Selector — shown only for HO users
function StoreScopeSelector({ scopeMode, setScopeMode, selectedPlants, setSelectedPlants, selectedGroupId, setSelectedGroupId, plants, storeGroups }) {
  const uniquePlants = [...new Map(plants.map(p => [p.plant_code, p])).values()];

  const togglePlant = (code) => {
    setSelectedPlants(prev =>
      prev.includes(code) ? prev.filter(c => c !== code) : [...prev, code]
    );
  };

  const selectGroup = (groupId) => {
    setSelectedGroupId(groupId);
    const grp = storeGroups.find(g => g.id === groupId);
    if (grp) setSelectedPlants(grp.plant_codes || []);
  };

  return (
    <div className="space-y-3">
      {/* Scope mode pills */}
      <div className="flex gap-2 flex-wrap">
        {[
          { key: "all", label: "All Stores", icon: Globe },
          { key: "group", label: "Store Group", icon: Users },
          { key: "specific", label: "Specific Stores", icon: Store },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => { setScopeMode(key); setSelectedPlants([]); setSelectedGroupId(""); }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${scopeMode === key ? "bg-primary text-primary-foreground border-primary" : "bg-white text-muted-foreground border-border hover:border-primary/50"}`}
          >
            <Icon className="w-3 h-3" /> {label}
          </button>
        ))}
      </div>

      {/* Group picker */}
      {scopeMode === "group" && (
        <div>
          <p className="text-xs text-muted-foreground mb-1.5">Select a Store Group</p>
          {storeGroups.length === 0 ? (
            <p className="text-xs text-muted-foreground italic">No store groups configured. Ask an admin to create groups in Settings → Store Groups.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {storeGroups.map(g => (
                <button
                  key={g.id}
                  onClick={() => selectGroup(g.id)}
                  className={`flex flex-col items-start px-3 py-2 rounded-lg border text-xs transition-colors ${selectedGroupId === g.id ? "bg-primary/10 border-primary text-primary" : "bg-white border-border hover:border-primary/40 text-muted-foreground"}`}
                >
                  <span className="font-semibold text-foreground">{g.name}</span>
                  {g.code && <span className="font-mono text-[10px]">{g.code}</span>}
                  <span className="text-[10px] text-muted-foreground mt-0.5">{(g.plant_codes || []).join(", ") || "No plants"}</span>
                </button>
              ))}
            </div>
          )}
          {selectedPlants.length > 0 && (
            <p className="text-xs text-emerald-700 mt-2">
              ✓ {selectedPlants.length} stores selected: <span className="font-mono">{selectedPlants.join(", ")}</span>
            </p>
          )}
        </div>
      )}

      {/* Specific plant picker */}
      {scopeMode === "specific" && (
        <div>
          <p className="text-xs text-muted-foreground mb-1.5">Select individual stores</p>
          {uniquePlants.length === 0 ? (
            <p className="text-xs text-muted-foreground italic">No plants configured. Add plants in Settings → Plants.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {uniquePlants.map(p => {
                const sel = selectedPlants.includes(p.plant_code);
                return (
                  <button
                    key={p.plant_code}
                    onClick={() => togglePlant(p.plant_code)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-mono border transition-colors ${sel ? "bg-primary text-primary-foreground border-primary" : "bg-white text-muted-foreground border-border hover:border-primary/50"}`}
                  >
                    <span className="font-semibold">{p.plant_code}</span>
                    {p.plant_name && <span className="ml-1 font-sans font-normal opacity-70">— {p.plant_name}</span>}
                  </button>
                );
              })}
            </div>
          )}
          {selectedPlants.length > 0 && (
            <p className="text-xs text-emerald-700 mt-2">
              ✓ {selectedPlants.length} store{selectedPlants.length !== 1 ? "s" : ""} selected
            </p>
          )}
        </div>
      )}

      {scopeMode === "all" && (
        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-3 py-1.5">
          ⚠ This price update will apply to <strong>ALL stores</strong> in the system.
        </p>
      )}
    </div>
  );
}

export default function PriceUpdate() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [requestTitle, setRequestTitle] = useState("");
  const [justification, setJustification] = useState("");
  const [saving, setSaving] = useState(false);
  const [rows, setRows] = useState(Array.from({ length: 5 }, () => ({ ...EMPTY_ROW })));

  // HO store scope state
  const [scopeMode, setScopeMode] = useState("all"); // 'all' | 'group' | 'specific'
  const [selectedPlants, setSelectedPlants] = useState([]);
  const [selectedGroupId, setSelectedGroupId] = useState("");

  const { data: user } = useQuery({ queryKey: ["currentUser"], queryFn: () => base44.auth.me() });

  const { data: materialRefs = [] } = useQuery({
    queryKey: ["materialRefs"],
    queryFn: () => base44.entities.MaterialReference.list(),
    initialData: [],
  });

  const { data: plants = [] } = useQuery({
    queryKey: ["allPlants"],
    queryFn: () => base44.entities.PlantLocation.list("plant_code"),
    initialData: [],
  });

  const { data: storeGroups = [] } = useQuery({
    queryKey: ["storeGroups"],
    queryFn: () => base44.entities.StoreGroup.filter({ active: true }, "name"),
    initialData: [],
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.PriceUpdateRequest.create(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["priceRequests"] }),
  });

  const userRole = user?.role || "requestor";
  const isHO = ["admin", "l3_approver", "l4_approver", "l2_approver"].includes(userRole);
  const isStoreUser = !isHO; // store users are locked to their plant

  // The plant_codes that will be saved on the request
  const resolvedPlantCodes = useMemo(() => {
    if (isStoreUser) return user?.plant_code ? [user.plant_code] : [];
    if (scopeMode === "all") return ["*ALL*"];
    return selectedPlants;
  }, [isStoreUser, scopeMode, selectedPlants, user]);

  const updateRow = (idx, field, value) => {
    setRows(prev => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: value };
      if (field === "article_number" && value.length >= 3) {
        const ref = materialRefs.find(r => r.article_number === value);
        if (ref) {
          next[idx].description = ref.description || "";
          next[idx].uom = ref.uom || "";
        }
      }
      return next;
    });
  };

  const addRow = () => setRows(prev => [...prev, { ...EMPTY_ROW }]);
  const removeRow = (idx) => setRows(prev => prev.filter((_, i) => i !== idx));

  const handleSave = async (submit = false) => {
    if (!requestTitle.trim()) {
      toast({ title: "Title is required", variant: "destructive" }); return;
    }
    if (isHO && scopeMode !== "all" && selectedPlants.length === 0) {
      toast({ title: "Please select at least one store", variant: "destructive" }); return;
    }
    const filledItems = rows.filter(r => r.article_number);
    if (filledItems.length === 0) {
      toast({ title: "At least one article is required", variant: "destructive" }); return;
    }

    setSaving(true);
    const scopeLabel = isStoreUser
      ? user?.plant_code || "Store"
      : scopeMode === "all" ? "All Stores"
      : scopeMode === "group" ? storeGroups.find(g => g.id === selectedGroupId)?.name || "Group"
      : `${selectedPlants.length} Store(s)`;

    const data = {
      request_id: generateRequestId("PRC"),
      request_type: "price_update",
      title: requestTitle,
      justification,
      status: submit ? "submitted" : "draft",
      version: 1,
      plant_code: isStoreUser ? (user?.plant_code || "") : (scopeMode === "all" ? "*ALL*" : selectedPlants[0] || ""),
      plant_codes: resolvedPlantCodes,
      scope_mode: isStoreUser ? "store" : scopeMode,
      scope_label: scopeLabel,
      store_group_id: selectedGroupId || undefined,
      line_items: filledItems,
      submitted_at: submit ? new Date().toISOString() : undefined,
      requestor_name: user?.full_name || user?.email,
      requestor_email: user?.email || "",
    };
    const created = await createMutation.mutateAsync(data);
    // Log submission step
    if (submit) {
      await base44.entities.PriceApprovalStep.create({
        request_id: created.id, request_type: "price", level: 0, action: "approved",
        actor_name: user?.full_name || user?.email, actor_email: user?.email, actor_role: userRole,
        notes: `Request submitted — Scope: ${scopeLabel}`, timestamp: new Date().toISOString(),
      });
    }
    setSaving(false);
    toast({ title: submit ? "Submitted for Approval" : "Draft Saved", description: `${data.request_id} — Scope: ${scopeLabel}` });
    navigate(`/price-update/${created.id}`);
  };

  return (
    <div>
      <PageHeader
        title="M5 — Cost / RSP Price Update"
        subtitle={isStoreUser
          ? `Store: ${user?.plant_code || "—"} — Raise a price change request for your store`
          : "Head Office — Raise price updates for all stores, a store group, or specific stores"
        }
      />

      {/* Request Details */}
      <Card className="border shadow-sm mb-4">
        <CardHeader className="py-3 px-4 border-b bg-muted/30">
          <CardTitle className="text-sm font-semibold">Request Details</CardTitle>
        </CardHeader>
        <CardContent className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Request Title <span className="text-destructive">*</span></Label>
            <Input value={requestTitle} onChange={e => setRequestTitle(e.target.value)} placeholder="e.g. RSP update for dairy range — June 2026" className="h-9 text-sm" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Business Justification</Label>
            <Textarea value={justification} onChange={e => setJustification(e.target.value)} placeholder="Reason for price change..." className="text-sm h-9 resize-none" />
          </div>
        </CardContent>
      </Card>

      {/* Store Scope — HO users only */}
      {isHO && (
        <Card className="border shadow-sm mb-4">
          <CardHeader className="py-3 px-4 border-b bg-muted/30">
            <CardTitle className="text-sm font-semibold">Store Scope <span className="text-destructive">*</span></CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <StoreScopeSelector
              scopeMode={scopeMode} setScopeMode={setScopeMode}
              selectedPlants={selectedPlants} setSelectedPlants={setSelectedPlants}
              selectedGroupId={selectedGroupId} setSelectedGroupId={setSelectedGroupId}
              plants={plants} storeGroups={storeGroups}
            />
          </CardContent>
        </Card>
      )}

      {/* Store user — show locked plant badge */}
      {isStoreUser && (
        <div className="mb-4 flex items-center gap-2 px-3 py-2 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-800">
          <Store className="w-3.5 h-3.5 shrink-0" />
          <span>This request will be raised for your store: <strong className="font-mono">{user?.plant_code || "—"}</strong></span>
        </div>
      )}

      {/* Price Update Grid */}
      <Card className="border shadow-sm mb-4">
        <CardHeader className="py-3 px-4 border-b bg-muted/30">
          <CardTitle className="text-sm font-semibold">Price Update Lines</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-xs border-collapse min-w-[900px]">
              <thead>
                <tr className="bg-muted/40 border-b">
                  <th className="text-left px-3 py-2 font-semibold text-muted-foreground w-8">#</th>
                  <th className="text-left px-2 py-2 font-semibold text-muted-foreground min-w-[110px]">Article No.</th>
                  <th className="text-left px-2 py-2 font-semibold text-muted-foreground min-w-[140px]">Description</th>
                  <th className="text-left px-2 py-2 font-semibold text-muted-foreground w-16">UOM</th>
                  <th className="text-left px-2 py-2 font-semibold text-muted-foreground min-w-[90px]">Current Cost</th>
                  <th className="text-left px-2 py-2 font-semibold text-muted-foreground min-w-[90px] bg-blue-50">Proposed Cost</th>
                  <th className="text-left px-2 py-2 font-semibold text-muted-foreground min-w-[90px]">Current RSP</th>
                  <th className="text-left px-2 py-2 font-semibold text-muted-foreground min-w-[90px] bg-blue-50">Proposed RSP</th>
                  <th className="text-left px-2 py-2 font-semibold text-muted-foreground min-w-[120px]">Reason</th>
                  <th className="w-8"></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => (
                  <tr key={idx} className="border-b hover:bg-muted/10">
                    <td className="px-3 py-1 text-muted-foreground text-center">{idx + 1}</td>
                    <td className="px-1 py-1 border-r"><CellInput value={row.article_number} onChange={v => updateRow(idx, "article_number", v)} placeholder="MATNR..." /></td>
                    <td className="px-1 py-1 border-r"><CellInput value={row.description} onChange={v => updateRow(idx, "description", v)} placeholder="Description" /></td>
                    <td className="px-1 py-1 border-r"><CellInput value={row.uom} onChange={v => updateRow(idx, "uom", v)} placeholder="PC" /></td>
                    <td className="px-1 py-1 border-r"><CellInput type="number" value={row.current_cost} onChange={v => updateRow(idx, "current_cost", v)} placeholder="0.00" /></td>
                    <td className="px-1 py-1 border-r bg-blue-50/40"><CellInput type="number" value={row.proposed_cost} onChange={v => updateRow(idx, "proposed_cost", v)} placeholder="0.00" /></td>
                    <td className="px-1 py-1 border-r"><CellInput type="number" value={row.current_rsp} onChange={v => updateRow(idx, "current_rsp", v)} placeholder="0.00" /></td>
                    <td className="px-1 py-1 border-r bg-blue-50/40"><CellInput type="number" value={row.proposed_rsp} onChange={v => updateRow(idx, "proposed_rsp", v)} placeholder="0.00" /></td>
                    <td className="px-1 py-1 border-r"><CellInput value={row.reason} onChange={v => updateRow(idx, "reason", v)} placeholder="Reason..." /></td>
                    <td className="px-1 py-1 text-center">
                      <button onClick={() => removeRow(idx)} className="text-muted-foreground hover:text-destructive p-1"><Trash2 className="w-3 h-3" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="p-3 border-t">
            <Button size="sm" variant="outline" onClick={addRow} className="gap-1 text-xs h-7">
              <Plus className="w-3 h-3" /> Add Row
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center gap-3 justify-end">
        <Button variant="outline" size="sm" onClick={() => handleSave(false)} disabled={saving} className="gap-1.5">
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          Save as Draft
        </Button>
        <Button size="sm" onClick={() => handleSave(true)} disabled={saving} className="gap-1.5">
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
          Submit for Approval
        </Button>
      </div>
    </div>
  );
}