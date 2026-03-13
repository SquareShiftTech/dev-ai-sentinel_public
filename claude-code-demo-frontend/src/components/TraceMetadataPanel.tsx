import { X, CheckCircle2, Ticket, MessageCircle, FileText } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { formatCost, formatNumber } from "@/lib/mockData";
import type { TraceDetailResponse } from "@/lib/claudeCodeObservabilityApi";

function formatTraceTime(ts: string | undefined): string {
  if (!ts) return "—";
  try {
    const d = new Date(ts);
    return d.toLocaleDateString("en-US", {
      month: "numeric",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return "—";
  }
}

function getStatusInfo(trace: TraceDetailResponse) {
  const score = trace.compliance?.complianceScore ?? 100;
  const hasIssues = trace.issues_found === true;
  if (!hasIssues && score >= 80) {
    return { label: "CLEAN — NO ISSUES", color: "text-green-600", dot: "bg-green-500" };
  } else if (score >= 50) {
    return { label: "WARNINGS DETECTED", color: "text-amber-600", dot: "bg-amber-400" };
  } else {
    return { label: "ISSUES FOUND", color: "text-red-600", dot: "bg-red-500" };
  }
}

function generateAnalysis(trace: TraceDetailResponse): string {
  const score = trace.compliance?.complianceScore ?? 100;
  const hasIssues = trace.issues_found === true;
  if (!hasIssues && score >= 80) {
    return "Well-scoped prompt with clear context. Good token efficiency.";
  } else if (trace.compliance?.violatedPolicies?.length) {
    const policies = trace.compliance.violatedPolicies.map((p) => p.name).join(", ");
    return `Policy violations detected: ${policies}. Review and remediate before proceeding.`;
  }
  return "Prompt flagged for review. Check compliance details for more information.";
}

export interface TraceMetadataPanelProps {
  trace: TraceDetailResponse | null;
  open: boolean;
  onClose: () => void;
}

export function TraceMetadataPanel({ trace, open, onClose }: TraceMetadataPanelProps) {
  const status = trace ? getStatusInfo(trace) : null;
  const analysis = trace ? generateAnalysis(trace) : "";

  const engineerLabel = [
    trace?.user,
    trace?.agent ? `via ${trace.agent}` : null,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-black/20 transition-opacity duration-300 ${
          open ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-in panel */}
      <div
        className={`fixed inset-y-0 right-0 z-50 w-[320px] bg-card border-l border-border shadow-2xl flex flex-col transition-transform duration-300 ease-in-out ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Trace metadata"
      >
        {/* Header */}
        <div className="flex items-center justify-between shrink-0 px-4 py-3 border-b border-border">
          {status ? (
            <div className="flex items-center gap-2">
              <span className={`inline-block w-2 h-2 rounded-full shrink-0 ${status.dot}`} />
              <span className={`text-xs font-semibold tracking-wide ${status.color}`}>
                {status.label}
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

        {/* Body */}
        {trace && (
          <div className="flex-1 overflow-y-auto p-4 space-y-5 text-sm">
            {/* Engineer + Acknowledge */}
            <section>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-0.5">
                    Engineer
                  </p>
                  <p className="text-foreground font-medium">{engineerLabel || "—"}</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 shrink-0 rounded-lg text-emerald-600 hover:text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-400 dark:hover:bg-emerald-500/20"
                  aria-label="Acknowledge"
                  onClick={() => toast.success("Acknowledged")}
                >
                  <CheckCircle2 className="w-5 h-5" />
                </Button>
              </div>
            </section>

            {/* Timestamp */}
            <section>
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-0.5">
                Timestamp
              </p>
              <p className="text-foreground">{formatTraceTime(trace["@timestamp"])}</p>
            </section>

            {/* Prompt */}
            <section>
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-1">
                Prompt
              </p>
              <div className="rounded-lg border border-border bg-muted/30 p-3">
                <p className="text-foreground/90 text-xs whitespace-pre-wrap break-words">
                  {(trace.userPrompt ?? trace.agentPrompt ?? trace.modelResponse ?? "") || "—"}
                </p>
              </div>
            </section>

            {/* Cost Impact */}
            <section>
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-1">
                Cost Impact
              </p>
              <p className="text-2xl font-bold text-foreground leading-tight">
                {formatCost(trace.cost ?? 0)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                ↑ {formatNumber(trace.inputTokens ?? 0)} tokens in&nbsp;&nbsp;|&nbsp;&nbsp;
                {formatNumber(trace.outputTokens ?? 0)} tokens out
              </p>
            </section>

            {/* Violations (if any) */}
            {(trace.compliance?.violatedPolicies?.length ?? 0) > 0 && (
              <section>
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-1">
                  Violations
                </p>
                <div className="space-y-1">
                  {trace.compliance!.violatedPolicies.map((p, i) => (
                    <div
                      key={i}
                      className="text-xs py-1 px-2 rounded bg-destructive/10 border border-destructive/20 text-foreground"
                    >
                      {p.name}{" "}
                      {p.severity && (
                        <span className="text-muted-foreground">({p.severity})</span>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Analysis */}
            <section>
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-1">
                Analysis
              </p>
              <div className="rounded-lg border border-blue-200 bg-blue-50/60 dark:border-blue-900 dark:bg-blue-950/30 p-3">
                <p className="text-foreground/90 text-xs">{analysis}</p>
              </div>
            </section>

            {/* Action buttons */}
            <section className="space-y-3 pt-2 pb-1">
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">
                Actions
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  className="h-10 w-full justify-start gap-2 rounded-lg font-medium text-foreground bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 text-left px-3"
                  onClick={() => toast.success("Jira ticket created")}
                >
                  <Ticket className="w-4 h-4 shrink-0 text-blue-600 dark:text-blue-400" />
                  <span className="truncate">Create Jira Ticket</span>
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="h-10 w-full justify-start gap-2 rounded-lg font-medium text-foreground bg-violet-500/10 hover:bg-violet-500/20 border border-violet-500/20 text-left px-3"
                >
                  <MessageCircle className="w-4 h-4 shrink-0 text-violet-600 dark:text-violet-400" />
                  <span className="truncate">DM Engineer</span>
                </Button>
              </div>
              <div className="grid grid-cols-1">
                <Button
                  variant="secondary"
                  size="sm"
                  className="h-10 w-full justify-start gap-2 rounded-lg font-medium text-foreground bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 text-left px-3"
                  onClick={() => toast.success("Added to report")}
                >
                  <FileText className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>Add to Report</span>
                </Button>
              </div>
            </section>
          </div>
        )}
      </div>
    </>
  );
}
