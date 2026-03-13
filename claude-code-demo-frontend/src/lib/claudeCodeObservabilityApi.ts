/**
 * API client for Claude Code Observability backend.
 * Base URL: VITE_CLAUDE_CODE_OBSERVABILITY_API_URL (default http://localhost:5002)
 */

const getBaseUrl = (): string => {
  const url = import.meta.env.VITE_CLAUDE_CODE_OBSERVABILITY_API_URL;
  return typeof url === "string" && url.trim() ? url.trim().replace(/\/$/, "") : "http://localhost:5002";
};

export type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export interface TraceDetailResponse {
  id: string;
  parent_message_id?: string;
  role?: string;
  agent: string;
  agentId: string;
  project: string;
  user: string;
  "@timestamp"?: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  cost: number;
  userPrompt?: string;
  modelResponse?: string;
  agentPrompt?: string;
  compliance?: {
    complianceScore: number;
    riskLevel: RiskLevel;
    violatedPolicies: Array<{ name: string; severity: string }>;
  };
  issues_found?: boolean;
  riskScore?: RiskLevel;
}

export interface ListUserResponse {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface TracesByProjectResponse {
  traces: TraceDetailResponse[];
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const base = getBaseUrl();
  const url = `${base}${path.startsWith("/") ? path : `/${path}`}`;
  const res = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = (data?.error as { message?: string })?.message ?? data?.message ?? res.statusText;
    throw new Error(message);
  }
  return data as T;
}

export const observabilityApi = {
  async getUsers(): Promise<ListUserResponse[]> {
    return request<ListUserResponse[]>("/claude-code-observability/users");
  },
  async getTracesByUser(userEmail: string): Promise<TraceDetailResponse[]> {
    const data = await request<TracesByProjectResponse>(
      `/claude-code-observability/${encodeURIComponent(userEmail)}/traces`
    );
    return data?.traces ?? [];
  },
};
