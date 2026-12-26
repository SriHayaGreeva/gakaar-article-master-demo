import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { CheckCircle2, XCircle, RotateCcw, Send, Loader2, Clock, Ban } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import StatusBadge from "@/components/shared/StatusBadge";
import ApprovalChevron from "@/components/shared/ApprovalChevron";
import AuditTrail from "@/components/shared/AuditTrail";
import NewArticleGrid from "@/components/grids/NewArticleGrid";
import AmendArticleGrid from "@/components/grids/AmendArticleGrid";
import BlockArticleGrid from "@/components/grids/BlockArticleGrid";
import MovementGrid from "@/components/grids/MovementGrid";
import SapPayloadViewer from "@/components/shared/SapPayloadViewer";
import { MODULE_CONFIG, canUserApprove, getNextStatus, SAP_REJECTION_CODES } from "@/lib/constants";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { compileSapPayload } from "@/lib/sapValidation";
import { format, differenceInHours } from "date-fns";
import { toast } from "@/components/ui/use-toast";

export default function RequestDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [actionDialog, setActionDialog] = useState(null); // 'approve' | 'reject' | 'send_back' | 'cancel_approval'
  const [notes, setNotes] = useState("");
  const [rejectionCode, setRejectionCode] = useState("");
  const [processing, setProcessing] = useState(false);

  const { data: user } = useQuery({
    queryKey: ["currentUser"],
    queryFn: () => base44.auth.me(),
  });

  const { data: request, isLoading } = useQuery({
    queryKey: ["request", id],
    queryFn: () => base44.entities.Request.filter({ id }),
    select: (data) => data?.[0],
    enabled: !!id,
  });

  const { data: approvalSteps = [] } = useQuery({
    queryKey: ["approvalSteps", id],
    queryFn: () => base44.entities.ApprovalStep.filter({ request_id: id }, "created_date"),
    enabled: !!id,
  });

  const { data: brands = [] } = useQuery({
    queryKey: ["brands"],
    queryFn: () => base44.entities.Brand.filter({ active: true }),
    initialData: [],
  });

  const { data: merchGroups = [] } = useQuery({
    queryKey: ["merchGroups"],
    queryFn: () => base44.entities.MerchandiseGroup.filter({ active: true }),
    initialData: [],
  });

  const { data: materialRefs = [] } = useQuery({
    queryKey: ["materialRefs"],
    queryFn: () => base44.entities.MaterialReference.list(),
    initialData: [],
  });

  const userRole = user?.role || "requestor";
  const isAdmin = userRole === "admin";
  const canApprove = isAdmin || canUserApprove(userRole, request?.status);
  const isRequestor = request?.created_by_id === user?.id;
  const canResubmit = isRequestor && request?.status === "sent_back";

  // Can cancel own previous approval: user approved at their level and request is still in a later review stage
  const myApprovedStep = approvalSteps.find(
    (s) => s.action === "approved" && s.actor_email === user?.email && s.level > 0
  );
  const reviewStatuses = ["l1_review", "l2_review", "l3_review", "l4_review", "submitted"];
  const canCancelApproval =
    !isRequestor &&
    myApprovedStep &&
    reviewStatuses.includes(request?.status) &&
    request?.status !== "approved" &&
    request?.status !== "rejected";

  const handleAction = async () => {
    if (actionDialog === "reject" && !notes.trim()) {
      toast({ title: "Rejection reason is mandatory", variant: "destructive" });
      return;
    }
    if (actionDialog === "reject" && !rejectionCode) {
      toast({ title: "Please select an SAP Reason Code", variant: "destructive" });
      return;
    }

    setProcessing(true);

    const levelMap = { l1_review: 1, l2_review: 2, l3_review: 3, l4_review: 4 };
    const currentLevel = levelMap[request.status] || 1;

    // Create approval step
    await base44.entities.ApprovalStep.create({
      request_id: id,
      level: currentLevel,
      action: actionDialog === "approve" ? "approved" : actionDialog === "reject" ? "rejected" : "sent_back",
      actor_name: user?.full_name || user?.email,
      actor_email: user?.email,
      actor_role: userRole,
      notes: notes,
      rejection_code: actionDialog === "reject" ? rejectionCode : undefined,
      timestamp: new Date().toISOString(),
    });

    // Update request status
    let newStatus;
    if (actionDialog === "approve") {
      newStatus = getNextStatus(request.status);
    } else if (actionDialog === "reject") {
      newStatus = "rejected";
    } else {
      newStatus = "sent_back";
    }

    const updateData = { status: newStatus };
    if (newStatus === "approved") updateData.completed_at = new Date().toISOString();
    if (newStatus === "rejected") updateData.completed_at = new Date().toISOString();

    await base44.entities.Request.update(id, updateData);

    // Compile SAP payload when L4 approves → final approved
    if (actionDialog === "approve" && request.status === "l4_review") {
      const approvalRecord = {
        timestamp: new Date().toISOString(),
        actor_email: user?.email,
      };
      const sapPayload = compileSapPayload(request, approvalRecord);
      await base44.entities.StagingProductPayload.create({
        request_id: id,
        voucher_id: request.request_id,
        module_type: request.module_type,
        status: "compiled",
        sap_payload: sapPayload,
        metadata: {
          Base44_Voucher_ID: request.request_id,
          Final_Approver_Timestamp: approvalRecord.timestamp,
          Level_4_Approver_User_ID: user?.email,
        },
        compiled_at: new Date().toISOString(),
        final_approver_email: user?.email,
      });
    }

    queryClient.invalidateQueries({ queryKey: ["request", id] });
    queryClient.invalidateQueries({ queryKey: ["approvalSteps", id] });
    queryClient.invalidateQueries({ queryKey: ["requests"] });

    setProcessing(false);
    setActionDialog(null);
    setNotes("");
    setRejectionCode("");

    toast({
      title: actionDialog === "approve" ? "Approved" : actionDialog === "reject" ? "Rejected" : "Sent Back",
      description: `Request ${request.request_id} has been ${actionDialog === "approve" ? "approved" : actionDialog === "reject" ? "rejected" : "sent back for clarification"}.`,
    });
  };

  const handleResubmit = async () => {
    setProcessing(true);
    await base44.entities.Request.update(id, {
      status: "submitted",
      version: (request.version || 1) + 1,
      submitted_at: new Date().toISOString(),
    });
    await base44.entities.ApprovalStep.create({
      request_id: id,
      level: 0,
      action: "approved",
      actor_name: user?.full_name || user?.email,
      actor_email: user?.email,
      actor_role: "requestor",
      notes: "Resubmitted after clarification (v" + ((request.version || 1) + 1) + ")",
      timestamp: new Date().toISOString(),
    });
    queryClient.invalidateQueries({ queryKey: ["request", id] });
    queryClient.invalidateQueries({ queryKey: ["approvalSteps", id] });
    setProcessing(false);
    toast({ title: "Resubmitted", description: "Request has been resubmitted for approval." });
  };

  const handleCancelApproval = async () => {
    if (!notes.trim()) {
      toast({ title: "Please provide a reason for cancelling the approval", variant: "destructive" });
      return;
    }
    setProcessing(true);
    // Revert status back to the level this approver was at
    const levelToStatusMap = { 1: "submitted", 2: "l1_review", 3: "l2_review", 4: "l3_review" };
    const revertStatus = levelToStatusMap[myApprovedStep?.level] || "submitted";

    await base44.entities.ApprovalStep.create({
      request_id: id,
      level: myApprovedStep?.level,
      action: "cancelled_approval",
      actor_name: user?.full_name || user?.email,
      actor_email: user?.email,
      actor_role: userRole,
      notes: notes,
      timestamp: new Date().toISOString(),
    });
    await base44.entities.Request.update(id, {
      status: revertStatus,
      completed_at: null,
    });
    queryClient.invalidateQueries({ queryKey: ["request", id] });
    queryClient.invalidateQueries({ queryKey: ["approvalSteps", id] });
    queryClient.invalidateQueries({ queryKey: ["requests"] });
    setProcessing(false);
    setActionDialog(null);
    setNotes("");
    toast({ title: "Approval Cancelled", description: `Request reverted to ${revertStatus.replace(/_/g, " ")} for re-review.` });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!request) {
    return <div className="text-center py-20 text-muted-foreground">Request not found.</div>;
  }

  const moduleConf = MODULE_CONFIG[request.module_type];
  const slaHours = request.submitted_at ? differenceInHours(new Date(), new Date(request.submitted_at)) : 0;

  return (
    <div>
      <PageHeader
        title={`${request.request_id}`}
        subtitle={`${moduleConf?.label || request.module_type} — v${request.version || 1}`}
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge status={request.status} />
            {request.submitted_at && (
              <span className="flex items-center gap-1 text-xs text-muted-foreground px-2 py-1 rounded bg-muted">
                <Clock className="w-3 h-3" />
                SLA: {slaHours}h elapsed
              </span>
            )}
          </div>
        }
      />

      {/* Approval Progress Chevron */}
      <div className="mb-6">
        <ApprovalChevron status={request.status} />
      </div>

      {/* Request Info */}
      <Card className="border shadow-sm mb-4">
        <CardContent className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <p className="text-xs text-muted-foreground">Requestor</p>
            <p className="font-medium">{request.requestor_name || "—"}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Created</p>
            <p className="font-medium">{request.created_date ? format(new Date(request.created_date), "dd MMM yyyy, HH:mm") : "—"}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Title</p>
            <p className="font-medium">{request.title}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Justification</p>
            <p className="font-medium">{request.justification || "—"}</p>
          </div>
        </CardContent>
      </Card>

      {/* Line Items Grid (Read-only) */}
      <Card className="border shadow-sm mb-4">
        <CardHeader className="py-3 px-4 border-b bg-muted/30">
          <CardTitle className="text-sm font-semibold">Line Items ({request.line_items?.length || 0})</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {request.module_type === "new_article" && (
            <NewArticleGrid rows={request.line_items || []} onChange={() => {}} brands={brands} merchGroups={merchGroups} readOnly />
          )}
          {request.module_type === "amend_article" && (
            <AmendArticleGrid rows={request.line_items || []} onChange={() => {}} brands={brands} materialRefs={materialRefs} readOnly />
          )}
          {request.module_type === "block_article" && (
            <BlockArticleGrid rows={request.line_items || []} onChange={() => {}} materialRefs={materialRefs} readOnly />
          )}
          {request.module_type === "movement_posting" && (
            <MovementGrid subtype={request.movement_subtype || "scrap_551"} rows={request.line_items || []} onChange={() => {}} brands={brands} readOnly />
          )}
        </CardContent>
      </Card>

      {/* Approval Actions */}
      {canApprove && (
        <Card className="border shadow-sm mb-4 border-primary/20">
          <CardContent className="p-4 flex items-center gap-3 flex-wrap">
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

      {/* Cancel Approval (Reversal) */}
      {canCancelApproval && (
        <Card className="border shadow-sm mb-4 border-violet-300 bg-violet-50/30">
          <CardContent className="p-4 flex items-center gap-3 flex-wrap">
            <div className="mr-auto">
              <p className="text-sm font-medium text-violet-800">You approved this request at Level {myApprovedStep?.level}.</p>
              <p className="text-xs text-violet-600 mt-0.5">You can cancel your approval — this will revert the request back to the previous review stage for re-evaluation.</p>
            </div>
            <Button size="sm" variant="outline" className="gap-1.5 border-violet-400 text-violet-700 hover:bg-violet-100" onClick={() => setActionDialog("cancel_approval")}>
              <Ban className="w-3.5 h-3.5" /> Cancel My Approval
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Resubmit for Sent Back */}
      {canResubmit && (
        <Card className="border shadow-sm mb-4 border-yellow-300">
          <CardContent className="p-4 flex items-center gap-3">
            <span className="text-sm font-medium text-yellow-700 mr-auto">This request was sent back for clarification. Please review and resubmit.</span>
            <Button size="sm" onClick={handleResubmit} disabled={processing} className="gap-1.5">
              {processing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              Resubmit (v{(request.version || 1) + 1})
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Frozen banner for approved requests */}
      {request.status === "approved" && (
        <Card className="border shadow-sm mb-4 border-emerald-300 bg-emerald-50/40">
          <CardContent className="p-3 flex items-center gap-2 text-sm text-emerald-800">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-medium">Record Frozen.</span>
            <span className="text-xs text-emerald-700">This request has received final L4 approval. It is now read-only and an SAP API_PRODUCT_SRV payload has been compiled in the Staging Buffer.</span>
          </CardContent>
        </Card>
      )}

      {/* SAP Payload Viewer for approved requests */}
      {request.status === "approved" && <SapPayloadViewer requestDbId={id} />}

      {/* Audit Trail */}
      <Card className="border shadow-sm">
        <CardHeader className="py-3 px-4 border-b bg-muted/30">
          <CardTitle className="text-sm font-semibold">Audit Trail</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <AuditTrail steps={approvalSteps} requestId={request.request_id} />
        </CardContent>
      </Card>

      {/* Action Dialog */}
      <Dialog open={!!actionDialog && actionDialog !== "cancel_approval"} onOpenChange={() => { setActionDialog(null); setNotes(""); setRejectionCode(""); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionDialog === "approve" ? "Approve Request" : actionDialog === "reject" ? "Reject Request" : "Send Back for Clarification"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {actionDialog === "reject" && (
              <div>
                <Label className="text-sm">SAP Reason Code <span className="text-destructive">*</span></Label>
                <Select value={rejectionCode} onValueChange={setRejectionCode}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select rejection reason code..." />
                  </SelectTrigger>
                  <SelectContent>
                    {SAP_REJECTION_CODES.map((c) => (
                      <SelectItem key={c.value} value={c.value} className="text-xs">{c.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div>
              <Label className="text-sm">
                Notes {actionDialog === "reject" && <span className="text-destructive">*</span>}
              </Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={
                  actionDialog === "reject"
                    ? "Enter mandatory rejection reason..."
                    : "Optional notes..."
                }
                className="mt-1"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setActionDialog(null); setNotes(""); }}>
              Cancel
            </Button>
            <Button
              onClick={handleAction}
              disabled={processing}
              className={
                actionDialog === "approve"
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : actionDialog === "reject"
                  ? "bg-red-600 hover:bg-red-700"
                  : "bg-yellow-600 hover:bg-yellow-700"
              }
            >
              {processing ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : null}
              Confirm {actionDialog === "approve" ? "Approval" : actionDialog === "reject" ? "Rejection" : "Send Back"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Approval Dialog */}
      <Dialog open={actionDialog === "cancel_approval"} onOpenChange={() => { setActionDialog(null); setNotes(""); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-violet-700">
              <Ban className="w-4 h-4" /> Cancel My Approval
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            This will <strong>revert the request</strong> back to the previous review stage. The next approver in the chain will need to re-review. This action is recorded permanently in the audit trail.
          </p>
          <div>
            <Label className="text-sm">Reason for cancelling approval <span className="text-destructive">*</span></Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Explain why you are cancelling your approval..."
              className="mt-1"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setActionDialog(null); setNotes(""); }}>
              Keep Approval
            </Button>
            <Button
              onClick={handleCancelApproval}
              disabled={processing}
              className="bg-violet-600 hover:bg-violet-700"
            >
              {processing ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : null}
              Confirm Cancellation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}