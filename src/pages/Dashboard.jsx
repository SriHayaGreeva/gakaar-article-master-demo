import React from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  PackagePlus,
  Pencil,
  ShieldBan,
  ArrowRightLeft,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ArrowRight,
} from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import StatusBadge from "@/components/shared/StatusBadge";
import { MODULE_CONFIG } from "@/lib/constants";
import { format, differenceInHours } from "date-fns";

const MODULE_ICONS = {
  new_article: PackagePlus,
  amend_article: Pencil,
  block_article: ShieldBan,
  movement_posting: ArrowRightLeft,
};

export default function Dashboard() {
  const { data: user } = useQuery({
    queryKey: ["currentUser"],
    queryFn: () => base44.auth.me(),
  });

  const { data: requests = [], isLoading } = useQuery({
    queryKey: ["requests"],
    queryFn: () => base44.entities.Request.list("-created_date", 200),
  });

  const myRequests = requests.filter((r) => r.created_by_id === user?.id);
  const recentAll = requests.slice(0, 10);

  const stats = {
    total: myRequests.length,
    pending: myRequests.filter((r) =>
      ["submitted", "l1_review", "l2_review", "l3_review", "l4_review"].includes(r.status)
    ).length,
    approved: myRequests.filter((r) => r.status === "approved").length,
    rejected: myRequests.filter((r) => r.status === "rejected").length,
  };

  const statCards = [
    { label: "My Total Requests", value: stats.total, icon: Clock, iconColor: "text-primary", bgColor: "bg-primary/5" },
    { label: "Pending Review", value: stats.pending, icon: AlertCircle, iconColor: "text-amber-600", bgColor: "bg-amber-50" },
    { label: "Approved", value: stats.approved, icon: CheckCircle2, iconColor: "text-emerald-600", bgColor: "bg-emerald-50" },
    { label: "Rejected", value: stats.rejected, icon: XCircle, iconColor: "text-red-600", bgColor: "bg-red-50" },
  ];

  return (
    <div>
      <PageHeader
        title="GAKAAR Dashboard"
        subtitle="SAP S/4HANA IS-R Article Master Data Management — ART / BLK / MDC / MVG Workflows"
        actions={
          <Link to="/module/new-article">
            <Button size="sm" className="gap-1.5">
              <PackagePlus className="w-4 h-4" />
              New Request
            </Button>
          </Link>
        }
      />

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {statCards.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label} className="border shadow-sm">
              <CardContent className="p-4 flex items-center gap-4">
                <div className={`w-10 h-10 rounded-lg ${s.bgColor} flex items-center justify-center shrink-0`}>
                  <Icon className={`w-5 h-5 ${s.iconColor}`} />
                </div>
                <div>
                  <p className="text-2xl font-bold">{isLoading ? "—" : s.value}</p>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Quick Module Access */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {[
          { path: "/module/new-article", key: "new_article" },
          { path: "/module/amend-article", key: "amend_article" },
          { path: "/module/block-article", key: "block_article" },
          { path: "/module/movement-posting", key: "movement_posting" },
        ].map((m) => {
          const Icon = MODULE_ICONS[m.key];
          const conf = MODULE_CONFIG[m.key];
          return (
            <Link key={m.key} to={m.path}>
              <Card className="border hover:border-primary/40 hover:shadow-md transition-all cursor-pointer group">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-md bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                    <Icon className="w-4 h-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{conf.label}</p>
                    <p className="text-[11px] text-muted-foreground font-mono">{conf.prefix}-2026-XXXXX</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Requests Workspace */}
      <Tabs defaultValue="my">
        <TabsList className="mb-3">
          <TabsTrigger value="my">My Requests</TabsTrigger>
          <TabsTrigger value="all">All Recent</TabsTrigger>
        </TabsList>

        <TabsContent value="my">
          <RequestTable rows={myRequests.slice(0, 15)} isLoading={isLoading} emptyMsg="You have no requests yet. Use a module above to create your first request." />
        </TabsContent>

        <TabsContent value="all">
          <div className="flex justify-end mb-2">
            <Link to="/admin/master-log">
              <Button variant="ghost" size="sm" className="gap-1 text-xs">
                View Full Log <ArrowRight className="w-3 h-3" />
              </Button>
            </Link>
          </div>
          <RequestTable rows={recentAll} isLoading={isLoading} emptyMsg="No requests found." />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function RequestTable({ rows, isLoading, emptyMsg }) {
  return (
    <Card className="border shadow-sm">
      <div className="overflow-x-auto custom-scrollbar">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b bg-muted/20">
              <th className="text-left px-4 py-2 font-semibold text-muted-foreground">Request ID</th>
              <th className="text-left px-4 py-2 font-semibold text-muted-foreground">Module</th>
              <th className="text-left px-4 py-2 font-semibold text-muted-foreground">Title</th>
              <th className="text-left px-4 py-2 font-semibold text-muted-foreground">Requestor</th>
              <th className="text-left px-4 py-2 font-semibold text-muted-foreground">Date</th>
              <th className="text-left px-4 py-2 font-semibold text-muted-foreground">SLA</th>
              <th className="text-left px-4 py-2 font-semibold text-muted-foreground">Status</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={7} className="text-center py-8 text-muted-foreground">Loading...</td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-8 text-muted-foreground">{emptyMsg}</td>
              </tr>
            ) : (
              rows.map((r) => {
                const slaH = r.submitted_at ? differenceInHours(new Date(), new Date(r.submitted_at)) : null;
                const slaWarn = slaH !== null && slaH > 48;
                return (
                  <tr key={r.id} className="border-b hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-2.5 font-mono font-medium text-primary">
                      <Link to={`/request/${r.id}`} className="hover:underline">{r.request_id || "—"}</Link>
                    </td>
                    <td className="px-4 py-2.5">{MODULE_CONFIG[r.module_type]?.label || r.module_type}</td>
                    <td className="px-4 py-2.5 max-w-[180px] truncate">{r.title}</td>
                    <td className="px-4 py-2.5">{r.requestor_name || "—"}</td>
                    <td className="px-4 py-2.5 text-muted-foreground">
                      {r.created_date ? format(new Date(r.created_date), "dd MMM yyyy") : "—"}
                    </td>
                    <td className="px-4 py-2.5">
                      {slaH !== null ? (
                        <span className={slaWarn ? "text-red-600 font-semibold" : "text-muted-foreground"}>
                          {slaH}h
                        </span>
                      ) : "—"}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={r.status} />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}