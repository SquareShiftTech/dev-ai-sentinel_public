import { useState } from "react";
import { useLocation } from "react-router-dom";
import { AppSidebar } from "./AppSidebar";
import { TopNavBar } from "./TopNavBar";

export const SIDEBAR_WIDTH_EXPANDED = 260;
export const SIDEBAR_WIDTH_COLLAPSED = 72;

export function AppLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const isAIMonitoring = location.pathname === "/ai-monitoring";
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const sidebarWidth = sidebarCollapsed ? SIDEBAR_WIDTH_COLLAPSED : SIDEBAR_WIDTH_EXPANDED;

  return (
    <div className="flex min-h-screen w-full bg-background">
      <AppSidebar collapsed={sidebarCollapsed} onCollapsedChange={setSidebarCollapsed} />
      <div className="flex-1 flex flex-col min-h-0 pt-12">
        <TopNavBar sidebarWidth={sidebarWidth} />
        <main className="flex-1 min-h-0 overflow-hidden flex flex-col">
          <div
            className={`flex-1 min-h-0 flex flex-col ${isAIMonitoring ? "overflow-hidden" : "overflow-y-auto"}`}
          >
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
