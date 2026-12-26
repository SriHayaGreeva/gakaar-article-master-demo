import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle2, XCircle, RotateCcw, Send, Loader2, Clock, Download, Ban } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import StatusBadge from "@/components/shared/StatusBadge";
import { SAP_REJECTION_CODES, generateRequestId } from "@/lib/constants";
import { format, differenceInHours } from "date-fns";
import { toast } from "@/components/ui/use-toast";

const PROMO_STATUS_FLOW = {
  submitted: "l1_review",
  l1_review: "l2_review",
  l2_review: "l3_review",
  l3_review: "approved",
};

const PROMO_LEVEL_MAP = { submitted: 0, l1_review: 1, l2_review: 2, l3_review: 3 };

const PROMO_STEPS = [
  { key: "submitted", label: "Submitted" },
  { key: "l1_review", label: "HO L1 Review" },
  { key: "l2_review", label: "HO L2 Review" },
  { key: "l3_review", label: "HO L3 Review" },
  { key: "approved", label: "Approved" },
];

const STATUS_ORDER = { submitted: 0, l1_review: 1, l2_review: 2, l3_review: 3, approved: 4 };

function PromoChevron({ status }) {
  const isRejected = status === "rejected";
  const currentIdx = STATUS_ORDER[status] ?? -1;
  return (
    <div className="flex items-center gap-0 overflow-x-auto custom-scrollbar pb-1">
      {PROMO_STEPS.map((step, idx) => {
        const isCompleted = currentIdx > idx;
        const isCurrent = currentIdx === idx;
        let bgClass = "bg-muted text-muted-foreground border-muted";
        let icon = <Clock className="w-3 h-3" />;
        if (isRejected && idx <= Math.max(currentIdx, 0)) { bgClass = "bg-red-100 text-red-700 border-red-200"; icon = <XCircle className="w-3 h-3" />; }
        else if (status === "sent_back") { bgClass = "bg-yellow-100 text-yellow-700 border-yellow-200"; icon = <RotateCcw className="w-3 h-3" />; }
        else if (status === "cancelled") { bgClass = "bg-red-100 text-red-700 border-red-200"; icon = <Ban className="w-3 h-3" />; }
        else if (isCompleted) { bgClass = "bg-emerald-100 text-emerald-700 border-emerald-200"; icon = <CheckCircle2 className="w-3 h-3" />; }
        else if (isCurrent) { bgClass = "bg-primary/10 text-primary border-primary/30"; icon = <Clock className="w-3 h-3 animate-pulse" />; }
        return (
          <div key={step.key} className="flex items-center">
            <div className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border rounded-md whitespace-nowrap ${bgClass}`}>
              {icon} {step.label}
            </div>
            {idx < PROMO_STEPS.length - 1 && (
              <div className={`w-4 h-0.5 shrink-0 ${isCompleted && !isRejected ? "bg-emerald-400" : "bg-border"}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

function downloadPromoCSV(request) {
  const items = request.line_items || [];
  const headers = ["Article No.", "Description", "UOM", "Normal RSP", "Promo RSP", "Discount %", "Promo Type", "Plant", "Start Date", "End Date"];
  const rows = items.map(i => [
    i.article_number, i.description, i.uom,
    i.normal_rsp, i.promo_rsp, i.promo_discount_pct != null ? `${i.promo_discount_pct}%` : "",
    i.promo_type, i.plant_code, i.start_date, i.end_date,
  ]);
  const meta = `"Promo Request ID","${request.request_id}"\n"Title","${request.title}"\n"Promo Period","${request.promo_start_date} to ${request.promo_end_date}"\n"Requestor","${request.requestor_name}"\n"Status","${request.status}"\n\n`;
  const csvContent = [headers, ...rows].map(r => r.map(c => `"${c ?? ""}"`).join(",")).join("\n");
  const blob = new Blob([meta + csvContent], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${request.request_id}_Promotion_RSP.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function PromotionDetail() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [actionDialog, setActionDialog] = useState(null);
  const [notes, setNotes] = useState("");
  const [rejectionCode, setRejectionCode] = useState("");
  const [processing, setProcessing] = useState(false);

  const { data: user } = useQuery({ queryKey: ["currentUser"], queryFn: () => base44.auth.me() });
  const { data: request, isLoading } = useQuery({
    queryKey: ["promoRequest", id],
    queryFn: () => base44.entities.PromotionRequest.filter({ id }),
    select: d => d?.[0],
    enabled: !!id,
  });
  const { data: steps = [] } = useQuery({
    queryKey: ["promoSteps", id],
    queryFn: () => base44.entities.PriceApprovalStep.filter({ request_id: id }, "created_date"),
    enabled: !!id,
  });

  const userRole = user?.role || "requestor";
  const isAdmin = userRole === "admin";
  const isHO = isAdmin || ["l3_approver", "l4_approver", "l2_approver", "l1_approver"].includes(userRole);

  const canApprove = () => {
    if (!request) return false;
    if (isAdmin) return true;
    if (userRole === "l1_approver" && request.status === "l1_review") return true;
    if (userRole === "l2_approver" && request.status === "l2_review") return true;
    if (userRole === "l3_approver" && request.status === "l3_review") return true;
    return false;
  };

  const isRequestor = request?.created_by_id === user?.id;
  const canResubmit = isRequestor && request?.status === "sent_back";
  const canCancel = isHO && request?.status === "approved" && request?.request_type !== "reversal";

  const handleAction = async () => {
    if (actionDialog === "reject" && (!notes.trim() || !rejectionCode)) {
      toast({ title: "Reason code and notes required for rejection", variant: "destructive" }); return;
    }
    setProcessing(true);
    const level = PROMO_LEVEL_MAP[request.status] ?? 0;
    const actionStr = actionDialog === "approve" ? "approved" : actionDialog === "reject" ? "rejected" : "sent_back";
    const newStatus = actionDialog === "approve" ? (PROMO_STATUS_FLOW[request.status] || "approved") : actionDialog === "reject" ? "rejected" : "sent_back";

    await base44.entities.PriceApprovalStep.create({
      request_id: id, request_type: "promotion", level,
      action: actionStr, actor_name: user?.full_name || user?.email,
      actor_email: user?.email, actor_role: userRole,
      notes, rejection_code: actionDialog === "reject" ? rejectionCode : undefined,
      timestamp: new Date().toISOString(),
    });

    const upd = { status: newStatus };
    if (["approved", "rejected"].includes(newStatus)) upd.completed_at = new Date().toISOString();
    await base44.entities.PromotionRequest.update(id, upd);

    queryClient.invalidateQueries({ queryKey: ["promoRequest", id] });
    queryClient.invalidateQueries({ queryKey: ["promoSteps", id] });
    queryClient.invalidateQueries({ queryKey: ["promoRequests"] });
    setProcessing(false);
    setActionDialog(null); setNotes(""); setRejectionCode("");
    toast({ title: `Promotion ${actionStr}` });
  };

  const handleResubmit = async () => {
    setProcessing(true);
    await base44.entities.PromotionRequest.update(id, {
      status: "submitted", version: (request.version || 1) + 1, submitted_at: new Date().toISOString(),
    });
    await base44.entities.PriceApprovalStep.create({
      request_id: id, request_type: "promotion", level: 0, action: "approved",
      actor_name: user?.full_name || user?.email, actor_email: user?.email, actor_role: "requestor",
      notes: `Resubmitted v${(request.version || 1) + 1}`, timestamp: new Date().toISOString(),
    });
    queryClient.invalidateQueries({ queryKey: ["promoRequest", id] });
    queryClient.invalidateQueries({ queryKey: ["promoSteps", id] });
    setProcessing(false);
    toast({ title: "Resubmitted" });
  };

  const handleCancel = async () => {
    const reversalId = generateRequestId("PRO");
    await base44.entities.PromotionRequest.create({
      request_id: reversalId, request_type: "reversal",
      original_request_id: request.request_id,
      title: `REVERSAL — ${request.title}`,
      justification: `Cancellation/reversal of ${request.request_id}`,
      status: "submitted", version: 1,
      promo_start_date: request.promo_start_date,
      promo_end_date: request.promo_end_date,
      line_items: request.line_items,
      submitted_at: new Date().toISOString(),
      requestor_name: user?.full_name || user?.email,
      requestor_email: user?.email,
    });
    await base44.entities.PromotionRequest.update(id, { status: "cancelled" });
    queryClient.invalidateQueries({ queryKey: ["promoRequest", id] });
    queryClient.invalidateQueries({ queryKey: ["promoRequests"] });
    toast({ title: "Reversal request raised", description: reversalId });
  };

  if (isLoading) return <div className="flex justify-center py-20"><div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" /></div>;
  if (!request) return <div className="text-center py-20 text-muted-foreground">Request not found.</div>;

  const slaHours = request.submitted_at ? differenceInHours(new Date(), new Date(request.submitted_at)) : 0;
  const isReversalType = request.request_type === "reversal";

  return (
    <div>
      <PageHeader
        title={request.request_id}
        subtitle={`Promotion Creation${isReversalType ? " — REVERSAL" : ""} — v${request.version || 1}`}
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge status={request.status} />
            {request.submitted_at && (
              <span className="flex items-center gap-1 text-xs text-muted-foreground px-2 py-1 rounded bg-muted">
                <Clock className="w-3 h-3" /> SLA: {slaHours}h
              </span>
            )}
            {(request.status === "approved" || canApprove()) && isHO && (
              <Button size="sm" variant="outline" className="gap-1.5 text-xs" onClick={() => downloadPromoCSV(request)}>
                <Download className="w-3.5 h-3.5" /> Download RSP CSV
              </Button>
            )}
          </div>
        }
      />

      {isReversalType && (
        <div className="mb-4 flex items-center gap-2 px-3 py-2 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
          <Ban className="w-3.5 h-3.5 shrink-0" />
          <span>This is a <strong>REVERSAL</strong> of original request: <strong>{request.original_request_id}</strong></span>
        </div>
      )}

      <div className="mb-6"><PromoChevron status={request.status} /></div>

      <Card className="border shadow-sm mb-4">
        <CardContent className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div><p className="text-xs text-muted-foreground">Requestor</p><p className="font-medium">{request.requestor_name || "—"}</p></div>
          <div><p className="text-xs text-muted-foreground">Promo Period</p><p className="font-medium">{request.promo_start_date || "—"} → {request.promo_end_date || "—"}</p></div>
          <div><p className="text-xs text-muted-foreground">Title</p><p className="font-medium">{request.title}</p></div>
          <div><p className="text-xs text-muted-foreground">Source File</p><p className="font-medium text-primary truncate">{request.source_file_name || "—"}</p></div>
        </CardContent>
      </Card>

      {/* Promo Lines */}
      <Card className="border shadow-sm mb-4">
        <CardHeader className="py-3 px-4 border-b bg-muted/30">
          <CardTitle className="text-sm font-semibold">Promotion Lines ({request.line_items?.length || 0})</CardTitle>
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
                {(request.line_items || []).map((item, idx) => (
                  <tr key={idx} className="border-b hover:bg-muted/10">
                    <td className="px-3 py-2 text-muted-foreground">{idx + 1}</td>
                    <td className="px-3 py-2 font-mono font-medium text-primary">{item.article_number || "—"}</td>
                    <td className="px-3 py-2">{item.description || "—"}</td>
                    <td className="px-3 py-2">{item.uom || "—"}</td>
                    <td className="px-3 py-2">{item.normal_rsp ?? "—"}</td>
                    <td className="px-3 py-2 font-medium text-emerald-700">{item.promo_rsp ?? "—"}</td>
                    <td className="px-3 py-2 text-blue-700">{item.promo_discount_pct != null ? `${item.promo_discount_pct}%` : "—"}</td>
                    <td className="px-3 py-2">{item.promo_type || "—"}</td>
                    <td className="px-3 py-2 font-mono">{item.plant_code || "—"}</td>
                    <td className="px-3 py-2">{item.start_date || "—"}</td>
                    <td className="px-3 py-2">{item.end_date || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {canApprove() && !["approved", "rejected", "cancelled"].includes(request.status) && (
        <Card className="border shadow-sm mb-4 border-primary/20">
          <CardContent className="p-4 flex items-center gap-3">
            <span className="text-sm font-medium mr-auto">Workflow Action:</span>
            <Button size="sm" variant="outline" className="gap-1.5 border-emerald-300 text-emerald-700 hover:bg-emerald-50" onClick={() => setActionDialog("approve")}>
              <CheckCircle2 className="w-3.5 h-3.5" /> Approve
            </Button>
            <Button size="sm" variant="outline" className="gap-1.5 border-yellow-300 text-yellow-700 hover:bg-yellow-50" onClick={() => setActionDialog("send_back")}>
              <RotateCcw className="w-3.5 h-3.5" /> Send Back
            </Button>
            <Button size="sm" variant="outline" className="gap-1.5 border-red-300 text-red-700 hover:bg-red-50" onClick={() => setActionDialog("reject")}>
              <XCircle className="w-3.5 h-3.5" /> Reject
            </Button>
          </CardContent>
        </Card>
      )}

      {canResubmit && (
        <Card className="border shadow-sm mb-4 border-yellow-300">
          <CardContent className="p-4 flex items-center gap-3">
            <span className="text-sm font-medium text-yellow-700 mr-auto">Sent back for clarification. Review and resubmit.</span>
            <Button size="sm" onClick={handleResubmit} disabled={processing} className="gap-1.5">
              {processing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              Resubmit (v{(request.version || 1) + 1})
            </Button>
          </CardContent>
        </Card>
      )}

      {request.status === "approved" && (
        <Card className="border shadow-sm mb-4 border-emerald-300 bg-emerald-50/40">
          <CardContent className="p-3 flex items-center gap-2 text-sm text-emerald-800">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-medium">Approved.</span>
            <span className="text-xs text-emerald-700">Promotion approved. HO users can download the RSP CSV for SAP Promotion creation.</span>
            {canCancel && (
              <Button size="sm" variant="outline" className="ml-auto gap-1.5 border-red-300 text-red-700 hover:bg-red-50 text-xs" onClick={handleCancel}>
                <Ban className="w-3 h-3" /> Raise Reversal
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {request.status === "cancelled" && (
        <Card className="border shadow-sm mb-4 border-red-300 bg-red-50/40">
          <CardContent className="p-3 flex items-center gap-2 text-sm text-red-800">
            <Ban className="w-4 h-4 text-red-600 shrink-0" /> <span className="font-medium">Cancelled.</span>
            <span className="text-xs">A reversal request has been submitted for this promotion.</span>
          </CardContent>
        </Card>
      )}

      <Card className="border shadow-sm">
        <CardHeader className="py-3 px-4 border-b bg-muted/30"><CardTitle className="text-sm font-semibold">Audit Trail</CardTitle></CardHeader>
        <CardContent className="p-4 space-y-3">
          {steps.length === 0 && <p className="text-xs text-muted-foreground">No actions yet.</p>}
          {steps.map((step, idx) => (
            <div key={idx} className="flex items-start gap-3 text-xs">
              <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${step.action === "approved" ? "bg-emerald-500" : step.action === "rejected" ? "bg-red-500" : "bg-yellow-500"}`} />
              <div>
                <p className="font-medium">{step.actor_name} <span className="text-muted-foreground font-normal">({step.actor_role})</span> — {step.action}</p>
                {step.rejection_code && <p className="text-muted-foreground">{step.rejection_code}</p>}
                {step.notes && <p className="text-muted-foreground">{step.notes}</p>}
                <p className="text-muted-foreground">{step.timestamp ? format(new Date(step.timestamp), "dd MMM yyyy, HH:mm") : ""}</p>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Dialog open={!!actionDialog} onOpenChange={() => { setActionDialog(null); setNotes(""); setRejectionCode(""); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{actionDialog === "approve" ? "Approve" : actionDialog === "reject" ? "Reject" : "Send Back"} Promotion</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {actionDialog === "reject" && (
              <div>
                <Label className="text-sm">Reason Code <span className="text-destructive">*</span></Label>
                <Select value={rejectionCode} onValueChange={setRejectionCode}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="Select reason..." /></SelectTrigger>
                  <SelectContent>
                    {SAP_REJECTION_CODES.map(c => <SelectItem key={c.value} value={c.value} className="text-xs">{c.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div>
              <Label className="text-sm">Notes {actionDialog === "reject" && <span className="text-destructive">*</span>}</Label>
              <Textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Enter notes..." className="mt-1" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setActionDialog(null)}>Cancel</Button>
            <Button onClick={handleAction} disabled={processing}
              className={actionDialog === "approve" ? "bg-emerald-600 hover:bg-emerald-700" : actionDialog === "reject" ? "bg-red-600 hover:bg-red-700" : "bg-yellow-600 hover:bg-yellow-700"}>
              {processing ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : null}
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}