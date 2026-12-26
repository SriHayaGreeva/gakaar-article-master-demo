import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Save, Send, Loader2 } from "lucide-react";
import { generateRequestId, MODULE_CONFIG } from "@/lib/constants";
import { toast } from "@/components/ui/use-toast";
import PageHeader from "./PageHeader";

export default function RequestFormWrapper({ moduleType, title, subtitle, children, lineItems, movementSubtype }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [requestTitle, setRequestTitle] = useState("");
  const [justification, setJustification] = useState("");
  const [saving, setSaving] = useState(false);

  const { data: user } = useQuery({
    queryKey: ["currentUser"],
    queryFn: () => base44.auth.me(),
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Request.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["requests"] });
    },
  });

  const handleSave = async (submitAfterSave = false) => {
    if (!requestTitle.trim()) {
      toast({ title: "Validation Error", description: "Request title is required.", variant: "destructive" });
      return;
    }

    // Filter out empty line items
    const filledItems = lineItems.filter((item) => {
      return Object.values(item).some((v) => v !== "" && v !== null && v !== undefined);
    });

    if (filledItems.length === 0) {
      toast({ title: "Validation Error", description: "At least one line item must be filled.", variant: "destructive" });
      return;
    }

    setSaving(true);
    const prefix = MODULE_CONFIG[moduleType]?.prefix || "REQ";
    const data = {
      request_id: generateRequestId(prefix),
      module_type: moduleType,
      title: requestTitle,
      justification,
      status: submitAfterSave ? "submitted" : "draft",
      version: 1,
      line_items: filledItems,
      submitted_at: submitAfterSave ? new Date().toISOString() : undefined,
      requestor_name: user?.full_name || user?.email || "Unknown",
      requestor_email: user?.email || "",
      ...(movementSubtype ? { movement_subtype: movementSubtype } : {}),
    };

    const created = await createMutation.mutateAsync(data);

    // Log submission as Level 0 audit step
    if (submitAfterSave) {
      await base44.entities.ApprovalStep.create({
        request_id: created.id,
        level: 0,
        action: "approved",
        actor_name: user?.full_name || user?.email || "Unknown",
        actor_email: user?.email || "",
        actor_role: user?.role || "requestor",
        notes: `Request submitted — ${filledItems.length} line item(s)`,
        timestamp: new Date().toISOString(),
      });
    }

    setSaving(false);

    toast({
      title: submitAfterSave ? "Request Submitted" : "Draft Saved",
      description: `${data.request_id} has been ${submitAfterSave ? "submitted for approval" : "saved as draft"}.`,
    });

    navigate(`/request/${created.id}`);
  };

  return (
    <div>
      <PageHeader title={title} subtitle={subtitle} />

      {/* Header Fields */}
      <Card className="border shadow-sm mb-4">
        <CardHeader className="py-3 px-4 border-b bg-muted/30">
          <CardTitle className="text-sm font-semibold">Request Details</CardTitle>
        </CardHeader>
        <CardContent className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Request Title <span className="text-destructive">*</span></Label>
            <Input
              value={requestTitle}
              onChange={(e) => setRequestTitle(e.target.value)}
              placeholder="Enter a descriptive title..."
              className="h-9 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Business Justification / Remarks</Label>
            <Textarea
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
              placeholder="Enter justification..."
              className="text-sm min-h-[36px] h-9 resize-none"
            />
          </div>
        </CardContent>
      </Card>

      {/* Grid Content */}
      <Card className="border shadow-sm mb-4">
        <CardHeader className="py-3 px-4 border-b bg-muted/30">
          <CardTitle className="text-sm font-semibold">Line Items (min. 10 rows)</CardTitle>
        </CardHeader>
        <CardContent className="p-0">{children}</CardContent>
      </Card>

      {/* Actions */}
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