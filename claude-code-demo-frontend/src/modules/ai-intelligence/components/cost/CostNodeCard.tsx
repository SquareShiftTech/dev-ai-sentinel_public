import {
  Building2,
  Users,
  FolderKanban,
  User,
  ChevronDown,
  DollarSign,
  Cpu,
  Code2,
  Activity,
  AlertTriangle,
  Clock,
} from "lucide-react";
import type { CostBreakdownNode } from "../../types/costBreakdown";

function fmt(n: number, prefix = ""): string {
  if (n >= 1_000_000) return `${prefix}${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${prefix}${(n / 1_000).toFixed(1)}K`;
  return `${prefix}${n.toLocaleString()}`;
}

const typeConfig: Record<
  string,
  { icon: typeof Building2; gradient: string; badge: string; label: string }
> = {
  organization: {
    icon: Building2,
    gradient: "from-primary/10 to-primary/5",
    badge: "bg-primary/15 text-primary",
    label: "Organization",
  },
  team: {
    icon: Users,
    gradient: "from-info/10 to-info/5",
    badge: "bg-info/15 text-info",
    label: "Team",
  },
  project: {
    icon: FolderKanban,
    gradient: "from-accent/10 to-accent/5",
    badge: "bg-accent/15 text-accent",
    label: "Project",
  },
  user: {
    icon: User,
    gradient: "from-warning/10 to-warning/5",
    badge: "bg-warning/15 text-warning",
    label: "User",
  },
};

const metricItems = [
  { key: "cost" as const, icon: DollarSign, label: "Cost", prefix: "$", color: "text-primary" },
  { key: "tokens" as const, icon: Cpu, label: "Tokens", prefix: "", color: "text-info" },
  { key: "loc" as const, icon: Code2, label: "LOC", prefix: "", color: "text-accent" },
  // { key: "requests" as const, icon: Activity, label: "Reqs", prefix: "", color: "text-foreground" },
  // { key: "errors" as const, icon: AlertTriangle, label: "Errors", prefix: "", color: "text-destructive" },
  // { key: "avgLatencyMs" as const, icon: Clock, label: "Latency", prefix: "", color: "text-warning" },
];

interface CostNodeCardProps {
  node: CostBreakdownNode;
  expanded: boolean;
  hasChildren: boolean;
  onToggle: () => void;
  isRoot?: boolean;
}

export function CostNodeCard({
  node,
  expanded,
  hasChildren,
  onToggle,
  isRoot = false,
}: CostNodeCardProps) {
  const config = typeConfig[node.type];
  const Icon = config.icon;

  return (
    <div
      role={hasChildren ? "button" : undefined}
      tabIndex={hasChildren ? 0 : undefined}
      onClick={hasChildren ? onToggle : undefined}
      onKeyDown={(e) => hasChildren && (e.key === "Enter" || e.key === " ") && onToggle()}
      className={`
        card-hover-glow relative rounded-xl border border-border bg-card transition-all duration-200
        ${hasChildren ? "cursor-pointer hover:border-primary/30" : ""}
        ${isRoot ? "w-[340px]" : node.type === "user" ? "w-[220px]" : "w-[280px]"}
      `}
    >
      <div className={`flex items-center gap-3 px-4 py-3 rounded-t-xl bg-gradient-to-r ${config.gradient}`}>
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${config.badge}`}>
          <Icon className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-foreground truncate">{node.name}</p>
          <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
            {config.label}
          </p>
        </div>
        {hasChildren && (
          <div
            className={`w-6 h-6 rounded-md bg-muted/60 flex items-center justify-center transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
          >
            <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
          </div>
        )}
      </div>

      <div
        className={`grid gap-px px-3 py-2.5 ${node.type === "user" ? "grid-cols-2" : "grid-cols-3"}`}
      >
        {metricItems.map((item) => {
          const val = node.metrics[item.key];
          if (val === undefined) return null;
          const display = item.key === "avgLatencyMs" ? `${val}ms` : fmt(val, item.prefix);
          return (
            <div key={item.key} className="flex flex-col items-center py-1.5 rounded-md">
              <div className="flex items-center gap-1 mb-0.5">
                <item.icon className={`w-3 h-3 ${item.color}`} />
                <span className="text-[9px] font-medium text-muted-foreground uppercase tracking-wider">
                  {item.label}
                </span>
              </div>
              <span className="text-xs font-bold text-foreground">{display}</span>
            </div>
          );
        })}
      </div>

      {hasChildren && node.children && (
        <div className="px-3 pb-2.5">
          <div className="flex items-center justify-center gap-1.5 text-[10px] font-medium text-muted-foreground bg-muted/40 rounded-md py-1">
            <span>
              {node.children.length}{" "}
              {node.children[0]?.type === "team"
                ? "teams"
                : node.children[0]?.type === "project"
                  ? "projects"
                  : "members"}
            </span>
            <ChevronDown className={`w-3 h-3 transition-transform ${expanded ? "rotate-180" : ""}`} />
          </div>
        </div>
      )}
    </div>
  );
}
