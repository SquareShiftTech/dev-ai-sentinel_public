import { useQuery } from "@tanstack/react-query";
import { useMemo, useState, useCallback } from "react";
import { Brain } from "lucide-react";
import { startOfDay, endOfDay } from "date-fns";
import type { TraceDetailResponse } from "@/lib/claudeCodeObservabilityApi";
import { TracesTabView } from "@/components/TracesTabView";
import { TraceMetadataPanel } from "@/components/TraceMetadataPanel";
import { DailyActivityChart } from "@/components/DailyActivityChart";
import { useUser } from "@/contexts/UserContext";
import { fetchDemoTraces, demoTraceToDetail } from "@/lib/costAttributesApi";

function dayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function TraceIntelligencePage() {
  const { viewingUser } = useUser();
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [selectedUserEmails, setSelectedUserEmails] = useState<string[]>([]);
  const [selectedTrace, setSelectedTrace] = useState<TraceDetailResponse | null>(null);
  const [dateFrom, setDateFrom] = useState<Date | undefined>(undefined);
  const [dateTo, setDateTo] = useState<Date | undefined>(undefined);

  const { data: demoTraces, isLoading, error } = useQuery({
    queryKey: ["demo-traces"],
    queryFn: fetchDemoTraces,
  });

  const apiTraces = useMemo((): TraceDetailResponse[] => {
    if (!demoTraces) return [];
    return demoTraces
      .filter((t) => t.role === "user")
      .map(demoTraceToDetail);
  }, [demoTraces]);

  const projectOptions = useMemo(() => {
    if (!apiTraces?.length) return [];
    const seen = new Set<string>();
    return apiTraces
      .map((t) => t.project)
      .filter((p): p is string => !!p?.trim())
      .filter((p) => {
        if (seen.has(p)) return false;
        seen.add(p);
        return true;
      })
      .sort((a, b) => a.localeCompare(b))
      .map((name) => ({ id: name, name }));
  }, [apiTraces]);

  const userOptions = useMemo(() => {
    if (!apiTraces?.length) return [];
    const seen = new Set<string>();
    return apiTraces
      .map((t) => t.user)
      .filter((u): u is string => !!u?.trim())
      .filter((u) => {
        const key = u.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .sort((a, b) => a.localeCompare(b))
      .map((email) => ({ id: email, name: email }));
  }, [apiTraces]);

  const filteredTraces = useMemo(() => {
    if (!apiTraces) return [];
    if (selectedProjectIds.length === 0) return apiTraces;
    return apiTraces.filter((t) => t.project && selectedProjectIds.includes(t.project));
  }, [apiTraces, selectedProjectIds]);

  const handleTraceClick = (traceId: string) => {
    const t = apiTraces?.find((x) => x.id === traceId) ?? null;
    setSelectedTrace(t);
  };

  const handleDayClick = useCallback((date: Date) => {
    setDateFrom(startOfDay(date));
    setDateTo(endOfDay(date));
  }, []);

  const selectedDay =
    dateFrom && dateTo && dayKey(dateFrom) === dayKey(dateTo) ? dateFrom : null;
  const handleDateFromChange = useCallback((d: Date | undefined) => {
    setDateFrom(d ?? undefined);
  }, []);
  const handleDateToChange = useCallback((d: Date | undefined) => {
    setDateTo(d ?? undefined);
  }, []);

  return (
    <div className="page-container-full flex flex-col h-full min-h-0">
      <div className="page-header shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
            <Brain className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h1 className="page-title">Trace Intelligence</h1>
            <p className="page-subtitle">Prompts for {viewingUser.name}</p>
          </div>
        </div>
      </div>
      <div className="flex flex-1 min-h-0 gap-0">
        <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-4">
          <DailyActivityChart
            traces={filteredTraces}
            onDayClick={handleDayClick}
            selectedDayKey={selectedDay ? dayKey(selectedDay) : null}
            dateFrom={dateFrom}
            dateTo={dateTo}
          />
          <TracesTabView
            traces={filteredTraces}
            isLoading={isLoading}
            isError={!!error}
            emptyMessage={
              selectedProjectIds.length > 0 || selectedUserEmails.length > 0
                ? "No prompts for selected filters."
                : "No prompts found."
            }
            onTraceClick={handleTraceClick}
            showAgentPill={true}
            showProjectName={true}
            projectOptions={projectOptions}
            selectedProjectIds={selectedProjectIds}
            onProjectFilterChange={setSelectedProjectIds}
            userOptions={userOptions}
            selectedUserEmails={selectedUserEmails}
            onUserFilterChange={setSelectedUserEmails}
            dateFrom={dateFrom}
            dateTo={dateTo}
            onDateFromChange={handleDateFromChange}
            onDateToChange={handleDateToChange}
          />
        </div>
      </div>
      <TraceMetadataPanel
        trace={selectedTrace}
        open={selectedTrace !== null}
        onClose={() => setSelectedTrace(null)}
      />
    </div>
  );
}
