import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Save, Send, Upload, FileSpreadsheet, Loader2, AlertCircle } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import { generateRequestId } from "@/lib/constants";
import { toast } from "@/components/ui/use-toast";

export default function PromotionCreation() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [requestTitle, setRequestTitle] = useState("");
  const [justification, setJustification] = useState("");
  const [promoStartDate, setPromoStartDate] = useState("");
  const [promoEndDate, setPromoEndDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null); // { name, url, items }
  const [parsedItems, setParsedItems] = useState([]);

  const { data: user } = useQuery({ queryKey: ["currentUser"], queryFn: () => base44.auth.me() });

  const userRole = user?.role || "requestor";
  const isHO = ["admin", "l3_approver", "l4_approver"].includes(userRole);

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.PromotionRequest.create(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["promoRequests"] }),
  });

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });

      // Extract data using LLM
      const result = await base44.integrations.Core.ExtractDataFromUploadedFile({
        file_url,
        json_schema: {
          type: "object",
          properties: {
            items: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  article_number: { type: "string" },
                  description: { type: "string" },
                  uom: { type: "string" },
                  normal_rsp: { type: "number" },
                  promo_rsp: { type: "number" },
                  promo_discount_pct: { type: "number" },
                  promo_type: { type: "string" },
                  plant_code: { type: "string" },
                  start_date: { type: "string" },
                  end_date: { type: "string" },
                },
              },
            },
          },
        },
      });

      const items = result?.output?.items || [];
      setParsedItems(items);
      setUploadedFile({ name: file.name, url: file_url });
      toast({ title: `${items.length} promo lines loaded from ${file.name}` });
    } catch (err) {
      toast({ title: "Upload failed", description: String(err), variant: "destructive" });
    }
    setUploading(false);
  };

  const handleSave = async (submit = false) => {
    if (!requestTitle.trim()) {
      toast({ title: "Title is required", variant: "destructive" }); return;
    }
    if (parsedItems.length === 0) {
      toast({ title: "Please upload a promotion XLSX file first", variant: "destructive" }); return;
    }
    setSaving(true);
    const data = {
      request_id: generateRequestId("PRO"),
      request_type: "promotion",
      title: requestTitle,
      justification,
      status: submit ? "submitted" : "draft",
      version: 1,
      promo_start_date: promoStartDate,
      promo_end_date: promoEndDate,
      source_file_url: uploadedFile?.url || "",
      source_file_name: uploadedFile?.name || "",
      line_items: parsedItems,
      submitted_at: submit ? new Date().toISOString() : undefined,
      requestor_name: user?.full_name || user?.email,
      requestor_email: user?.email || "",
    };
    const created = await createMutation.mutateAsync(data);
    if (submit) {
      await base44.entities.PriceApprovalStep.create({
        request_id: created.id, request_type: "promotion", level: 0, action: "approved",
        actor_name: user?.full_name || user?.email, actor_email: user?.email, actor_role: userRole,
        notes: `Promotion submitted — ${parsedItems.length} promo lines`, timestamp: new Date().toISOString(),
      });
    }
    setSaving(false);
    toast({ title: submit ? "Submitted for Approval" : "Draft Saved", description: data.request_id });
    navigate(`/promotion/${created.id}`);
  };

  if (!isHO) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center gap-3">
        <AlertCircle className="w-10 h-10 text-muted-foreground/40" />
        <p className="text-sm text-muted-foreground">Promotion Creation is restricted to Head Office users only.</p>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="M6 — Promotion Creation"
        subtitle="Upload bulk promotion sheet and submit for 3-level HO approval"
      />

      <Card className="border shadow-sm mb-4">
        <CardHeader className="py-3 px-4 border-b bg-muted/30">
          <CardTitle className="text-sm font-semibold">Promotion Details</CardTitle>
        </CardHeader>
        <CardContent className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Promotion Title <span className="text-destructive">*</span></Label>
            <Input value={requestTitle} onChange={e => setRequestTitle(e.target.value)} placeholder="e.g. Ramadan 2026 — Week 1 Promotions" className="h-9 text-sm" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Remarks / Justification</Label>
            <Textarea value={justification} onChange={e => setJustification(e.target.value)} placeholder="Promotion objective..." className="text-sm h-9 resize-none" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Promo Start Date</Label>
            <Input type="date" value={promoStartDate} onChange={e => setPromoStartDate(e.target.value)} className="h-9 text-sm" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Promo End Date</Label>
            <Input type="date" value={promoEndDate} onChange={e => setPromoEndDate(e.target.value)} className="h-9 text-sm" />
          </div>
        </CardContent>
      </Card>

      {/* XLSX Upload */}
      <Card className="border shadow-sm mb-4">
        <CardHeader className="py-3 px-4 border-b bg-muted/30">
          <CardTitle className="text-sm font-semibold">Promotion Sheet Upload (XLSX)</CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <div className="border-2 border-dashed border-border rounded-lg p-6 text-center">
            <FileSpreadsheet className="w-8 h-8 text-muted-foreground/50 mx-auto mb-2" />
            <p className="text-xs text-muted-foreground mb-3">Upload the promotion XLSX sheet with article numbers, RSP, discount %, plant codes</p>
            <label className="cursor-pointer">
              <Button size="sm" variant="outline" className="gap-1.5 pointer-events-none" asChild>
                <span>
                  {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  {uploading ? "Processing..." : "Choose XLSX File"}
                </span>
              </Button>
              <input type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleFileUpload} disabled={uploading} />
            </label>
            {uploadedFile && (
              <div className="mt-3 flex items-center justify-center gap-2 text-xs text-emerald-700 bg-emerald-50 rounded px-3 py-1.5">
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span className="font-medium">{uploadedFile.name}</span>
                <span>— {parsedItems.length} promo lines loaded</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Preview parsed items */}
      {parsedItems.length > 0 && (
        <Card className="border shadow-sm mb-4">
          <CardHeader className="py-3 px-4 border-b bg-muted/30">
            <CardTitle className="text-sm font-semibold">Parsed Promotion Lines ({parsedItems.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-muted/40 border-b">
                    {["#", "Article No.", "Description", "UOM", "Normal RSP", "Promo RSP", "Discount %", "Promo Type", "Plant", "Start", "End"].map(h => (
                      <th key={h} className="text-left px-3 py-2 font-semibold text-muted-foreground whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {parsedItems.map((item, idx) => (
                    <tr key={idx} className="border-b hover:bg-muted/10">
                      <td className="px-3 py-1.5 text-muted-foreground">{idx + 1}</td>
                      <td className="px-3 py-1.5 font-mono font-medium text-primary">{item.article_number || "—"}</td>
                      <td className="px-3 py-1.5">{item.description || "—"}</td>
                      <td className="px-3 py-1.5">{item.uom || "—"}</td>
                      <td className="px-3 py-1.5">{item.normal_rsp ?? "—"}</td>
                      <td className="px-3 py-1.5 font-medium text-emerald-700">{item.promo_rsp ?? "—"}</td>
                      <td className="px-3 py-1.5 text-blue-700">{item.promo_discount_pct != null ? `${item.promo_discount_pct}%` : "—"}</td>
                      <td className="px-3 py-1.5">{item.promo_type || "—"}</td>
                      <td className="px-3 py-1.5">{item.plant_code || "—"}</td>
                      <td className="px-3 py-1.5">{item.start_date || "—"}</td>
                      <td className="px-3 py-1.5">{item.end_date || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex items-center gap-3 justify-end">
        <Button variant="outline" size="sm" onClick={() => handleSave(false)} disabled={saving} className="gap-1.5">
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          Save as Draft
        </Button>
        <Button size="sm" onClick={() => handleSave(true)} disabled={saving || parsedItems.length === 0} className="gap-1.5">
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
          Submit for Approval
        </Button>
      </div>
    </div>
  );
}