import { useState } from "react";
import { X, BookPlus, Bell, User, GitCommit, FolderGit, Clock, AlertCircle, FileCode, Wrench } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import type { NotificationItem, NotificationSeverity } from "@/types/notifications";

const CREATE_RULE_MOCK_DELAY_MS = 1800;

function formatNotificationTime(ts: string | undefined): string {
  if (!ts) return "—";
  try {
    const d = new Date(ts);
    return d.toLocaleString("en-US", {
      timeZone: "UTC",
      month: "numeric",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    });
  } catch {
    return "—";
  }
}

function getSeverityInfo(severity: NotificationSeverity) {
  switch (severity) {
    case "critical":
      return { label: "CRITICAL", color: "text-red-600", dot: "bg-red-500", border: "border-red-500/30" };
    case "high":
      return { label: "HIGH", color: "text-orange-600", dot: "bg-orange-500", border: "border-orange-500/30" };
    case "medium":
      return { label: "MEDIUM", color: "text-amber-600", dot: "bg-amber-400", border: "border-amber-500/30" };
    case "low":
    default:
      return { label: "LOW", color: "text-green-600", dot: "bg-green-500", border: "border-green-500/30" };
  }
}

function formatEventType(eventType: string): string {
  return eventType
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

export interface NotificationDetailPanelProps {
  notification: NotificationItem | null;
  open: boolean;
  onClose: () => void;
}

export function NotificationDetailPanel({ notification, open, onClose }: NotificationDetailPanelProps) {
  const [createRuleLoading, setCreateRuleLoading] = useState(false);
  const severityInfo = notification ? getSeverityInfo(notification.severity) : null;

  const handleCreateRule = () => {
    setCreateRuleLoading(true);
    setTimeout(() => {
      setCreateRuleLoading(false);
      toast.success("Created Rule");
    }, CREATE_RULE_MOCK_DELAY_MS);
  };

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-black/20 transition-opacity duration-300 ${
          open ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        className={`fixed inset-y-0 right-0 z-50 w-[380px] bg-card border-l border-border shadow-2xl flex flex-col transition-transform duration-300 ease-in-out ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Notification details"
      >
        <div className="flex items-center justify-between shrink-0 px-4 py-3 border-b border-border">
          {severityInfo ? (
            <div className="flex items-center gap-2">
              <span className={`inline-block w-2 h-2 rounded-full shrink-0 ${severityInfo.dot}`} />
              <span className={`text-xs font-semibold tracking-wide ${severityInfo.color}`}>
                {severityInfo.label}
              </span>
            </div>
          ) : (
            <span />
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-7 w-7 ml-2 shrink-0"
            aria-label="Close panel"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        {notification && (
          <div className="flex-1 overflow-y-auto p-4 space-y-5 text-sm">
            <section>
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-0.5">
                Title
              </p>
              <p className="text-foreground font-medium leading-snug">{notification.title}</p>
            </section>

            <section>
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-0.5">
                Issue summary
              </p>
              <p className="text-foreground/90 text-xs leading-relaxed">{notification.summary || "—"}</p>
            </section>

            <section className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-muted-foreground shrink-0" />
              <div>
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-0.5">
                  Timestamp
                </p>
                <p className="text-foreground">{formatNotificationTime(notification.timestamp)}</p>
              </div>
            </section>

            <section className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
              <div>
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-0.5">
                  Event type
                </p>
                <p className="text-foreground font-medium">{formatEventType(notification.event_type)}</p>
              </div>
            </section>

            <section className="flex items-start gap-2">
              <FolderGit className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
              <div>
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-0.5">
                  Repository
                </p>
                <p className="text-foreground font-mono text-xs">{notification.repository}</p>
              </div>
            </section>

            <section className="flex items-start gap-2">
              <GitCommit className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
              <div>
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-0.5">
                  Commit ID
                </p>
                <p className="text-foreground font-mono text-xs">{notification.commit_id || "—"}</p>
              </div>
            </section>

            <section className="flex items-start gap-2">
              <User className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
              <div>
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-0.5">
                  Author
                </p>
                <p className="text-foreground font-medium">{notification.author || "—"}</p>
              </div>
            </section>

            {notification.remediation && (
              <section className="flex items-start gap-2">
                <Wrench className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                <div>
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-0.5">
                    Remediation
                  </p>
                  <p className="text-foreground/90 text-xs leading-relaxed whitespace-pre-wrap">
                    {notification.remediation}
                  </p>
                </div>
              </section>
            )}

            {notification.file && (
              <section className="flex items-start gap-2">
                <FileCode className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                <div>
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-0.5">
                    File
                  </p>
                  <p className="text-foreground font-mono text-xs">{notification.file}</p>
                </div>
              </section>
            )}

            {/* {notification.line_change && (
              <section>
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-0.5">
                  Line change
                </p>
                <div className="rounded-lg border border-border bg-muted/30 p-3">
                  <p className="text-foreground/90 font-mono text-xs whitespace-pre-wrap break-all">
                    {notification.line_change}
                  </p>
                </div>
              </section>
            )} */}

            {notification.detailedMessage && !notification.remediation && !notification.file && (
              <section>
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-1">
                  Detailed message
                </p>
                <div className="rounded-lg border border-border bg-muted/30 p-3">
                  <p className="text-foreground/90 text-xs whitespace-pre-wrap break-words leading-relaxed">
                    {notification.detailedMessage}
                  </p>
                </div>
              </section>
            )}

            <section className="space-y-3 pt-2 pb-1">
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">
                Actions
              </p>
              <div className="grid grid-cols-1 gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleCreateRule}
                  disabled={createRuleLoading}
                  className="h-10 w-full justify-start gap-2 rounded-lg font-medium text-foreground bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 text-left px-3"
                >
                  <BookPlus className="w-4 h-4 shrink-0 text-blue-600 dark:text-blue-400" />
                  <span className="truncate">{createRuleLoading ? "Creating…" : "Create Rule"}</span>
                </Button>
              </div>
            </section>
          </div>
        )}
      </div>
    </>
  );
}
