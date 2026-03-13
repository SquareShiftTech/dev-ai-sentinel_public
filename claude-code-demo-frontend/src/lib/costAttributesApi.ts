/**
 * API client for Cost Attributes and Traces (claude-code-demo-backend).
 * Base URL: VITE_CLAUDE_CODE_DEMO_API_URL (default http://localhost:5010)
 */

import type { CostBreakdownNode } from "@/modules/ai-intelligence/types/costBreakdown";
import type { TraceDetailResponse, RiskLevel } from "@/lib/claudeCodeObservabilityApi";

const getBaseUrl = (): string => {
  const url = import.meta.env.VITE_CLAUDE_CODE_DEMO_API_URL;
  return typeof url === "string" && url.trim()
    ? url.trim().replace(/\/$/, "")
    : "http://localhost:5010";
};

async function request<T>(path: string): Promise<T> {
  const base = getBaseUrl();
  const url = `${base}${path.startsWith("/") ? path : `/${path}`}`;
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = (data as { error?: string; detail?: string })?.detail ?? (data as { error?: string })?.error ?? res.statusText;
    throw new Error(message);
  }
  return data as T;
}

function metrics(cost: number, tokens: number, loc: number) {
  return { cost, tokens, loc, requests: 0, errors: 0 };
}

export interface CostTeamFromApi {
  teamId: string;
  teamName: string;
  totalCost: number;
  totalTokens: number;
  totalLoc: number;
  projectCount: number;
}

export interface CostOrganizationsResponse {
  organizations: Array<{
    organizationId: string;
    organizationName: string;
    totalCost: number;
    totalTokens: number;
    totalLoc: number;
    teamCount: number;
    teams?: CostTeamFromApi[];
  }>;
}

export interface CostTeamsResponse {
  teams: Array<{
    teamId: string;
    teamName: string;
    totalCost: number;
    totalTokens: number;
    totalLoc: number;
    projectCount: number;
  }>;
}

export interface CostProjectsResponse {
  projects: Array<{
    projectId: string;
    projectName: string;
    totalCost: number;
    totalTokens: number;
    totalLoc: number;
    userCount: number;
  }>;
}

export interface CostUsersResponse {
  users: Array<{
    userId: string;
    userName: string;
    userEmail: string;
    totalCost: number;
    totalTokens: number;
    totalLoc: number;
  }>;
}

export interface DemoUserItem {
  id: string;
  name: string;
  email: string;
}

export interface DemoUsersResponse {
  users: DemoUserItem[];
}

export const costAttributesApi = {
  /** Fetch all users from GET /api/users (INDEX_USERS index). */
  async getUsersList(): Promise<DemoUserItem[]> {
    const data = await request<DemoUsersResponse>("/api/users");
    return data.users ?? [];
  },

  async getOrganizations(): Promise<CostOrganizationsResponse> {
    return request<CostOrganizationsResponse>("/api/cost-attributes/organizations");
  },

  async getTeams(organizationName: string): Promise<CostTeamsResponse> {
    return request<CostTeamsResponse>(
      `/api/cost-attributes/organizations/${encodeURIComponent(organizationName)}/teams`
    );
  },

  async getProjects(organizationName: string, teamId: string): Promise<CostProjectsResponse> {
    return request<CostProjectsResponse>(
      `/api/cost-attributes/organizations/${encodeURIComponent(organizationName)}/teams/${encodeURIComponent(teamId)}/projects`
    );
  },

  async getUsers(
    organizationName: string,
    teamId: string,
    projectName: string
  ): Promise<CostUsersResponse> {
    return request<CostUsersResponse>(
      `/api/cost-attributes/organizations/${encodeURIComponent(organizationName)}/teams/${encodeURIComponent(teamId)}/projects/${encodeURIComponent(projectName)}/users`
    );
  },
};

function teamToNode(t: CostTeamFromApi): CostBreakdownNode {
  return {
    id: t.teamId,
    name: t.teamName,
    type: "team" as const,
    metrics: metrics(t.totalCost, t.totalTokens, t.totalLoc),
    children: undefined,
  };
}

export function mapOrganizationsToNodes(res: CostOrganizationsResponse): CostBreakdownNode[] {
  return (res.organizations ?? []).map((o) => ({
    id: o.organizationId,
    name: o.organizationName,
    type: "organization" as const,
    metrics: metrics(o.totalCost, o.totalTokens, o.totalLoc),
    children: o.teams?.length ? o.teams.map(teamToNode) : undefined,
  }));
}

export function mapTeamsToNodes(res: CostTeamsResponse): CostBreakdownNode[] {
  return (res.teams ?? []).map((t) => ({
    id: t.teamId,
    name: t.teamName,
    type: "team" as const,
    metrics: metrics(t.totalCost, t.totalTokens, t.totalLoc),
    children: undefined,
  }));
}

export function mapProjectsToNodes(res: CostProjectsResponse): CostBreakdownNode[] {
  return (res.projects ?? []).map((p) => ({
    id: p.projectId,
    name: p.projectName,
    type: "project" as const,
    metrics: metrics(p.totalCost, p.totalTokens, p.totalLoc),
    children: undefined,
  }));
}

export function mapUsersToNodes(res: CostUsersResponse): CostBreakdownNode[] {
  return (res.users ?? []).map((u) => ({
    id: u.userId,
    name: u.userName || u.userEmail,
    type: "user" as const,
    metrics: metrics(u.totalCost, u.totalTokens, u.totalLoc),
    children: undefined,
  }));
}

// --- Demo traces API (same backend) ---

export interface DemoTraceItem {
  id: string;
  parent_message_id: string;
  role: string;
  agent: string;
  agentId: string;
  project: string;
  user: string;
  "@timestamp": string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  cost: number;
  Model: string;
  userPrompt: string;
  modelResponse: string;
  toolCalls: Array<{ tool: string; duration: number; status: string }>;
  compliance: {
    complianceScore: number;
    description: string;
    riskLevel: string;
    violatedPolicies: Array<{ name: string; severity: string }>;
  };
}

export interface DemoTracesResponse {
  requestId: string;
  duration_ms: number;
  traces: DemoTraceItem[];
}

export async function fetchDemoTraces(): Promise<DemoTraceItem[]> {
  try {
    const data = await request<DemoTracesResponse>("/api/traces");
    return data.traces ?? [];
  } catch {
    return [];
  }
}

/** Map demo trace to TraceDetailResponse shape used by Trace Intelligence UI. */
export function demoTraceToDetail(t: DemoTraceItem): TraceDetailResponse {
  return {
    id: t.id,
    parent_message_id: t.parent_message_id,
    role: t.role,
    agent: t.agent,
    agentId: t.agentId,
    project: t.project,
    user: t.user,
    "@timestamp": t["@timestamp"],
    inputTokens: t.inputTokens,
    outputTokens: t.outputTokens,
    totalTokens: t.totalTokens,
    cost: t.cost,
    userPrompt: t.userPrompt,
    modelResponse: t.modelResponse,
    agentPrompt: t.modelResponse,
    compliance: t.compliance
      ? {
          complianceScore: t.compliance.complianceScore,
          riskLevel: t.compliance.riskLevel as RiskLevel,
          violatedPolicies: t.compliance.violatedPolicies ?? [],
        }
      : undefined,
  };
}
