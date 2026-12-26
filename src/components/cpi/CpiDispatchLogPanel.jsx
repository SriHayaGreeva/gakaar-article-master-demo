import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RefreshCw, Loader2, CheckCircle2, XCircle, Clock, ChevronDown, ChevronRight } from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import { format } from "date-fns";

const STATUS_ICON = {
  success: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />,
  failed: <XCircle className="w-3.5 h-3.5 text-red-600" />,
  pending: <Clock className="w-3.5 h-3.5 text-amber-600" />,
  retrying: <RefreshCw className="w-3.5 h-3.5 text-blue-600 animate-spin" />,
};

const STATUS_STYLE = {
  success: "bg-emerald-50 text-emerald-700 border-emerald-200",
  failed: "bg-red-50 text-red-700 border-red-200",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  retrying: "bg-blue-50 text-blue-700 border-blue-200",
};

export default function CpiDispatchLogPanel() {
  const queryClient = useQueryClient();
  const [expandedId, setExpandedId] = useState(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterSearch, setFilterSearch] = useState("");
  const [retrying, setRetrying] = useState(null);

  const { data: logs = [], isLoading, refetch } = useQuery({
    queryKey: ["cpiDispatchLogs"],
    queryFn: () => base44.entities.CpiDispatchLog.list("-created_date", 100),
    initialData: [],
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.CpiDispatchLog.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["cpiDispatchLogs"] }),
  });

  const handleRetry = async (log) => {
    setRetrying(log.id);
    await new Promise(r => setTimeout(r, 1500)); // simulate
    await updateMutation.mutateAsync({
      id: log.id,
      data: {
        status: "retrying",
        retry_count: (log.retry_count || 0) + 1,
        last_retry_at: new Date().toISOString(),
      },
    });
    setRetrying(null);
    toast({ title: "Retry triggered", description: `${log.request_id} — retry #${(log.retry_count || 0) + 1}` });
  };

  const filtered = logs.filter(l => {
    const matchStatus = filterStatus === "all" || l.status === filterStatus;
    const matchSearch = !filterSearch || l.request_id?.toLowerCase().includes(filterSearch.toLowerCase()) || l.module_type?.toLowerCase().includes(filterSearch.toLowerCase());
    return matchStatus && matchSearch;
  });

  const stats = {
    total: logs.length,
    success: logs.filter(l => l.status === "success").length,
    failed: logs.filter(l => l.status === "failed").length,
    pending: logs.filter(l => l.status === "pending").length,
  };

  return (
    <div className="space-y-4">
      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Total Dispatches", value: stats.total, cls: "text-foreground" },
          { label: "Success", value: stats.success, cls: "text-emerald-700" },
          { label: "Failed", value: stats.failed, cls: "text-red-700" },
          { label: "Pending", value: stats.pending, cls: "text-amber-700" },
        ].map(s => (
          <Card key={s.label} className="border shadow-sm">
            <CardContent className="p-3 text-center">
              <p className={`text-2xl font-bold ${s.cls}`}>{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap items-center">
        <Input value={filterSearch} onChange={e => setFilterSearch(e.target.value)} placeholder="Search Request ID or module..." className="h-8 text-xs w-56" />
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="h-8 text-xs w-32"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="success">Success</SelectItem>
            <SelectItem value="failed">Failed</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="retrying">Retrying</SelectItem>
          </SelectContent>
        </Select>
        <Button size="sm" variant="outline" onClick={() => refetch()} className="h-8 text-xs gap-1">
          <RefreshCw className="w-3 h-3" /> Refresh
        </Button>
        <span className="text-xs text-muted-foreground ml-auto">{filtered.length} records</span>
      </div>

      {/* Log table */}
      <Card className="border shadow-sm">
        {isLoading ? (
          <CardContent className="p-8 text-center text-sm text-muted-foreground">Loading...</CardContent>
        ) : filtered.length === 0 ? (
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            {logs.length === 0 ? "No dispatch records yet. Records appear here after requests are approved and dispatched to SAP CPI." : "No records match your filter."}
          </CardContent>
        ) : (
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b bg-muted/20">
                  <th className="w-6 px-2 py-2"></th>
                  <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Request ID</th>
                  <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Module</th>
                  <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Endpoint</th>
                  <th className="text-left px-3 py-2 font-semibold text-muted-foreground">HTTP</th>
                  <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Dispatched</th>
                  <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Retries</th>
                  <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Status</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(log => (
                  <React.Fragment key={log.id}>
                    <tr className={`border-b hover:bg-muted/10 cursor-pointer ${expandedId === log.id ? "bg-muted/10" : ""}`} onClick={() => setExpandedId(expandedId === log.id ? null : log.id)}>
                      <td className="px-2 py-2 text-center text-muted-foreground">
                        {expandedId === log.id ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                      </td>
                      <td className="px-3 py-2 font-mono font-medium text-primary">{log.request_id || "—"}</td>
                      <td className="px-3 py-2">{log.module_type?.replace(/_/g, " ") || "—"}</td>
                      <td className="px-3 py-2 font-mono text-muted-foreground max-w-[180px] truncate">{log.endpoint_url || "—"}</td>
                      <td className="px-3 py-2">
                        {log.http_status_code ? (
                          <span className={`font-mono font-semibold ${log.http_status_code >= 200 && log.http_status_code < 300 ? "text-emerald-700" : "text-red-700"}`}>
                            {log.http_status_code}
                          </span>
                        ) : "—"}
                      </td>
                      <td className="px-3 py-2 text-muted-foreground">
                        {log.dispatched_at ? format(new Date(log.dispatched_at), "dd MMM HH:mm") : log.created_date ? format(new Date(log.created_date), "dd MMM HH:mm") : "—"}
                      </td>
                      <td className="px-3 py-2 text-center">{log.retry_count || 0}</td>
                      <td className="px-3 py-2">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-medium ${STATUS_STYLE[log.status] || "bg-muted text-muted-foreground"}`}>
                          {STATUS_ICON[log.status]}
                          {log.status}
                        </span>
                      </td>
                      <td className="px-3 py-2" onClick={e => e.stopPropagation()}>
                        {log.status === "failed" && (
                          <Button size="sm" variant="outline" onClick={() => handleRetry(log)} disabled={retrying === log.id} className="h-6 text-[10px] gap-1 px-2">
                            {retrying === log.id ? <Loader2 className="w-2.5 h-2.5 animate-spin" /> : <RefreshCw className="w-2.5 h-2.5" />} Retry
                          </Button>
                        )}
                      </td>
                    </tr>
                    {expandedId === log.id && (
                      <tr className="border-b bg-muted/5">
                        <td colSpan={9} className="px-4 py-3">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                            <div>
                              <p className="font-semibold text-muted-foreground mb-1.5">Payload Sent</p>
                              <pre className="bg-slate-900 text-slate-100 rounded-lg p-3 overflow-x-auto text-[11px] max-h-48">
                                {log.payload_sent ? JSON.stringify(log.payload_sent, null, 2) : "No payload recorded"}
                              </pre>
                            </div>
                            <div>
                              <p className="font-semibold text-muted-foreground mb-1.5">Response</p>
                              <pre className="bg-slate-900 text-slate-100 rounded-lg p-3 overflow-x-auto text-[11px] max-h-48">
                                {log.response_body || log.error_message || "No response recorded"}
                              </pre>
                              {log.dispatched_by_name && (
                                <p className="mt-2 text-muted-foreground">Dispatched by: {log.dispatched_by_name}</p>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}