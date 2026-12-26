import React from "react";
import { format } from "date-fns";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { ROLE_LABELS } from "@/lib/constants";

export default function AuditTrail({ steps, requestId }) {
  const handleDownload = () => {
    const headers = ["Date/Time", "User", "Email", "Role", "Level", "Action", "SAP Code", "Notes"];
    const rows = steps.map((s) => [
      s.timestamp ? format(new Date(s.timestamp), "dd MMM yyyy HH:mm") : "",
      s.actor_name || s.actor_email || "",
      s.actor_email || "",
      ROLE_LABELS[s.actor_role] || s.actor_role || "",
      s.level ?? "",
      s.action || "",
      s.rejection_code || "",
      (s.notes || "").replace(/,/g, ";"),
    ]);
    const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `audit-trail-${requestId || "request"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!steps || steps.length === 0) {
    return (
      <div className="text-sm text-muted-foreground text-center py-8">
        No approval actions recorded yet.
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-end px-4 py-2 border-b bg-muted/10">
        <Button size="sm" variant="outline" className="gap-1.5 text-xs" onClick={handleDownload}>
          <Download className="w-3.5 h-3.5" />
          Download History
        </Button>
      </div>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="text-xs font-semibold w-40">Date / Time</TableHead>
              <TableHead className="text-xs font-semibold">User</TableHead>
              <TableHead className="text-xs font-semibold">Role</TableHead>
              <TableHead className="text-xs font-semibold">Level</TableHead>
              <TableHead className="text-xs font-semibold">Action</TableHead>
              <TableHead className="text-xs font-semibold">SAP Code</TableHead>
              <TableHead className="text-xs font-semibold">Notes</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {steps.map((step, idx) => (
              <TableRow key={idx} className="text-xs">
                <TableCell className="font-mono text-muted-foreground">
                  {step.timestamp ? format(new Date(step.timestamp), "dd MMM yyyy, HH:mm") : "—"}
                </TableCell>
                <TableCell className="font-medium">{step.actor_name || step.actor_email || "—"}</TableCell>
                <TableCell>{ROLE_LABELS[step.actor_role] || step.actor_role || "—"}</TableCell>
                <TableCell className="font-mono">{step.level === 0 ? "Resubmit" : `L${step.level}`}</TableCell>
                <TableCell>
                  <span className={
                    step.action === "approved" ? "text-emerald-600 font-semibold" :
                    step.action === "rejected" ? "text-red-600 font-semibold" :
                    step.action === "cancelled_approval" ? "text-violet-600 font-semibold" :
                    "text-yellow-600 font-semibold"
                  }>
                    {step.action === "approved" ? "Approved" :
                     step.action === "rejected" ? "Rejected" :
                     step.action === "cancelled_approval" ? "Approval Cancelled" :
                     "Sent Back"}
                  </span>
                </TableCell>
                <TableCell className="font-mono text-red-600">{step.rejection_code || "—"}</TableCell>
                <TableCell className="max-w-xs">{step.notes || "—"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}