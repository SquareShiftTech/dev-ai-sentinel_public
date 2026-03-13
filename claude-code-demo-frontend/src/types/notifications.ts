export type NotificationSeverity = "low" | "medium" | "high" | "critical";

export type NotificationEventType =
  | "commit"
  | "deploy"
  | "security_alert"
  | "cost_alert"
  | "policy_violation"
  | "build_failed"
  | "review_request"
  | "approval";

export interface NotificationItem {
  id: string;
  title: string;
  summary: string;
  timestamp: string;
  event_type: NotificationEventType;
  repository: string;
  commit_id: string;
  user_name: string;
  author: string;
  severity: NotificationSeverity;
  detailedMessage?: string;
  /** From index: remediation guidance */
  remediation?: string;
  /** From index: file path */
  file?: string;
  /** From index: line change snippet */
  line_change?: string;
}
