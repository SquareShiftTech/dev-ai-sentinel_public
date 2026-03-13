import { useState, useMemo } from "react";
import { Search, ChevronRight, ChevronDown } from "lucide-react";
import { DateRangeFilter } from "@/components/DateRangeFilter";
import { formatCost, formatNumber } from "@/lib/mockData";
import { Skeleton } from "@/components/ui/skeleton";
import type { TraceDetailResponse } from "@/lib/claudeCodeObservabilityApi";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

const TRACE_FILTER_TABS = [
  { id: "all", label: "All Prompts" },
  { id: "flagged", label: "Flagged" },
  { id: "security", label: "Security" },
  { id: "cost", label: "Cost" },
] as const;

function formatTraceTime(ts: string | undefined): string {
  if (!ts) return "—";
  try {
    const d = new Date(ts);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) + " - " + d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  } catch {
    return "—";
  }
}

export interface TracesTabViewProps {
  traces: TraceDetailResponse[];
  isLoading: boolean;
  isError: boolean;
  emptyMessage?: string;
  onTraceClick: (traceId: string) => void;
  showAgentPill?: boolean;
  showProjectName?: boolean;
  projectOptions?: { id: string; name: string }[];
  selectedProjectIds?: string[];
  onProjectFilterChange?: (ids: string[]) => void;
  userOptions?: { id: string; name: string }[];
  selectedUserEmails?: string[];
  onUserFilterChange?: (emails: string[]) => void;
  /** When provided, date range is controlled by parent (e.g. from Daily Activity chart click). */
  dateFrom?: Date | undefined;
  dateTo?: Date | undefined;
  onDateFromChange?: (date: Date | undefined) => void;
  onDateToChange?: (date: Date | undefined) => void;
}

