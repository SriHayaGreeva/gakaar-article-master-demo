import React, { useState, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { ClipboardList, ArrowRight, Clock, CheckCircle2, XCircle, Loader2, Store, ChevronDown, ChevronRight } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import StatusBadge from "@/components/shared/StatusBadge";
import { MODULE_CONFIG, canUserApprove, getNextStatus, SAP_REJECTION_CODES } from "@/lib/constants";
import { differenceInHours } from "date-fns";
import { toast } from "@/components/ui/use-toast";

export default function PendingActions() {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState(new Set()); // request IDs
  const [bulkDialog, setBulkDialog] = useState(null); // { action: 'approve'|'reject', storeKey: string, storeLabel: string }
  const [notes, setNotes] = useState("");
  const [rejectionCode, setRejectionCode] = useState("");
  const [processing, setProcessing] = useState(false);
  const [collapsedStores, setCollapsedStores] = useState(new Set());

  const { data: user } = useQuery({
    queryKey: ["currentUser"],
    queryFn: () => base44.auth.me(),
  });

  const { data: requests = [], isLoading } = useQuery({
    queryKey: ["requests"],
    queryFn: () => base44.entities.Request.list("-created_date", 200),
  });

  const userRole = user?.role || "requestor";
  const isAdmin = userRole === "admin";
  const canBulkAct = isAdmin || ["l1_approver", "l2_approver", "l3_approver", "l4_approver"].includes(userRole);

  const pendingItems = useMemo(() => requests.filter((r) => {
    if (isAdmin) return ["submitted", "l1_review", "l2_review", "l3_review", "l4_review"].includes(r.status);
    if (userRole === "requestor") return r.status === "sent_back" && r.created_by_id === user?.id;
    return canUserApprove(userRole, r.status);
  }), [requests, userRole, isAdmin, user]);

  // Group by store/plant extracted from first line item
  const storeGroups = useMemo(() => {
    const map = {};
    pendingItems.forEach((r) => {
      const plant =
        r.line_items?.[0]?.plant ||
        r.line_items?.[0]?.plant_sloc?.split("/")?.[0] ||
        r.requestor_email?.split("@")?.[0] ||
        "Unassigned";
      if (!map[plant]) map[plant] = [];
      map[plant].push(r);
    });
    // Sort each group by created_date desc
    return Object.entries(map)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([storeKey, items]) => ({ storeKey, items }));
  }, [pendingItems]);

  const toggleSelect = (id) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleStoreSelect = (storeItems) => {
    const storeIds = storeItems.map((r) => r.id);
    const allSelected = storeIds.every((id) => selected.has(id));
    setSelected((prev) => {
      const next = new Set(prev);
      if (allSelected) {
        storeIds.forEach((id) => next.delete(id));
      } else {
        storeIds.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  const toggleCollapse = (storeKey) => {
    setCollapsedStores((prev) => {
      const next = new Set(prev);
      next.has(storeKey) ? next.delete(storeKey) : next.add(storeKey);
      return next;
    });
  };

  const openBulkDialog = (action, storeKey, storeLabel, storeItems) => {
    // If storeKey provided, pre-select that store's items
    if (storeKey) {
      setSelected(new Set(storeItems.map((r) => r.id)));
    }
    if (selected.size === 0 && !storeKey) return;
    setNotes("");
    setRejectionCode("");
    setBulkDialog({ action, storeKey, storeLabel: storeLabel || `${selected.size} request(s)` });
  };

  const handleBulkAction = async () => {
    if (bulkDialog.action === "reject" && !rejectionCode) {
      toast({ title: "Please select an SAP Reason Code", variant: "destructive" });
      return;
    }
    if (bulkDialog.action === "reject" && !notes.trim()) {
      toast({ title: "Rejection reason notes are mandatory", variant: "destructive" });
      return;
    }

    setProcessing(true);
    const levelMap = { l1_review: 1, l2_review: 2, l3_review: 3, l4_review: 4, submitted: 1 };
    const selectedRequests = pendingItems.filter((r) => selected.has(r.id));

    await Promise.all(
      selectedRequests.map(async (r) => {
        const currentLevel = levelMap[r.status] || 1;
        const action = bulkDialog.action === "approve" ? "approved" : "rejected";
        const newStatus = bulkDialog.action === "approve" ? getNextStatus(r.status) : "rejected";

        await base44.entities.ApprovalStep.create({
          request_id: r.id,
          level: currentLevel,
          action,
          actor_name: user?.full_name || user?.email,
          actor_email: user?.email,
          actor_role: userRole,
          notes,
          rejection_code: bulkDialog.action === "reject" ? rejectionCode : undefined,
          timestamp: new Date().toISOString(),
        });

        const updateData = { status: newStatus };
        if (newStatus === "approved" || newStatus === "rejected") {
          updateData.completed_at = new Date().toISOString();
        }
        await base44.entities.Request.update(r.id, updateData);
      })
    );

    queryClient.invalidateQueries({ queryKey: ["requests"] });
    setSelected(new Set());
    setProcessing(false);
    const count = selectedRequests.length;
    setBulkDialog(null);
    toast({
      title: `Bulk ${bulkDialog.action === "approve" ? "Approval" : "Rejection"} Complete`,
      description: `${count} request(s) from ${bulkDialog.storeLabel} have been ${bulkDialog.action === "approve" ? "approved" : "rejected"}.`,
    });
  };

  const selectedCount = selected.size;

  return (
    <div>
      <PageHeader
        title="Pending Actions"
        subtitle={`${pendingItems.length} items awaiting your action — grouped by store`}
        actions={
          canBulkAct && selectedCount > 0 ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground font-medium">{selectedCount} selected</span>
              <Button
                size="sm"
                className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
                onClick={() => openBulkDialog("approve", null, `${selectedCount} selected request(s)`)}
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Approve Selected
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5 border-red-300 text-red-700 hover:bg-red-50"
                onClick={() => openBulkDialog("reject", null, `${selectedCount} selected request(s)`)}
              >
                <XCircle className="w-3.5 h-3.5" /> Reject Selected
              </Button>
            </div>
          ) : null
        }
      />

      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
        </div>
      ) : pendingItems.length === 0 ? (
        <Card className="border">
          <CardContent className="py-16 text-center">
            <ClipboardList className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No pending items in your action basket.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {storeGroups.map(({ storeKey, items }) => {
            const storeSelectedIds = items.map((r) => r.id);
            const allStoreSelected = storeSelectedIds.every((id) => selected.has(id));
            const someStoreSelected = storeSelectedIds.some((id) => selected.has(id));
            const isCollapsed = collapsedStores.has(storeKey);

            return (
              <div key={storeKey} className="border rounded-lg overflow-hidden shadow-sm">
                {/* Store Group Header */}
                <div className="flex items-center justify-between px-4 py-2.5 bg-muted/50 border-b">
                  <div className="flex items-center gap-2.5">
                    {canBulkAct && (
                      <Checkbox
                        checked={allStoreSelected}
                        // indeterminate visual trick via className
                        className={someStoreSelected && !allStoreSelected ? "opacity-60" : ""}
                        onCheckedChange={() => toggleStoreSelect(items)}
                      />
                    )}
                    <button
                      className="flex items-center gap-2 hover:opacity-70 transition-opacity"
                      onClick={() => toggleCollapse(storeKey)}
                    >
                      {isCollapsed ? <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" /> : <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />}
                      <Store className="w-3.5 h-3.5 text-primary" />
                      <span className="text-sm font-semibold font-mono text-primary">{storeKey}</span>
                      <span className="text-xs text-muted-foreground px-1.5 py-0.5 bg-muted rounded-full">{items.length} request{items.length !== 1 ? "s" : ""}</span>
                    </button>
                  </div>
                  {canBulkAct && (
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        className="h-7 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                        onClick={() => openBulkDialog("approve", storeKey, `Store ${storeKey}`, items)}
                      >
                        <CheckCircle2 className="w-3 h-3" /> Approve All
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs gap-1 border-red-300 text-red-700 hover:bg-red-50"
                        onClick={() => openBulkDialog("reject", storeKey, `Store ${storeKey}`, items)}
                      >
                        <XCircle className="w-3 h-3" /> Reject All
                      </Button>
                    </div>
                  )}
                </div>

                {/* Request Rows */}
                {!isCollapsed && (
                  <div className="divide-y">
                    {items.map((r) => {
                      const hoursElapsed = r.submitted_at ? differenceInHours(new Date(), new Date(r.submitted_at)) : 0;
                      const slaWarning = hoursElapsed > 48;
                      const isChecked = selected.has(r.id);

                      return (
                        <div
                          key={r.id}
                          className={`flex items-center gap-3 px-4 py-3 transition-colors ${isChecked ? "bg-primary/5" : "bg-card hover:bg-muted/20"}`}
                        >
                          {canBulkAct && (
                            <Checkbox
                              checked={isChecked}
                              onCheckedChange={() => toggleSelect(r.id)}
                            />
                          )}
                          <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-5 gap-2 items-center">
                            <div>
                              <p className="text-xs text-muted-foreground">Request ID</p>
                              <p className="text-sm font-mono font-semibold text-primary">{r.request_id}</p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">Module</p>
                              <p className="text-sm font-medium">{MODULE_CONFIG[r.module_type]?.label}</p>
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs text-muted-foreground">Title</p>
                              <p className="text-sm truncate">{r.title}</p>
                            </div>
                            <div>
                              <StatusBadge status={r.status} />
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                <Clock className="w-3 h-3" />
                                <span className={slaWarning ? "text-red-600 font-semibold" : ""}>{hoursElapsed}h</span>
                              </div>
                              <Link to={`/request/${r.id}`}>
                                <Button variant="outline" size="sm" className="gap-1 text-xs h-7">
                                  Review <ArrowRight className="w-3 h-3" />
                                </Button>
                              </Link>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Bulk Action Dialog */}
      <Dialog open={!!bulkDialog} onOpenChange={() => { setBulkDialog(null); setNotes(""); setRejectionCode(""); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {bulkDialog?.action === "approve"
                ? `Approve All — ${bulkDialog?.storeLabel}`
                : `Reject All — ${bulkDialog?.storeLabel}`}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {bulkDialog?.action === "reject" && (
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
                Notes {bulkDialog?.action === "reject" && <span className="text-destructive">*</span>}
              </Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={bulkDialog?.action === "reject" ? "Enter mandatory rejection reason..." : "Optional notes applied to all selected requests..."}
                className="mt-1"
              />
            </div>
            {bulkDialog?.action === "approve" && (
              <p className="text-xs text-muted-foreground bg-amber-50 border border-amber-200 rounded p-2">
                ⚠️ This will approve <strong>{selected.size}</strong> request(s) from <strong>{bulkDialog?.storeLabel}</strong> and advance each to the next workflow stage.
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBulkDialog(null)}>Cancel</Button>
            <Button
              onClick={handleBulkAction}
              disabled={processing}
              className={bulkDialog?.action === "approve" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-red-600 hover:bg-red-700"}
            >
              {processing ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : null}
              Confirm {bulkDialog?.action === "approve" ? `Approve ${selected.size}` : `Reject ${selected.size}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}