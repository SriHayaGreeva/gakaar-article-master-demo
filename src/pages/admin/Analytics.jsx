import React, { useState, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Download, Printer, TrendingUp, AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import { MODULE_CONFIG } from "@/lib/constants";
import { format, subDays, isAfter } from "date-fns";
import { SAP_REJECTION_CODES } from "@/lib/constants";

const DATE_RANGES = [
  { value: "7", label: "Last 7 Days" },
  { value: "30", label: "Last 30 Days" },
  { value: "90", label: "Last 90 Days" },
  { value: "365", label: "Last 12 Months" },
  { value: "all", label: "All Time" },
];

const HEAT_COLORS = ["#f0fdf4", "#bbf7d0", "#86efac", "#4ade80", "#22c55e", "#16a34a", "#15803d", "#166534"];

export default function Analytics() {
  const [dateRange, setDateRange] = useState("30");
  const [moduleFilter, setModuleFilter] = useState("all");

  const { data: requests = [] } = useQuery({
    queryKey: ["allRequestsAnalytics"],
    queryFn: () => base44.entities.Request.list("-created_date", 2000),
  });

  const { data: approvalSteps = [] } = useQuery({
    queryKey: ["allApprovalStepsAnalytics"],
    queryFn: () => base44.entities.ApprovalStep.list("-created_date", 5000),
  });

  const cutoff = dateRange === "all" ? null : subDays(new Date(), parseInt(dateRange));

  const filtered = useMemo(() => {
    return requests.filter((r) => {
      const inRange = !cutoff || (r.created_date && isAfter(new Date(r.created_date), cutoff));
      const inModule = moduleFilter === "all" || r.module_type === moduleFilter;
      return inRange && inModule;
    });
  }, [requests, cutoff, moduleFilter]);

  // Volume by store/plant
  const storeVolume = useMemo(() => {
    const map = {};
    filtered.forEach((r) => {
      const plant = r.line_items?.[0]?.plant || r.line_items?.[0]?.plant_sloc?.split("/")?.[0] || "Unknown";
      if (!map[plant]) map[plant] = { plant, submitted: 0, approved: 0, rejected: 0 };
      map[plant].submitted++;
      if (r.status === "approved") map[plant].approved++;
      if (r.status === "rejected") map[plant].rejected++;
    });
    return Object.values(map).sort((a, b) => b.submitted - a.submitted).slice(0, 20);
  }, [filtered]);

  // Rejection heatmap data (rejection rate per store)
  const heatmapData = useMemo(() => {
    return storeVolume
      .filter((s) => s.submitted > 0)
      .map((s) => ({
        ...s,
        rate: Math.round((s.rejected / s.submitted) * 100),
      }))
      .sort((a, b) => b.rate - a.rate);
  }, [storeVolume]);

  // Pareto of rejection reason codes
  const rejectionSteps = useMemo(() => {
    const ids = new Set(filtered.filter((r) => r.status === "rejected").map((r) => r.id));
    return approvalSteps.filter((s) => s.action === "rejected" && ids.has(s.request_id));
  }, [approvalSteps, filtered]);

  const paretoData = useMemo(() => {
    const map = {};
    rejectionSteps.forEach((s) => {
      const code = s.rejection_code || "UNSPECIFIED";
      const label = SAP_REJECTION_CODES.find((c) => c.value === code)?.label || code;
      if (!map[code]) map[code] = { code, label, count: 0 };
      map[code].count++;
    });
    return Object.values(map).sort((a, b) => b.count - a.count);
  }, [rejectionSteps]);

  // Summary KPIs
  const kpis = useMemo(() => {
    const total = filtered.length;
    const approved = filtered.filter((r) => r.status === "approved").length;
    const rejected = filtered.filter((r) => r.status === "rejected").length;
    const pending = filtered.filter((r) => !["approved", "rejected", "draft"].includes(r.status)).length;
    return { total, approved, rejected, pending };
  }, [filtered]);

  const handleExportExcel = () => {
    // Store volume CSV
    const headers = ["Plant/Store", "Submitted", "Approved", "Rejected", "Rejection Rate %"];
    const rows = heatmapData.map((s) => [s.plant, s.submitted, s.approved, s.rejected, s.rate]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `analytics-store-report-${format(new Date(), "yyyyMMdd")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => window.print();

  return (
    <div className="print:p-4">
      <PageHeader
        title="Analytics & Reporting"
        subtitle="Executive overview — rejection patterns, store performance, SLA metrics"
        actions={
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={handleExportExcel} className="gap-1.5">
              <Download className="w-3.5 h-3.5" /> Export Excel
            </Button>
            <Button size="sm" variant="outline" onClick={handlePrint} className="gap-1.5">
              <Printer className="w-3.5 h-3.5" /> Print PDF
            </Button>
          </div>
        }
      />

      {/* Filters */}
      <div className="flex gap-3 mb-5 flex-wrap">
        <Select value={dateRange} onValueChange={setDateRange}>
          <SelectTrigger className="h-8 w-40 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            {DATE_RANGES.map((d) => (
              <SelectItem key={d.value} value={d.value} className="text-xs">{d.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={moduleFilter} onValueChange={setModuleFilter}>
          <SelectTrigger className="h-8 w-44 text-xs"><SelectValue placeholder="All Modules" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all" className="text-xs">All Modules</SelectItem>
            {Object.entries(MODULE_CONFIG).map(([k, v]) => (
              <SelectItem key={k} value={k} className="text-xs">{v.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <KpiCard label="Total Requests" value={kpis.total} icon={<TrendingUp className="w-4 h-4 text-primary" />} color="text-primary" />
        <KpiCard label="Approved" value={kpis.approved} icon={<CheckCircle2 className="w-4 h-4 text-emerald-600" />} color="text-emerald-600" />
        <KpiCard label="Rejected" value={kpis.rejected} icon={<XCircle className="w-4 h-4 text-red-600" />} color="text-red-600" />
        <KpiCard label="In Progress" value={kpis.pending} icon={<AlertTriangle className="w-4 h-4 text-amber-500" />} color="text-amber-500" />
      </div>

      {/* Volume by Store */}
      <Card className="border shadow-sm mb-5">
        <CardHeader className="py-3 px-4 border-b bg-muted/30">
          <CardTitle className="text-sm font-semibold">Request Volume by Store / Plant</CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          {storeVolume.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No data for selected period.</p>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={storeVolume} margin={{ top: 4, right: 8, left: 0, bottom: 24 }}>
                <XAxis dataKey="plant" tick={{ fontSize: 10 }} angle={-35} textAnchor="end" interval={0} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip contentStyle={{ fontSize: 11 }} />
                <Bar dataKey="submitted" name="Submitted" fill="hsl(var(--primary))" radius={[2, 2, 0, 0]} />
                <Bar dataKey="approved" name="Approved" fill="hsl(var(--success))" radius={[2, 2, 0, 0]} />
                <Bar dataKey="rejected" name="Rejected" fill="hsl(var(--destructive))" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Rejection Heatmap Table + Pareto */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-5">
        {/* Heatmap */}
        <Card className="border shadow-sm">
          <CardHeader className="py-3 px-4 border-b bg-muted/30">
            <CardTitle className="text-sm font-semibold">Store Rejection Rate Heatmap</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto custom-scrollbar max-h-72 overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="sticky top-0">
                  <tr className="border-b bg-muted/40">
                    <th className="text-left px-3 py-2 font-semibold">Plant</th>
                    <th className="text-right px-3 py-2 font-semibold">Submitted</th>
                    <th className="text-right px-3 py-2 font-semibold">Rejected</th>
                    <th className="text-right px-3 py-2 font-semibold">Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {heatmapData.length === 0 ? (
                    <tr><td colSpan={4} className="text-center py-6 text-muted-foreground">No rejection data.</td></tr>
                  ) : heatmapData.map((s) => {
                    const intensity = Math.min(7, Math.floor(s.rate / 15));
                    return (
                      <tr key={s.plant} className="border-b">
                        <td className="px-3 py-1.5 font-mono font-medium">{s.plant}</td>
                        <td className="px-3 py-1.5 text-right">{s.submitted}</td>
                        <td className="px-3 py-1.5 text-right text-red-600">{s.rejected}</td>
                        <td className="px-3 py-1.5 text-right">
                          <span
                            className="px-2 py-0.5 rounded font-semibold"
                            style={{
                              background: s.rate === 0 ? "#f0fdf4" : s.rate < 20 ? "#bbf7d0" : s.rate < 40 ? "#fef9c3" : s.rate < 60 ? "#fed7aa" : "#fecaca",
                              color: s.rate === 0 ? "#166534" : s.rate < 20 ? "#15803d" : s.rate < 40 ? "#854d0e" : s.rate < 60 ? "#9a3412" : "#991b1b",
                            }}
                          >
                            {s.rate}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Pareto Chart */}
        <Card className="border shadow-sm">
          <CardHeader className="py-3 px-4 border-b bg-muted/30">
            <CardTitle className="text-sm font-semibold">Pareto — Top Rejection Reason Codes</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            {paretoData.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No rejection reasons recorded yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={paretoData} layout="vertical" margin={{ left: 8, right: 16, top: 4, bottom: 4 }}>
                  <XAxis type="number" tick={{ fontSize: 10 }} />
                  <YAxis type="category" dataKey="code" tick={{ fontSize: 10 }} width={70} />
                  <Tooltip
                    contentStyle={{ fontSize: 11 }}
                    formatter={(val, name, props) => [val, props.payload.label]}
                  />
                  <Bar dataKey="count" name="Count" radius={[0, 2, 2, 0]}>
                    {paretoData.map((_, i) => (
                      <Cell key={i} fill={i === 0 ? "#dc2626" : i === 1 ? "#ea580c" : i === 2 ? "#d97706" : "hsl(var(--primary))"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Rejection Detail Table */}
      <Card className="border shadow-sm">
        <CardHeader className="py-3 px-4 border-b bg-muted/30">
          <CardTitle className="text-sm font-semibold">Rejection Log</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto custom-scrollbar max-h-72 overflow-y-auto">
            <table className="w-full text-xs">
              <thead className="sticky top-0">
                <tr className="border-b bg-muted/40">
                  <th className="text-left px-3 py-2 font-semibold">Request ID</th>
                  <th className="text-left px-3 py-2 font-semibold">Module</th>
                  <th className="text-left px-3 py-2 font-semibold">Reason Code</th>
                  <th className="text-left px-3 py-2 font-semibold">Notes</th>
                  <th className="text-left px-3 py-2 font-semibold">Approver</th>
                  <th className="text-left px-3 py-2 font-semibold">Date</th>
                </tr>
              </thead>
              <tbody>
                {rejectionSteps.length === 0 ? (
                  <tr><td colSpan={6} className="text-center py-6 text-muted-foreground">No rejections in selected period.</td></tr>
                ) : rejectionSteps.slice(0, 100).map((s) => {
                  const req = requests.find((r) => r.id === s.request_id);
                  return (
                    <tr key={s.id} className="border-b hover:bg-muted/10">
                      <td className="px-3 py-1.5 font-mono text-primary">{req?.request_id || s.request_id}</td>
                      <td className="px-3 py-1.5">{MODULE_CONFIG[req?.module_type]?.label || "—"}</td>
                      <td className="px-3 py-1.5">
                        <span className="px-1.5 py-0.5 bg-red-50 text-red-700 rounded font-mono text-[10px]">
                          {s.rejection_code || "—"}
                        </span>
                      </td>
                      <td className="px-3 py-1.5 max-w-[200px] truncate text-muted-foreground">{s.notes || "—"}</td>
                      <td className="px-3 py-1.5">{s.actor_name || s.actor_email || "—"}</td>
                      <td className="px-3 py-1.5 text-muted-foreground">
                        {s.timestamp ? format(new Date(s.timestamp), "dd MMM yyyy") : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function KpiCard({ label, value, icon, color }) {
  return (
    <Card className="border shadow-sm">
      <CardContent className="p-4 flex items-center gap-3">
        <div className="p-2 rounded-lg bg-muted">{icon}</div>
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className={`text-2xl font-bold ${color}`}>{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}