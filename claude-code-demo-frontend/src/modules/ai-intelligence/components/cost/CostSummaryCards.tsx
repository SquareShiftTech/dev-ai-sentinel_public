import { DollarSign, Cpu, Code2, Activity, AlertTriangle, Clock } from "lucide-react";
import type { CostMetrics } from "../../types/costBreakdown";

function fmt(n: number, prefix = ""): string {
  if (n >= 1_000_000) return `${prefix}${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${prefix}${(n / 1_000).toFixed(1)}K`;
  return `${prefix}${n.toLocaleString()}`;
}

const items = [
  { key: "cost" as const, label: "Total Cost", icon: DollarSign, prefix: "$", color: "text-primary" },
  { key: "tokens" as const, label: "Total Tokens", icon: Cpu, prefix: "", color: "text-info" },
  { key: "loc" as const, label: "Lines of Code", icon: Code2, prefix: "", color: "text-accent" },
  { key: "requests" as const, label: "Total Requests", icon: Activity, prefix: "", color: "text-primary" },
  { key: "errors" as const, label: "Total Errors", icon: AlertTriangle, prefix: "", color: "text-destructive" },
  { key: "avgLatencyMs" as const, label: "Avg Latency", icon: Clock, prefix: "", color: "text-warning" },
];

interface Props {
  metrics: CostMetrics;
}

export function CostSummaryCards({ metrics }: Props) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
      {items.map((item) => {
        const val = metrics[item.key];
        if (val === undefined) return null;
        const display = item.key === "avgLatencyMs" ? `${val}ms` : fmt(val, item.prefix);
        return (
          <div
            key={item.key}
            className="card-hover-glow p-4 flex flex-col gap-1.5 rounded-xl border border-border bg-card"
          >
            <div className="flex items-center gap-2">
              <item.icon className={`w-4 h-4 ${item.color}`} />
              <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">
                {item.label}
              </span>
            </div>
            <span className="text-xl font-bold text-foreground">{display}</span>
          </div>
        );
      })}
    </div>
  );
}