export function TracesTabView({
  traces,
  isLoading,
  isError,
  emptyMessage = "No traces available.",
  onTraceClick,
  showAgentPill = true,
  showProjectName = false,
  projectOptions,
  selectedProjectIds = [],
  onProjectFilterChange,
  userOptions,
  selectedUserEmails = [],
  onUserFilterChange,
  dateFrom: dateFromProp,
  dateTo: dateToProp,
  onDateFromChange,
  onDateToChange,
}: TracesTabViewProps) {
  const showProjectFilter = projectOptions && projectOptions.length > 0 && onProjectFilterChange != null;
  const showUserFilter = userOptions && userOptions.length > 0 && onUserFilterChange != null;
  const [search, setSearch] = useState("");
  const [filterTab, setFilterTab] = useState<string>("all");
  const [internalFrom, setInternalFrom] = useState<Date | undefined>(undefined);
  const [internalTo, setInternalTo] = useState<Date | undefined>(undefined);
  const from = dateFromProp !== undefined ? dateFromProp : internalFrom;
  const to = dateToProp !== undefined ? dateToProp : internalTo;
  const setFrom = (d: Date | undefined) => {
    if (onDateFromChange) onDateFromChange(d);
    setInternalFrom(d);
  };
  const setTo = (d: Date | undefined) => {
    if (onDateToChange) onDateToChange(d);
    setInternalTo(d);
  };

  const filtered = useMemo(() => {
    let list = traces;
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (t) =>
          t.id?.toLowerCase().includes(q) ||
          t.agent?.toLowerCase().includes(q) ||
          (t.userPrompt ?? t.agentPrompt ?? t.modelResponse ?? "").toLowerCase().includes(q) ||
          t.project?.toLowerCase().includes(q) ||
          (t.user ?? "").toLowerCase().includes(q)
      );
    }
    if (from || to) {
      list = list.filter((t) => {
        const ts = t["@timestamp"];
        if (!ts) return true;
        const d = new Date(ts).getTime();
        if (from && d < from.getTime()) return false;
        if (to && d > to.getTime()) return false;
        return true;
      });
    }
    if (filterTab && filterTab !== "all") {
      if (filterTab === "flagged") list = list.filter((t) => t.issues_found === true || (t.riskScore ?? "LOW") !== "LOW");
      if (filterTab === "security") list = list.filter((t) => (t.compliance?.violatedPolicies?.length ?? 0) > 0);
      if (filterTab === "cost") list = list.filter((t) => (t.cost ?? 0) > 0.1);
    }
    if (selectedUserEmails.length > 0) {
      const emails = new Set(selectedUserEmails.map((e) => e.toLowerCase()));
      list = list.filter((t) => t.user && emails.has((t.user ?? "").toLowerCase()));
    }
    return list;
  }, [traces, search, from, to, filterTab, selectedUserEmails]);

  const tabCounts = useMemo(() => ({
    all: traces.length,
    flagged: traces.filter((t) => t.issues_found === true || (t.riskScore ?? "LOW") !== "LOW").length,
    security: traces.filter((t) => (t.compliance?.violatedPolicies?.length ?? 0) > 0).length,
    cost: traces.filter((t) => (t.cost ?? 0) > 0.1).length,
  }), [traces]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-9 w-48" />
        </div>
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col flex-1 min-h-0 gap-5">
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="relative flex-1 min-w-[200px] max-w-md opacity-50 pointer-events-none">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search prompts, sources..."
              readOnly
              className="w-full pl-9 pr-4 py-2.5 text-sm bg-card border border-border rounded-lg"
            />
          </div>
        </div>
        <div className="flex-1 min-h-0 rounded-lg bg-muted/5 flex flex-col items-center justify-center py-16 text-center text-muted-foreground px-4 rounded-2xl bg-muted/20 min-h-[200px]">
          <p className="text-sm">No traces found.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 gap-5">
      <div className="flex flex-wrap items-center gap-3 shrink-0">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <input
            type="text"
            placeholder="Search prompts, sources..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 text-sm bg-card border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
        <DateRangeFilter from={from} to={to} onFromChange={setFrom} onToChange={setTo} />
        {showProjectFilter && (
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="min-w-[180px] justify-between text-sm font-normal">
                <span className="truncate">
                  {selectedProjectIds.length === 0 ? "All projects" : selectedProjectIds.length === 1 ? projectOptions!.find((o) => o.id === selectedProjectIds[0])?.name ?? "1 project" : `${selectedProjectIds.length} projects`}
                </span>
                <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-72 p-0 max-h-[70vh] flex flex-col overflow-hidden" align="start">
              <div className="flex shrink-0 items-center justify-between border-b border-border px-3 py-2">
                <span className="text-sm font-medium">Filter by project</span>
                {selectedProjectIds.length > 0 && (
                  <button type="button" onClick={() => onProjectFilterChange!([])} className="text-xs text-muted-foreground hover:text-foreground">Clear</button>
                )}
              </div>
              <ScrollArea className="flex-1 min-h-0 h-[200px]">
                <div className="p-2 space-y-1">
                  {projectOptions!.map((opt) => (
                    <label key={opt.id} className="flex items-center gap-2 rounded-sm py-2 px-2 hover:bg-accent cursor-pointer text-sm">
                      <Checkbox
                        checked={selectedProjectIds.includes(opt.id)}
                        onCheckedChange={(checked) =>
                          onProjectFilterChange!(checked ? [...selectedProjectIds, opt.id] : selectedProjectIds.filter((id) => id !== opt.id))
                        }
                      />
                      <span className="break-words line-clamp-2">{opt.name}</span>
                    </label>
                  ))}
                </div>
              </ScrollArea>
            </PopoverContent>
          </Popover>
        )}
        {showUserFilter && (
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="min-w-[200px] justify-between text-sm font-normal">
                <span className="truncate">
                  {selectedUserEmails.length === 0 ? "All users" : selectedUserEmails.length === 1 ? userOptions!.find((o) => o.id === selectedUserEmails[0])?.name ?? selectedUserEmails[0] : `${selectedUserEmails.length} users`}
                </span>
                <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-0 max-h-[70vh] flex flex-col overflow-hidden" align="start">
              <div className="flex shrink-0 items-center justify-between border-b border-border px-3 py-2">
                <span className="text-sm font-medium">Filter by user email</span>
                {selectedUserEmails.length > 0 && (
                  <button type="button" onClick={() => onUserFilterChange!([])} className="text-xs text-muted-foreground hover:text-foreground">Clear</button>
                )}
              </div>
              <ScrollArea className="flex-1 min-h-0 h-[200px]">
                <div className="p-2 space-y-1">
                  {userOptions!.map((opt) => (
                    <label key={opt.id} className="flex items-center gap-2 rounded-sm py-2 px-2 hover:bg-accent cursor-pointer text-sm">
                      <Checkbox
                        checked={selectedUserEmails.includes(opt.id)}
                        onCheckedChange={(checked) =>
                          onUserFilterChange!(checked ? [...selectedUserEmails, opt.id] : selectedUserEmails.filter((e) => e !== opt.id))
                        }
                      />
                      <span className="break-all line-clamp-2 text-muted-foreground">{opt.name}</span>
                    </label>
                  ))}
                </div>
              </ScrollArea>
            </PopoverContent>
          </Popover>
        )}
      </div>
      <div className="flex flex-wrap gap-0.5 shrink-0">
        {TRACE_FILTER_TABS.map((tab) => {
          const count = tab.id === "all" ? tabCounts.all : tabCounts[tab.id as keyof typeof tabCounts];
          const isActive = filterTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterTab(tab.id)}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                isActive ? "bg-foreground text-background shadow-sm" : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
              }`}
            >
              {tab.label} <span className="opacity-80">({count})</span>
            </button>
          );
        })}
      </div>
      <ScrollArea className="flex-1 min-h-0 max-h-[65vh] rounded-lg bg-muted/5">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground px-4 rounded-2xl bg-muted/20 min-h-[200px]">
            <p className="text-sm">{emptyMessage}</p>
          </div>
        ) : (
          <div className="space-y-3 p-1 pr-3">
            {filtered.map((t) => {
              const isUserRole = t.role === "user";
              const score = t.compliance?.complianceScore ?? 100;
              const hasViolations = (t.compliance?.violatedPolicies?.length ?? 0) > 0;
              const issuesFound = t.issues_found === true;
              const riskLevel = (t.riskScore ?? t.compliance?.riskLevel ?? "LOW") as string;
              const isHighRisk = riskLevel === "HIGH" || riskLevel === "CRITICAL";
              const isMediumRisk = riskLevel === "MEDIUM";
              const isDanger = issuesFound || hasViolations || score < 50 || isHighRisk;
              const isWarning = !isDanger && (score < 80 || isMediumRisk);
              const scoreColor = score >= 80 ? "text-green-600" : score >= 50 ? "text-amber-600" : "text-destructive";
              const borderAccent = isDanger
                ? "border-l-4 border-l-red-500/80 border border-red-200/60 dark:border-red-800/50"
                : isWarning
                  ? "border-l-4 border-l-amber-500/80 border border-amber-200/60 dark:border-amber-800/50"
                  : isUserRole
                    ? "border-l-4 border-l-border border border-border"
                    : "border-l-4 border-l-green-500/50 border border-border";
              const cardTint = isDanger
                ? ""
                : isWarning
                  ? ""
                  : "";
              return (
                <div
                  key={t.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onTraceClick(t.id)}
                  onKeyDown={(e) => e.key === "Enter" && onTraceClick(t.id)}
                  className={`card-hover-glow flex items-center gap-4 p-4 rounded-xl bg-card/80 hover:bg-card cursor-pointer group ${borderAccent} ${cardTint}`}
                >
                  <div className="flex flex-col gap-2 min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap min-w-0">
                        <span className="text-xs font-medium text-muted-foreground tabular-nums">{formatTraceTime(t["@timestamp"])}</span>
                        {showAgentPill && !isUserRole && (
                          <span className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">{t.agent || t.agentId || "—"}</span>
                        )}
                        {!isUserRole && t.issues_found === true && (
                          <span className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-destructive/10 text-destructive border border-destructive/20">Issues</span>
                        )}
                      </div>
                      {!isUserRole && (
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[10px] font-bold text-foreground">Compliance:</span>
                          <span className={`text-[10px] font-medium px-2.5 py-1 rounded-full border tabular-nums ${score >= 80 ? "bg-green-500/10 text-green-600 border-green-500/20" : score >= 50 ? "bg-amber-500/10 text-amber-600 border-amber-500/20" : "bg-destructive/10 text-destructive border-destructive/20"}`}>
                            {score}%
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="border border-border/60 bg-muted/20 rounded-md py-2.5 px-3">
                      <p className="text-sm text-muted-foreground/90 line-clamp-2 leading-snug pl-1">
                        <span className="text-muted-foreground font-medium mr-1">&gt;</span>
                        {(t.userPrompt ?? t.agentPrompt ?? t.modelResponse ?? "") || "—"}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 flex-wrap text-[10px]">
                      {showProjectName && (t.project ?? "").trim() && (
                        <span className="flex items-center gap-1.5">
                          <span className="font-bold text-foreground">Project:</span>
                          <span className="font-medium px-2.5 py-1 rounded-full bg-muted/80 text-muted-foreground border border-border">{t.project}</span>
                        </span>
                      )}
                      {(t.user ?? "").trim() && (
                        <span className="flex items-center gap-1.5">
                          <span className="font-bold text-foreground">User:</span>
                          <span className="font-medium px-2.5 py-1 rounded-full bg-muted/80 text-muted-foreground border border-border truncate max-w-[180px]" title={t.user}>
                            {t.user}
                          </span>
                        </span>
                      )}
                      <span className="flex items-center gap-1.5">
                        <span className="font-bold text-foreground">Cost:</span>
                        <span className="font-medium px-2.5 py-1 rounded-full bg-muted/80 text-muted-foreground border border-border tabular-nums">{formatCost(t.cost ?? 0)}</span>
                      </span>
                      {!isUserRole && (
                        <span className="flex items-center gap-1.5">
                          <span className="font-bold text-foreground">Tokens:</span>
                          <span className="font-medium px-2.5 py-1 rounded-full bg-muted/80 text-muted-foreground border border-border">
                            {formatNumber(t.totalTokens ?? (t.inputTokens ?? 0) + (t.outputTokens ?? 0))}
                          </span>
                        </span>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground/60 group-hover:text-primary shrink-0" />
                </div>
              );
            })}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
