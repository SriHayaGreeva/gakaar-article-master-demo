import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Download, Search, Filter, ArrowRightLeft } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import StatusBadge from "@/components/shared/StatusBadge";
import { MODULE_CONFIG, STATUS_CONFIG } from "@/lib/constants";
import { format, differenceInHours } from "date-fns";

export default function MasterLog() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [requestorFilter, setRequestorFilter] = useState("all");

  const { data: requests = [], isLoading } = useQuery({
    queryKey: ["allRequests"],
    queryFn: () => base44.entities.Request.list("-created_date", 500),
  });

  // Build unique requestor list for filter
  const requestorOptions = [...new Set(requests.map((r) => r.requestor_name).filter(Boolean))].sort();

  const filtered = requests.filter((r) => {
    const matchSearch =
      !search ||
      r.request_id?.toLowerCase().includes(search.toLowerCase()) ||
      r.title?.toLowerCase().includes(search.toLowerCase()) ||
      r.requestor_name?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || r.status === statusFilter;
    const matchModule = moduleFilter === "all" || r.module_type === moduleFilter;
    const matchRequestor = requestorFilter === "all" || r.requestor_name === requestorFilter;
    return matchSearch && matchStatus && matchModule && matchRequestor;
  });

  const handleExportCSV = () => {
    const headers = ["Request ID", "Module", "Title", "Requestor", "Status", "Created", "SLA (hrs)"];
    const rows = filtered.map((r) => [
      r.request_id,
      MODULE_CONFIG[r.module_type]?.label || r.module_type,
      r.title,
      r.requestor_name,
      STATUS_CONFIG[r.status]?.label || r.status,
      r.created_date ? format(new Date(r.created_date), "yyyy-MM-dd HH:mm") : "",
      r.submitted_at ? differenceInHours(new Date(), new Date(r.submitted_at)) : "",
    ]);

    const csv = [headers.join(","), ...rows.map((r) => r.map((c) => `"${c || ""}"`).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `master-log-${format(new Date(), "yyyyMMdd")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportM4 = () => {
    const m4 = requests.filter((r) => r.module_type === "movement_posting");
    if (m4.length === 0) return;

    const subTypeLabel = { scrap_551: "Scrap (551)", cost_center_201: "Cost Centre (201)", fg_receipt_101: "FG Receipt (101)" };
    const headers = ["Request ID", "Movement Sub-Type", "Title", "Requestor", "Email", "Status", "Version", "Submitted", "Completed", "SLA (hrs)", "Line Items (JSON)"];
    const rows = m4.map((r) => [
      r.request_id || "",
      subTypeLabel[r.movement_subtype] || r.movement_subtype || "",
      r.title || "",
      r.requestor_name || "",
      r.requestor_email || "",
      STATUS_CONFIG[r.status]?.label || r.status || "",
      r.version || 1,
      r.submitted_at ? format(new Date(r.submitted_at), "yyyy-MM-dd HH:mm") : "",
      r.completed_at ? format(new Date(r.completed_at), "yyyy-MM-dd HH:mm") : "",
      r.submitted_at ? differenceInHours(new Date(), new Date(r.submitted_at)) : "",
      r.line_items ? JSON.stringify(r.line_items) : "",
    ]);

    const csv = [headers.join(","), ...rows.map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `M4-MovementPostings-${format(new Date(), "yyyyMMdd")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <PageHeader
        title="Admin Master Log"
        subtitle="Global visibility across all requests and modules"
        actions={
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={handleExportM4} className="gap-1.5">
              <ArrowRightLeft className="w-3.5 h-3.5" /> Export M4 Movements
            </Button>
            <Button size="sm" variant="outline" onClick={handleExportCSV} className="gap-1.5">
              <Download className="w-3.5 h-3.5" /> Export All CSV
            </Button>
          </div>
        }
      />

      {/* Filters */}
      <Card className="border shadow-sm mb-4">
        <CardContent className="p-3 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <Input
              placeholder="Search by ID, title, or requestor..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-8 text-sm"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-8 w-36 text-xs">
              <Filter className="w-3 h-3 mr-1" />
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">All Statuses</SelectItem>
              {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                <SelectItem key={k} value={k} className="text-xs">{v.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={moduleFilter} onValueChange={setModuleFilter}>
            <SelectTrigger className="h-8 w-40 text-xs">
              <Filter className="w-3 h-3 mr-1" />
              <SelectValue placeholder="Module" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">All Modules</SelectItem>
              {Object.entries(MODULE_CONFIG).map(([k, v]) => (
                <SelectItem key={k} value={k} className="text-xs">{v.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={requestorFilter} onValueChange={setRequestorFilter}>
            <SelectTrigger className="h-8 w-40 text-xs">
              <Filter className="w-3 h-3 mr-1" />
              <SelectValue placeholder="Requestor" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">All Requestors</SelectItem>
              {requestorOptions.map((name) => (
                <SelectItem key={name} value={name} className="text-xs">{name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="border shadow-sm">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b bg-muted/40">
                <th className="text-left px-4 py-2.5 font-semibold text-muted-foreground">Request ID</th>
                <th className="text-left px-4 py-2.5 font-semibold text-muted-foreground">Module</th>
                <th className="text-left px-4 py-2.5 font-semibold text-muted-foreground">Title</th>
                <th className="text-left px-4 py-2.5 font-semibold text-muted-foreground">Requestor</th>
                <th className="text-left px-4 py-2.5 font-semibold text-muted-foreground">Created</th>
                <th className="text-left px-4 py-2.5 font-semibold text-muted-foreground">Status</th>
                <th className="text-left px-4 py-2.5 font-semibold text-muted-foreground">SLA</th>
                <th className="text-left px-4 py-2.5 font-semibold text-muted-foreground">Ver.</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={8} className="text-center py-10 text-muted-foreground">Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-10 text-muted-foreground">No records found.</td></tr>
              ) : (
                filtered.map((r) => {
                  const slaH = r.submitted_at ? differenceInHours(new Date(), new Date(r.submitted_at)) : null;
                  return (
                    <tr key={r.id} className="border-b hover:bg-muted/10 transition-colors">
                      <td className="px-4 py-2.5 font-mono font-medium text-primary">
                        <Link to={`/request/${r.id}`} className="hover:underline">{r.request_id}</Link>
                      </td>
                      <td className="px-4 py-2.5">{MODULE_CONFIG[r.module_type]?.label}</td>
                      <td className="px-4 py-2.5 max-w-[200px] truncate">{r.title}</td>
                      <td className="px-4 py-2.5">{r.requestor_name || "—"}</td>
                      <td className="px-4 py-2.5 text-muted-foreground">
                        {r.created_date ? format(new Date(r.created_date), "dd MMM yyyy") : "—"}
                      </td>
                      <td className="px-4 py-2.5"><StatusBadge status={r.status} /></td>
                      <td className="px-4 py-2.5">
                        {slaH !== null ? (
                          <span className={slaH > 48 ? "text-red-600 font-semibold" : "text-muted-foreground"}>
                            {slaH}h
                          </span>
                        ) : "—"}
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground">v{r.version || 1}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}