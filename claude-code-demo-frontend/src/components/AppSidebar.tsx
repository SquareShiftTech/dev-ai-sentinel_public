import { useState } from "react";
import { NavLink } from "react-router-dom";
import { Activity, Brain, BarChart3, Sparkles, Bell, ChevronLeft, ChevronRight } from "lucide-react";

const mainNavItems = [
  { to: "/trace-intelligence", icon: Brain, label: "Trace Investigators" },
  { to: "/ai-intelligence", icon: Sparkles, label: "Cost Breakdown" },
  { to: "/ai-monitoring", icon: BarChart3, label: "AI Monitoring" },
];

const notificationsNavItem = { to: "/notifications", icon: Bell, label: "Notifications" };

const SIDEBAR_WIDTH_EXPANDED = 260;
const SIDEBAR_WIDTH_COLLAPSED = 72;

export interface AppSidebarProps {
  collapsed: boolean;
  onCollapsedChange: (collapsed: boolean) => void;
}

export function AppSidebar({ collapsed, onCollapsedChange }: AppSidebarProps) {

  return (
    <aside
      className="relative sidebar-gradient glass-effect flex flex-col h-screen sticky top-0 z-40 shrink-0 border-r border-[rgba(255,255,255,0.08)] transition-[width] duration-300 ease-in-out overflow-hidden"
      style={{ width: collapsed ? SIDEBAR_WIDTH_COLLAPSED : SIDEBAR_WIDTH_EXPANDED }}
    >
      {/* Toggle: top center of right edge, theme-matched */}
      <button
        type="button"
        onClick={() => onCollapsedChange(!collapsed)}
        className="absolute top-[4.5rem] right-0 z-50 flex h-8 w-4 items-center justify-center rounded-l-md bg-[rgba(255,255,255,0.08)] text-sidebar-foreground/80 hover:bg-[rgba(255,255,255,0.12)] hover:text-sidebar-foreground border border-l-0 border-[rgba(255,255,255,0.1)] shadow-sm transition-colors"
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {collapsed ? (
          <ChevronRight className="h-4 w-4" />
        ) : (
          <ChevronLeft className="h-4 w-4" />
        )}
      </button>

      <div
        className={`flex items-center gap-3 border-b border-[rgba(255,255,255,0.06)] transition-[padding] duration-300 ${
          collapsed ? "justify-center px-0 py-5" : "px-5 py-6"
        }`}
      >
        <div className="w-9 h-9 rounded-xl bg-[rgba(255,255,255,0.12)] flex items-center justify-center flex-shrink-0">
          <img src="/sentinel-mark-dark.svg" alt="Sentinel" width={28} height={28} />
        </div>
        <div>
          <span className="text-sm text-sidebar-foreground tracking-tight block">Squareshift</span>
          <span className="text-sm font-bold text-sidebar-foreground tracking-tight block">Sentinel</span>
          <span className="text-[10px] text-sidebar-foreground/50 font-medium uppercase">Enterprise Observability</span>
        </div>
      </div>

      <nav
        className={`flex-1 overflow-y-auto flex flex-col transition-[padding] duration-300 ${
          collapsed ? "px-0 py-5 items-center space-y-0.5" : "px-3 py-5 space-y-0.5"
        }`}
      >
        {mainNavItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            title={collapsed ? item.label : undefined}
            className={({ isActive }) =>
              `sidebar-item ${collapsed ? "justify-center px-0 w-12" : ""} ${isActive ? "sidebar-item-active" : ""}`
            }
          >
            <item.icon className="w-[18px] h-[18px] flex-shrink-0" />
            {!collapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
        <div
          className={`border-t-2 border-[rgba(255,255,255,0.12)] flex-shrink-0 ${
            collapsed ? "mx-2 mt-6 mb-4 w-8" : "mt-8 mb-4"
          }`}
          aria-hidden="true"
        />
        <NavLink
          key={notificationsNavItem.to}
          to={notificationsNavItem.to}
          title={collapsed ? notificationsNavItem.label : undefined}
          className={({ isActive }) =>
            `sidebar-item ${collapsed ? "justify-center px-0 w-12" : ""} ${isActive ? "sidebar-item-active" : ""}`
          }
        >
          <notificationsNavItem.icon className="w-[18px] h-[18px] flex-shrink-0" />
          {!collapsed && <span>{notificationsNavItem.label}</span>}
        </NavLink>
      </nav>
    </aside>
  );
}
