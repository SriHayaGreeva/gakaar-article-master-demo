import React from "react";
import { Link, useLocation } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import {
  PackagePlus,
  Pencil,
  ShieldBan,
  ArrowRightLeft,
  LayoutDashboard,
  ClipboardList,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Database,
  BarChart2,
  DollarSign,
  Tag,
  ShoppingCart,
  Percent,
  Plug,
  GitBranch,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

const NAV_ITEMS = [
  { section: "Overview" },
  { path: "/", icon: LayoutDashboard, label: "Dashboard" },
  { path: "/pending-actions", icon: ClipboardList, label: "Pending Actions" },
  { section: "Modules" },
  { path: "/module/new-article", icon: PackagePlus, label: "M1 — New Article" },
  { path: "/module/amend-article", icon: Pencil, label: "M2 — Amend Article" },
  { path: "/module/block-article", icon: ShieldBan, label: "M3 — Block Article" },
  { path: "/module/movement-posting", icon: ArrowRightLeft, label: "M4 — Movements" },
  { path: "/module/price-update", icon: DollarSign, label: "M5 — Price Update" },
  { path: "/module/promotion", icon: Tag, label: "M6 — Promotions" },
  { section: "ECom" },
  { path: "/module/ecom-price-update", icon: ShoppingCart, label: "M7 — ECom Price Update" },
  { path: "/module/ecom-promotion", icon: Percent, label: "M8 — ECom Promotions" },
  { section: "Administration" },
  { path: "/admin/master-log", icon: Database, label: "Master Log" },
  { path: "/admin/analytics", icon: BarChart2, label: "Analytics" },
  { path: "/admin/cpi", icon: Plug, label: "SAP CPI Integration" },
  { path: "/admin/settings", icon: Settings, label: "Admin Settings" },
  { path: "/flow-document", icon: GitBranch, label: "Flow Document" },
  { path: "/value-document", icon: TrendingUp, label: "Value Proposition" },
];

export default function Sidebar({ collapsed, onToggle }) {
  const location = useLocation();

  const handleLogout = () => {
    base44.auth.logout("/login");
  };

  return (
    <TooltipProvider delayDuration={0}>
      <aside
        className={cn(
          "fixed top-0 left-0 h-screen z-40 flex flex-col transition-all duration-300 ease-in-out",
          "bg-sidebar text-sidebar-foreground border-r border-sidebar-border",
          collapsed ? "w-16" : "w-60"
        )}
      >
        {/* Header */}
        <div className="h-14 flex items-center justify-between px-3 border-b border-sidebar-border shrink-0">
          {!collapsed && (
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded bg-sidebar-primary flex items-center justify-center shrink-0">
                <Database className="w-4 h-4 text-sidebar-primary-foreground" />
              </div>
              <span className="font-semibold text-sm truncate text-sidebar-foreground">
                GAKAAR
              </span>
            </div>
          )}
          {collapsed && (
            <div className="w-7 h-7 rounded bg-sidebar-primary flex items-center justify-center mx-auto">
              <Database className="w-4 h-4 text-sidebar-primary-foreground" />
            </div>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggle}
            className="h-7 w-7 text-sidebar-foreground hover:bg-sidebar-accent shrink-0"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </Button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-2 px-2 space-y-0.5">
          {NAV_ITEMS.map((item, idx) => {
            if (item.section) {
              if (collapsed) return <Separator key={idx} className="my-2 bg-sidebar-border" />;
              return (
                <p
                  key={idx}
                  className="text-[10px] font-semibold uppercase tracking-wider text-sidebar-foreground/40 px-2 pt-4 pb-1"
                >
                  {item.section}
                </p>
              );
            }

            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            const linkContent = (
              <Link
                to={item.path}
                className={cn(
                  "flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm font-medium transition-colors",
                  isActive
                    ? "bg-sidebar-primary text-sidebar-primary-foreground"
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );

            if (collapsed) {
              return (
                <Tooltip key={idx}>
                  <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
                  <TooltipContent side="right" className="font-medium">
                    {item.label}
                  </TooltipContent>
                </Tooltip>
              );
            }

            return <div key={idx}>{linkContent}</div>;
          })}
        </nav>

        {/* Logout */}
        <div className="p-2 border-t border-sidebar-border shrink-0">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={handleLogout}
                className={cn(
                  "flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm font-medium w-full",
                  "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
                )}
              >
                <LogOut className="w-4 h-4 shrink-0" />
                {!collapsed && <span>Logout</span>}
              </button>
            </TooltipTrigger>
            {collapsed && (
              <TooltipContent side="right">Logout</TooltipContent>
            )}
          </Tooltip>
        </div>
      </aside>
    </TooltipProvider>
  );
}