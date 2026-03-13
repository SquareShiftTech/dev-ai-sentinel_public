import { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  Legend,
} from "recharts";
import { format, startOfDay, endOfDay } from "date-fns";
import type { TraceDetailResponse } from "@/lib/claudeCodeObservabilityApi";

const COMPLIANCE_COLOR = "hsl(270, 60%, 55%)";
const PROMPTS_COLOR = "hsl(217, 91%, 60%)";

function getDayKey(ts: string | undefined): string | null {
  if (!ts) return null;
  try {
    const d = new Date(ts);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  } catch {
    return null;
  }
}

function hasComplianceIssue(t: TraceDetailResponse): boolean {
  const hasViolations = (t.compliance?.violatedPolicies?.length ?? 0) > 0;
  if (hasViolations) return true;
  const risk = (t.riskScore ?? t.compliance?.riskLevel ?? "LOW") as string;
  const score = t.compliance?.complianceScore ?? 100;
  return risk === "HIGH" || risk === "CRITICAL" || score < 80;
}

export interface DailyActivityChartProps {
  traces: TraceDetailResponse[];
  onDayClick: (date: Date) => void;
  selectedDayKey: string | null;
  /** When set, only days within this range are shown in the chart. */
  dateFrom?: Date;
  dateTo?: Date;
}

export function DailyActivityChart({
  traces,
  onDayClick,
  selectedDayKey,
  dateFrom,
  dateTo,
}: DailyActivityChartProps) {
  const chartData = useMemo(() => {
    const byDay = new Map<
      string,
      { dayKey: string; dayLabel: string; date: Date; total: number; compliance: number; other: number }
    >();
    for (const t of traces) {
      const key = getDayKey(t["@timestamp"]);
      if (!key) continue;
      if (!byDay.has(key)) {
        const date = new Date(key + "T00:00:00");
        byDay.set(key, {
          dayKey: key,
          dayLabel: format(date, "MMM d"),
          date,
          total: 0,
          compliance: 0,
          other: 0,
        });
      }
      const row = byDay.get(key)!;
      row.total++;
      if (hasComplianceIssue(t)) row.compliance++;
    }
    let list = Array.from(byDay.values())
      .map((r) => ({ ...r, other: r.total - r.compliance }))
      .sort((a, b) => a.date.getTime() - b.date.getTime());

    // Only filter chart by range when user picked a multi-day range (e.g. From/To picker).
    // When a single day is chosen (e.g. bar click), show all bars and highlight the chosen one.
    if (dateFrom != null && dateTo != null) {
      const fromKey = `${dateFrom.getFullYear()}-${String(dateFrom.getMonth() + 1).padStart(2, "0")}-${String(dateFrom.getDate()).padStart(2, "0")}`;
      const toKey = `${dateTo.getFullYear()}-${String(dateTo.getMonth() + 1).padStart(2, "0")}-${String(dateTo.getDate()).padStart(2, "0")}`;
      if (fromKey !== toKey) {
        const fromMs = startOfDay(dateFrom).getTime();
        const toMs = endOfDay(dateTo).getTime();
        list = list.filter((d) => {
          const t = d.date.getTime();
          return t >= fromMs && t <= toMs;
        });
      }
    }

    return list;
  }, [traces, dateFrom, dateTo]);

  const tooltipStyle = {
    background: "hsl(var(--card))",
    border: "1px solid hsl(var(--border))",
    borderRadius: "8px",
    fontSize: "12px",
  };

  if (chartData.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-muted/5 p-4">
        <p className="text-sm text-muted-foreground text-center">
          {dateFrom != null && dateTo != null
            ? "No daily activity in the selected date range."
            : "No daily activity to show."}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-card/80 p-3">
      <p className="text-xs font-medium text-muted-foreground mb-2">
        DAILY ACTIVITY — CLICK A BAR TO JUMP TO THAT DAY
      </p>
      <ResponsiveContainer width="100%" height={120}>
        <BarChart data={chartData} margin={{ top: 4, right: 8, bottom: 4, left: 4 }}>
          <XAxis
            dataKey="dayLabel"
            tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
            width={20}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const p = payload[0].payload as (typeof chartData)[0];
              return (
                <div className="rounded-md border border-border bg-card px-3 py-2 shadow-md text-xs">
                  <p className="font-medium text-foreground mb-1">{format(p.date, "MMM d, yyyy")}</p>
                  <p className="text-muted-foreground">Total prompts: {p.total}</p>
                  <p className="text-muted-foreground">Compliance: {p.compliance}</p>
                </div>
              );
            }}
          />
          <Legend
            wrapperStyle={{ fontSize: "10px" }}
            iconType="circle"
            iconSize={6}
            formatter={(value) => <span className="text-muted-foreground">{value}</span>}
          />
          <Bar
            dataKey="compliance"
            name="Compliance"
            stackId="a"
            fill={COMPLIANCE_COLOR}
            radius={[0, 0, 0, 0]}
            cursor="pointer"
            onClick={(data: (typeof chartData)[0]) => onDayClick(data.date)}
          >
            {chartData.map((entry) => (
              <Cell
                key={entry.dayKey}
                fill={COMPLIANCE_COLOR}
                stroke={entry.dayKey === selectedDayKey ? "hsl(var(--foreground))" : undefined}
                strokeWidth={entry.dayKey === selectedDayKey ? 2 : 0}
              />
            ))}
          </Bar>
          <Bar
            dataKey="other"
            name="Prompts"
            stackId="a"
            fill={PROMPTS_COLOR}
            radius={[4, 4, 0, 0]}
            cursor="pointer"
            onClick={(data: (typeof chartData)[0]) => onDayClick(data.date)}
          >
            {chartData.map((entry) => (
              <Cell
                key={entry.dayKey}
                fill={PROMPTS_COLOR}
                stroke={entry.dayKey === selectedDayKey ? "hsl(var(--foreground))" : undefined}
                strokeWidth={entry.dayKey === selectedDayKey ? 2 : 0}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
