import { useState, useMemo } from "react";
import {
  Search,
  ChevronRight,
  GitCommit,
  Rocket,
  ShieldAlert,
  DollarSign,
  FileWarning,
  XCircle,
  GitPullRequest,
  CheckCircle2,
  Bell,
  AlertOctagon,
  AlertTriangle,
  Info,
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import type { NotificationItem, NotificationEventType, NotificationSeverity } from "@/types/notifications";

function formatNotificationTime(ts: string | undefined): string {
  if (!ts) return "—";
  try {
    const d = new Date(ts);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return d.toLocaleDateString("en-US", {
      timeZone: "UTC",
      month: "short",
      day: "numeric",
      year: "numeric",
    }) + " UTC";
  } catch {
    return "—";
  }
}

function getEventTypeIcon(eventType: NotificationEventType) {
  switch (eventType) {
    case "commit":
      return GitCommit;
    case "deploy":
      return Rocket;
    case "security_alert":
      return ShieldAlert;
    case "cost_alert":
      return DollarSign;
    case "policy_violation":
      return FileWarning;
    case "build_failed":
      return XCircle;
    case "review_request":
      return GitPullRequest;
    case "approval":
      return CheckCircle2;
    default:
      return Bell;
  }
}

function getEventTypeLabel(eventType: NotificationEventType): string {
  return eventType
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

function getSeverityIcon(severity: NotificationSeverity) {
  switch (severity) {
    case "critical":
      return AlertOctagon;
    case "high":
      return AlertTriangle;
    case "medium":
      return AlertTriangle;
    case "low":
    default:
      return Info;
  }
}

function getSeverityStyles(severity: NotificationSeverity) {
  switch (severity) {
    case "critical":
      return {
        border: "border-l-4 border-l-red-500/90 border border-red-200/50 dark:border-red-800/50",
        pill: "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30",
        icon: "text-red-500",
      };
    case "high":
      return {
        border: "border-l-4 border-l-orange-500/90 border border-orange-200/50 dark:border-orange-800/50",
        pill: "bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30",
        icon: "text-orange-500",
      };
    case "medium":
      return {
        border: "border-l-4 border-l-amber-500/90 border border-amber-200/50 dark:border-amber-800/50",
        pill: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
        icon: "text-amber-500",
      };
    case "low":
    default:
      return {
        border: "border-l-4 border-l-primary/60 border border-border",
        pill: "bg-primary/10 text-primary border-primary/20",
        icon: "text-primary",
      };
  }
}

export interface NotificationsListViewProps {
  notifications: NotificationItem[];
  isLoading: boolean;
  isError: boolean;
  emptyMessage?: string;
  /** Shown when there are notifications but search/filter returns none */
  emptyFilterMessage?: string;
  onRetry?: () => void;
  onNotificationClick: (id: string) => void;
}

export function NotificationsListView({
  notifications,
  isLoading,
  isError,
  emptyMessage = "No notifications from the server.",
  emptyFilterMessage = "No notifications match your filters.",
  onRetry,
  onNotificationClick,
}: NotificationsListViewProps) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    let list = notifications;
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (n) =>
          n.title?.toLowerCase().includes(q) ||
          n.summary?.toLowerCase().includes(q) ||
          n.repository?.toLowerCase().includes(q) ||
          n.author?.toLowerCase().includes(q) ||
          n.user_name?.toLowerCase().includes(q) ||
          n.event_type?.toLowerCase().includes(q) ||
          n.remediation?.toLowerCase().includes(q) ||
          n.file?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [notifications, search]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-64" />
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-32 w-full rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-xl bg-muted/20 flex flex-col items-center justify-center py-12 text-center text-muted-foreground gap-3">
        <p className="text-sm">Failed to load notifications from the API.</p>
        {onRetry && (
          <button
            type="button"
            onClick={() => onRetry()}
            className="text-sm font-medium text-primary hover:underline"
          >
            Retry
          </button>
        )}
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
            placeholder="Search by title, issue summary, repo, author, file..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 text-sm bg-card border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
      </div>

      <ScrollArea className="flex-1 min-h-0 max-h-[65vh] rounded-lg bg-muted/5">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground px-4 rounded-2xl bg-muted/20 min-h-[200px]">
            <Bell className="w-10 h-10 mb-3 opacity-50" />
            <p className="text-sm">{notifications.length === 0 ? emptyMessage : emptyFilterMessage}</p>
          </div>
        ) : (
          <div className="space-y-3 p-1 pr-3">
            {filtered.map((n) => {
              const EventIcon = getEventTypeIcon(n.event_type);
              const SeverityIcon = getSeverityIcon(n.severity);
              const styles = getSeverityStyles(n.severity);
              return (
                <div
                  key={n.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onNotificationClick(n.id)}
                  onKeyDown={(e) => e.key === "Enter" && onNotificationClick(n.id)}
                  className={`card-hover-glow flex items-start gap-4 p-4 rounded-xl bg-card/80 hover:bg-card cursor-pointer group ${styles.border}`}
                >
                  <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-muted/60 flex items-center justify-center">
                    <EventIcon className={`w-5 h-5 ${styles.icon}`} />
                  </div>
                  <div className="flex flex-col gap-2 min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap min-w-0">
                        <span className={`text-[10px] font-semibold px-2.5 py-1 rounded-full border capitalize ${styles.pill}`}>
                          {n.severity}
                        </span>
                        <span className="text-[10px] font-medium text-muted-foreground px-2.5 py-1 rounded-full bg-muted/80 border border-border">
                          {getEventTypeLabel(n.event_type)}
                        </span>
                      </div>
                      <span className="text-xs text-muted-foreground tabular-nums shrink-0 flex items-center gap-1">
                        <SeverityIcon className="w-3.5 h-3.5" />
                        {formatNotificationTime(n.timestamp)}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-foreground leading-tight line-clamp-1">
                      {n.title}
                    </h3>
                    <p className="text-xs text-muted-foreground/90 line-clamp-2 leading-snug">
                      {n.summary || "—"}
                    </p>
                    <div className="flex items-center gap-3 flex-wrap text-[10px]">
                      <span className="flex items-center gap-1.5 font-medium text-muted-foreground">
                        <span className="font-bold text-foreground">Repo:</span>
                        <span className="font-mono truncate max-w-[140px]" title={n.repository}>
                          {n.repository || "—"}
                        </span>
                      </span>
                      {n.commit_id && n.commit_id !== "—" && (
                        <span className="flex items-center gap-1.5 font-medium text-muted-foreground">
                          <span className="font-bold text-foreground">Commit:</span>
                          <span className="font-mono">{n.commit_id}</span>
                        </span>
                      )}
                      {n.file && (
                        <span className="flex items-center gap-1.5 font-medium text-muted-foreground">
                          <span className="font-bold text-foreground">File:</span>
                          <span className="font-mono truncate max-w-[120px]" title={n.file}>
                            {n.file}
                          </span>
                        </span>
                      )}
                      <span className="flex items-center gap-1.5 font-medium text-muted-foreground">
                        <span className="font-bold text-foreground">Author:</span>
                        <span className="truncate max-w-[120px]" title={n.author}>
                          {n.author || "—"}
                        </span>
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground/60 group-hover:text-primary shrink-0 mt-1" />
                </div>
              );
            })}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
