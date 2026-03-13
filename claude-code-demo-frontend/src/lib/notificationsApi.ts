/**
 * API client for Notifications (GET /api/notifications from claude-code-demo-backend).
 */

import type { NotificationItem } from "@/types/notifications";

const getBaseUrl = (): string => {
  const url = import.meta.env.VITE_CLAUDE_CODE_DEMO_API_URL;
  return typeof url === "string" && url.trim()
    ? url.trim().replace(/\/$/, "")
    : "http://localhost:5010";
};

export interface NotificationsApiResponse {
  requestId: string;
  duration_ms: number;
  notifications: NotificationItem[];
}

export async function fetchNotifications(): Promise<NotificationItem[]> {
  const base = getBaseUrl();
  const res = await fetch(`${base}/api/notifications`, { headers: { Accept: "application/json" } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      (data as { error?: string; detail?: string })?.detail ??
      (data as { error?: string })?.error ??
      res.statusText;
    throw new Error(message);
  }
  const body = data as NotificationsApiResponse;
  return body.notifications ?? [];
}
