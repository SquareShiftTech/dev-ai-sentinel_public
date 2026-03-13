import { useNavigate, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { useUser, VIEWING_ALL_USER, type AppUser } from "@/contexts/UserContext";
import { useAIMonitoring, ROLES, VISIBLE_TABS } from "@/contexts/AIMonitoringContext";
import { costAttributesApi, type DemoUserItem } from "@/lib/costAttributesApi";
import { LogOut, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";

function demoUserToAppUser(u: DemoUserItem): AppUser {
  const name = u.name?.trim() || u.email || "—";
  const initials = name
    .split(/\s+/)
    .map((s) => s[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "?";
  return {
    id: u.id,
    name,
    email: u.email ?? "",
    role: "user",
    avatar: initials,
  };
}

export interface TopNavBarProps {
  sidebarWidth: number;
}

export function TopNavBar({ sidebarWidth }: TopNavBarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuth();
  const { currentUser, viewingUser, setViewingUser } = useUser();
  const aiMonitoring = useAIMonitoring();
  const isAIMonitoring = location.pathname === "/ai-monitoring";
  const isTraceOrAIIntelligence =
    location.pathname === "/trace-intelligence" || location.pathname === "/ai-intelligence";

  const { data: demoUsers = [] } = useQuery({
    queryKey: ["demo-users"],
    queryFn: () => costAttributesApi.getUsersList(),
    enabled: isTraceOrAIIntelligence,
  });

  return (
    <div
      className={`fixed top-0 right-0 h-12 z-50 border-b flex items-center justify-between px-5 flex-shrink-0 transition-[left] duration-300 ease-in-out ${
        isAIMonitoring ? "border-[#2d3748] bg-[#131a24]" : "border-border bg-card"
      }`}
      style={{ left: `${sidebarWidth}px` }}
    >
      <div className="flex items-center gap-3">
        {/* Viewing as: User dropdown (Trace Intelligence & AI Intelligence) */}
        {isTraceOrAIIntelligence && (
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-8 min-w-[160px] justify-between text-xs font-medium gap-2 bg-card"
              >
                <span className="truncate">
                  Viewing as: <span className="text-foreground font-semibold">{viewingUser.name || "All"}</span>
                </span>
                <ChevronDown className="w-4 h-4 shrink-0 opacity-60" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-64 p-0" align="start">
              <div className="py-1 max-h-[280px] overflow-hidden flex flex-col">
                <ScrollArea className="flex-1">
                  <div className="p-1">
                    <button
                      type="button"
                      onClick={() => setViewingUser(VIEWING_ALL_USER)}
                      className={`w-full text-left px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                        viewingUser.id === "all"
                          ? "bg-primary/15 text-primary"
                          : "text-foreground hover:bg-muted"
                      }`}
                    >
                      All
                    </button>
                    {demoUsers.length > 0
                      ? demoUsers.map((u) => {
                          const appUser = demoUserToAppUser(u);
                          return (
                            <button
                              key={u.id}
                              type="button"
                              onClick={() => setViewingUser(appUser)}
                              className={`w-full text-left px-3 py-2 rounded-md text-sm font-medium transition-colors truncate ${
                                viewingUser.id === appUser.id
                                  ? "bg-primary/15 text-primary"
                                  : "text-foreground hover:bg-muted"
                              }`}
                              title={u.email}
                            >
                              {appUser.name || u.email}
                            </button>
                          );
                        })
                      : currentUser.id && (
                          <button
                            type="button"
                            onClick={() => setViewingUser(currentUser)}
                            className={`w-full text-left px-3 py-2 rounded-md text-sm font-medium transition-colors truncate ${
                              viewingUser.id === currentUser.id
                                ? "bg-primary/15 text-primary"
                                : "text-foreground hover:bg-muted"
                            }`}
                            title={currentUser.email}
                          >
                            {currentUser.name || currentUser.email}
                          </button>
                        )}
                  </div>
                </ScrollArea>
              </div>
            </PopoverContent>
          </Popover>
        )}

        {/* Viewing as: Role dropdown (AI Monitoring) */}
        {isAIMonitoring && aiMonitoring && (
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-8 min-w-[180px] justify-between text-xs font-medium gap-2 bg-card"
              >
                <span className="truncate">
                  Viewing as:{" "}
                  <span className="text-foreground font-semibold">
                    {ROLES.find((r) => r.id === aiMonitoring.viewerRole)?.label ?? "CXO"}
                  </span>
                </span>
                <ChevronDown className="w-4 h-4 shrink-0 opacity-60" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-56 p-0" align="start">
              <div className="py-1">
                {ROLES.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => aiMonitoring.handlePersonaChange(r.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-md text-sm font-medium transition-colors flex items-center gap-2 ${
                      aiMonitoring.viewerRole === r.id
                        ? "bg-primary/15 text-primary"
                        : "text-foreground hover:bg-muted"
                    }`}
                  >
                    <span>{r.icon}</span>
                    <span>{r.label}</span>
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        )}
      </div>
      <div className="flex items-center gap-4">
        {isAIMonitoring && aiMonitoring && (
          <>
            <span className="text-sm font-bold text-primary flex items-center gap-1.5" style={{ letterSpacing: "0.5px" }}>
              <img src="/sentinel-mark-dark.svg" alt="" width={16} height={16} />
              Sentinel Dashboard
            </span>
            {/* <nav className="flex items-center gap-1.5 border border-border rounded-lg p-0.5 bg-muted/30">
              {ROLES.filter((r) => (VISIBLE_TABS[aiMonitoring.viewerRole] ?? []).includes(r.id)).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => aiMonitoring.handleTabChange(r.id)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-all ${
                    aiMonitoring.activeTab === r.id
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  }`}
                >
                  {r.icon} {r.label}
                </button>
              ))}
            </nav> */}
            <div className="w-px h-6 bg-border" />
          </>
        )}
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">
            {currentUser.avatar}
          </div>
          <span className="text-sm font-medium text-foreground">{currentUser.name}</span>
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-foreground"
            onClick={() => {
              logout();
              navigate("/login", { replace: true });
            }}
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
