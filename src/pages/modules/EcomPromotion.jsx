import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Save, Send, Plus, Trash2, Loader2, RotateCcw } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import PageHeader from "@/components/shared/PageHeader";
import StatusBadge from "@/components/shared/StatusBadge";
import { generateRequestId } from "@/lib/constants";
import { useNavigate } from "react-router-dom";
import { toast } from "@/components/ui/use-toast";
import { format } from "date-fns";

const ECOM_PLATFORMS = ["Website", "Mobile App", "Marketplace", "All Platforms"];
const PROMO_TYPES = ["percentage", "fixed", "bogo", "bundle"];

const EMPTY_ROW = {
  article_number: "", description: "", uom: "",
  normal_price: "", promo_price: "", discount_pct: "", promo_type: "percentage", platform: "Website",
};

function CellInput({ value, onChange, placeholder, type = "text", readOnly }) {
  return (
    <input type={type} value={value || ""} onChange={e => onChange(e.target.value)}
      placeholder={placeholder} readOnly={readOnly}
      className={`w-full h-8 px-2 text-xs border-0 bg-transparent focus:bg-white focus:ring-1 focus:ring-primary/40 focus:outline-none rounded ${readOnly ? "text-muted-foreground cursor-default" : ""}`}
    />
  );
}

export default function EcomPromotion() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("new");
  const [requestTitle, setRequestTitle] = useState("");
  const [justification, setJustification] = useState("");
  const [platform, setPlatform] = useState("Website");
  const [promoType, setPromoType] = useState("percentage");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [rows, setRows] = useState(Array.from({ length: 5 }, () => ({ ...EMPTY_ROW })));
  const [reversalTarget, setReversalTarget] = useState(null);
  const [reversalReason, setReversalReason] = useState("");

  const { data: user } = useQuery({ queryKey: ["currentUser"], queryFn: () => base44.auth.me() });

  const { data: materialRefs = [] } = useQuery({
    queryKey: ["materialRefs"],
    queryFn: () => base44.entities.MaterialReference.list(),
    initialData: [],
  });

  const { data: myRequests = [], isLoading: loadingHistory } = useQuery({
    queryKey: ["ecomPromoRequests"],
    queryFn: () => base44.entities.EcomPromotionRequest.list("-created_date", 50),
    initialData: [],
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.EcomPromotionRequest.create(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["ecomPromoRequests"] }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.EcomPromotionRequest.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["ecomPromoRequests"] }),
  });

  const updateRow = (idx, field, value) => {
    setRows(prev => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: value };
      // Auto-calc discount % when prices are set
      if (field === "promo_price" || field === "normal_price") {
        const np = parseFloat(field === "normal_price" ? value : next[idx].normal_price);
        const pp = parseFloat(field === "promo_price" ? value : next[idx].promo_price);
        if (np > 0 && pp >= 0) next[idx].discount_pct = (((np - pp) / np) * 100).toFixed(1);
      }
      if (field === "article_number" && value.length >= 3) {
        const ref = materialRefs.find(r => r.article_number === value);
        if (ref) { next[idx].description = ref.description || ""; next[idx].uom = ref.uom || ""; }
      }
      return next;
    });
  };

  const addRow = () => setRows(prev => [...prev, { ...EMPTY_ROW }]);
  const removeRow = (idx) => setRows(prev => prev.filter((_, i) => i !== idx));

  const handleSave = async (submit = false) => {
    if (!requestTitle.trim()) { toast({ title: "Title is required", variant: "destructive" }); return; }
    const filledItems = rows.filter(r => r.article_number);
    if (filledItems.length === 0) { toast({ title: "At least one article is required", variant: "destructive" }); return; }
    setSaving(true);
    const data = {
      request_id: generateRequestId("EPR"),
      request_type: "promotion",
      title: requestTitle,
      justification,
      platform,
      promo_type: promoType,
      promo_start_date: startDate || undefined,
      promo_end_date: endDate || undefined,
      status: submit ? "submitted" : "draft",
      version: 1,
      line_items: filledItems,
      submitted_at: submit ? new Date().toISOString() : undefined,
      requestor_name: user?.full_name || user?.email,
      requestor_email: user?.email || "",
    };
    const created = await createMutation.mutateAsync(data);
    if (submit) {
      await base44.entities.PriceApprovalStep.create({
        request_id: created.id, request_type: "ecom_promotion", level: 0, action: "approved",
        actor_name: user?.full_name || user?.email, actor_email: user?.email, actor_role: user?.role || "requestor",
        notes: `ECom promotion submitted — Platform: ${platform}, Type: ${promoType}`, timestamp: new Date().toISOString(),
      });
    }
    setSaving(false);
    toast({ title: submit ? "Submitted for Approval" : "Draft Saved", description: data.request_id });
    setRequestTitle(""); setJustification(""); setStartDate(""); setEndDate("");
    setRows(Array.from({ length: 5 }, () => ({ ...EMPTY_ROW }))); setTab("history");
  };

  const handleReversal = async () => {
    if (!reversalTarget || !reversalReason.trim()) { toast({ title: "Select a request and provide a reason", variant: "destructive" }); return; }
    setSaving(true);
    await createMutation.mutateAsync({
      request_id: generateRequestId("EPR"),
      request_type: "reversal",
      original_request_id: reversalTarget.request_id,
      title: `REVERSAL — ${reversalTarget.title}`,
      justification: reversalReason,
      platform: reversalTarget.platform,
      status: "submitted",
      line_items: reversalTarget.line_items || [],
      submitted_at: new Date().toISOString(),
      requestor_name: user?.full_name || user?.email,
      requestor_email: user?.email || "",
    });
    setSaving(false);
    toast({ title: "Reversal request submitted", description: `For: ${reversalTarget.request_id}` });
    setReversalTarget(null); setReversalReason(""); setTab("history");
  };

  const cancelRequest = async (req) => {
    await updateMutation.mutateAsync({ id: req.id, data: { status: "cancelled" } });
    toast({ title: "Request cancelled", description: req.request_id });
  };

  const approvedRequests = myRequests.filter(r => r.status === "approved" && r.request_type !== "reversal");

  return (
    <div>
      <PageHeader title="M8 — ECom Promotion Update" subtitle="Manage eCommerce promotional pricing and reversals" />

      <div className="flex gap-2 mb-4">
        {[["new", "New Promotion"], ["reversal", "Cancel / Reverse"], ["history", "My Requests"]].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${tab === key ? "bg-primary text-primary-foreground border-primary" : "bg-white text-muted-foreground border-border hover:border-primary/40"}`}>
            {label}
          </button>
        ))}
      </div>

      {/* NEW PROMOTION */}
      {tab === "new" && (
        <>
          <Card className="border shadow-sm mb-4">
            <CardHeader className="py-3 px-4 border-b bg-muted/30">
              <CardTitle className="text-sm font-semibold">Promotion Details</CardTitle>
            </CardHeader>
            <CardContent className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-1.5 col-span-2">
                <Label className="text-xs font-medium">Promotion Title <span className="text-destructive">*</span></Label>
                <Input value={requestTitle} onChange={e => setRequestTitle(e.target.value)} placeholder="e.g. Ramadan ECom Sale — June 2026" className="h-9 text-sm" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Platform</Label>
                <Select value={platform} onValueChange={setPlatform}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>{ECOM_PLATFORMS.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Promo Type</Label>
                <Select value={promoType} onValueChange={setPromoType}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>{PROMO_TYPES.map(p => <SelectItem key={p} value={p} className="capitalize">{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Start Date</Label>
                <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="h-9 text-sm" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">End Date</Label>
                <Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="h-9 text-sm" />
              </div>
              <div className="space-y-1.5 col-span-2">
                <Label className="text-xs font-medium">Business Justification</Label>
                <Textarea value={justification} onChange={e => setJustification(e.target.value)} placeholder="Reason for promotion..." className="text-sm h-9 resize-none" />
              </div>
            </CardContent>
          </Card>

          <Card className="border shadow-sm mb-4">
            <CardHeader className="py-3 px-4 border-b bg-muted/30">
              <CardTitle className="text-sm font-semibold">Promotion Lines</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto custom-scrollbar">
                <table className="w-full text-xs border-collapse min-w-[900px]">
                  <thead>
                    <tr className="bg-muted/40 border-b">
                      <th className="text-left px-3 py-2 font-semibold text-muted-foreground w-8">#</th>
                      <th className="text-left px-2 py-2 font-semibold text-muted-foreground min-w-[110px]">Article No.</th>
                      <th className="text-left px-2 py-2 font-semibold text-muted-foreground min-w-[140px]">Description</th>
                      <th className="text-left px-2 py-2 font-semibold text-muted-foreground w-14">UOM</th>
                      <th className="text-left px-2 py-2 font-semibold text-muted-foreground min-w-[90px]">Normal Price</th>
                      <th className="text-left px-2 py-2 font-semibold text-muted-foreground min-w-[90px] bg-green-50">Promo Price</th>
                      <th className="text-left px-2 py-2 font-semibold text-muted-foreground w-16 bg-green-50">Disc %</th>
                      <th className="text-left px-2 py-2 font-semibold text-muted-foreground min-w-[90px]">Type</th>
                      <th className="text-left px-2 py-2 font-semibold text-muted-foreground min-w-[90px]">Platform</th>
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
                        <td className="px-1 py-1 border-r"><CellInput type="number" value={row.normal_price} onChange={v => updateRow(idx, "normal_price", v)} placeholder="0.00" /></td>
                        <td className="px-1 py-1 border-r bg-green-50/40"><CellInput type="number" value={row.promo_price} onChange={v => updateRow(idx, "promo_price", v)} placeholder="0.00" /></td>
                        <td className="px-1 py-1 border-r bg-green-50/40 text-emerald-700 font-semibold text-center">{row.discount_pct ? `${row.discount_pct}%` : "—"}</td>
                        <td className="px-1 py-1 border-r">
                          <select value={row.promo_type || "percentage"} onChange={e => updateRow(idx, "promo_type", e.target.value)}
                            className="w-full h-8 px-1 text-xs border-0 bg-transparent focus:outline-none capitalize">
                            {PROMO_TYPES.map(p => <option key={p} value={p} className="capitalize">{p}</option>)}
                          </select>
                        </td>
                        <td className="px-1 py-1 border-r">
                          <select value={row.platform || "Website"} onChange={e => updateRow(idx, "platform", e.target.value)}
                            className="w-full h-8 px-1 text-xs border-0 bg-transparent focus:outline-none">
                            {ECOM_PLATFORMS.map(p => <option key={p}>{p}</option>)}
                          </select>
                        </td>
                        <td className="px-1 py-1 text-center">
                          <button onClick={() => removeRow(idx)} className="text-muted-foreground hover:text-destructive p-1"><Trash2 className="w-3 h-3" /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="p-3 border-t">
                <Button size="sm" variant="outline" onClick={addRow} className="gap-1 text-xs h-7"><Plus className="w-3 h-3" /> Add Row</Button>
              </div>
            </CardContent>
          </Card>

          <div className="flex items-center gap-3 justify-end">
            <Button variant="outline" size="sm" onClick={() => handleSave(false)} disabled={saving} className="gap-1.5">
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />} Save as Draft
            </Button>
            <Button size="sm" onClick={() => handleSave(true)} disabled={saving} className="gap-1.5">
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />} Submit for Approval
            </Button>
          </div>
        </>
      )}

      {/* REVERSAL */}
      {tab === "reversal" && (
        <Card className="border shadow-sm">
          <CardHeader className="py-3 px-4 border-b bg-muted/30">
            <CardTitle className="text-sm font-semibold flex items-center gap-2"><RotateCcw className="w-4 h-4 text-amber-600" /> Cancel / Reverse a Promotion</CardTitle>
          </CardHeader>
          <CardContent className="p-4 space-y-4">
            <p className="text-xs text-muted-foreground">Select an approved promotion to reverse. A new reversal request will be raised for approval.</p>

            {approvedRequests.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">No approved promotions available to reverse.</p>
            ) : (
              <div className="space-y-2">
                {approvedRequests.map(r => (
                  <div key={r.id} onClick={() => setReversalTarget(reversalTarget?.id === r.id ? null : r)}
                    className={`flex items-center justify-between p-3 border rounded-lg cursor-pointer transition-colors ${reversalTarget?.id === r.id ? "border-amber-400 bg-amber-50" : "border-border hover:border-amber-300 bg-white"}`}>
                    <div>
                      <p className="text-sm font-semibold">{r.title}</p>
                      <p className="text-xs text-muted-foreground font-mono">{r.request_id} · {r.platform} · {r.line_items?.length || 0} lines</p>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>
                ))}
              </div>
            )}

            {reversalTarget && (
              <div className="space-y-2 pt-2 border-t">
                <Label className="text-xs font-medium">Reason for Reversal <span className="text-destructive">*</span></Label>
                <Textarea value={reversalReason} onChange={e => setReversalReason(e.target.value)} placeholder="Why are you reversing this promotion?" className="text-sm resize-none" rows={2} />
                <div className="flex gap-2">
                  <Button size="sm" onClick={handleReversal} disabled={saving} className="gap-1.5 bg-amber-600 hover:bg-amber-700">
                    {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />} Submit Reversal
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => { setReversalTarget(null); setReversalReason(""); }}>Cancel</Button>
                </div>
              </div>
            )}

            {myRequests.filter(r => ["draft", "submitted"].includes(r.status)).length > 0 && (
              <div className="pt-3 border-t">
                <p className="text-xs font-semibold text-muted-foreground mb-2">Cancel Draft / Submitted Promotions</p>
                <div className="space-y-1.5">
                  {myRequests.filter(r => ["draft", "submitted"].includes(r.status)).map(r => (
                    <div key={r.id} className="flex items-center justify-between p-2.5 border rounded-lg bg-white">
                      <div>
                        <p className="text-xs font-medium">{r.title}</p>
                        <p className="text-xs text-muted-foreground font-mono">{r.request_id}</p>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => cancelRequest(r)} className="h-7 text-xs text-red-600 border-red-200 hover:bg-red-50">Cancel</Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* HISTORY */}
      {tab === "history" && (
        <Card className="border shadow-sm">
          <CardHeader className="py-3 px-4 border-b bg-muted/30">
            <CardTitle className="text-sm font-semibold">My ECom Promotion Requests</CardTitle>
          </CardHeader>
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b bg-muted/20">
                  <th className="text-left px-4 py-2 font-semibold text-muted-foreground">Request ID</th>
                  <th className="text-left px-4 py-2 font-semibold text-muted-foreground">Title</th>
                  <th className="text-left px-4 py-2 font-semibold text-muted-foreground">Type</th>
                  <th className="text-left px-4 py-2 font-semibold text-muted-foreground">Platform</th>
                  <th className="text-left px-4 py-2 font-semibold text-muted-foreground">Lines</th>
                  <th className="text-left px-4 py-2 font-semibold text-muted-foreground">Date</th>
                  <th className="text-left px-4 py-2 font-semibold text-muted-foreground">Status</th>
                </tr>
              </thead>
              <tbody>
                {loadingHistory ? (
                  <tr><td colSpan={7} className="text-center py-8 text-muted-foreground">Loading...</td></tr>
                ) : myRequests.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-8 text-muted-foreground">No promotion requests yet.</td></tr>
                ) : myRequests.map(r => (
                  <tr key={r.id} className="border-b hover:bg-muted/10 cursor-pointer" onClick={() => navigate(`/ecom-promotion/${r.id}`)}>
                    <td className="px-4 py-2.5 font-mono font-medium text-primary">{r.request_id || "—"}</td>
                    <td className="px-4 py-2.5 max-w-[200px] truncate">{r.title}</td>
                    <td className="px-4 py-2.5">
                      <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${r.request_type === "reversal" ? "bg-amber-100 text-amber-700" : "bg-green-50 text-green-700"}`}>
                        {r.request_type === "reversal" ? "Reversal" : "Promotion"}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">{r.platform || "—"}</td>
                    <td className="px-4 py-2.5">{r.line_items?.length || 0}</td>
                    <td className="px-4 py-2.5 text-muted-foreground">{r.created_date ? format(new Date(r.created_date), "dd MMM yyyy") : "—"}</td>
                    <td className="px-4 py-2.5"><StatusBadge status={r.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}