export const formatCost = (v: number) =>
  `$${v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const formatNumber = (v: number) =>
  v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}M` : v >= 1_000 ? `${(v / 1_000).toFixed(1)}K` : v.toString();

export const mockUserProjects: Record<string, { userId: string; userName: string; projects: { id: string; name: string }[] }> = {
  "user-001": { userId: "user-001", userName: "Sarah Chen", projects: [{ id: "proj_1", name: "LLM Observability" }, { id: "proj_4", name: "TRIZ" }] },
  "user-002": { userId: "user-002", userName: "Alex Kim", projects: [{ id: "proj_2", name: "Conversational BI" }, { id: "proj_1", name: "LLM Observability" }] },
  "user-003": { userId: "user-003", userName: "Jordan Lee", projects: [{ id: "proj_3", name: "Tableau to Looker" }, { id: "proj_5", name: "Data Export Service" }] },
  "user-004": { userId: "user-004", userName: "Morgan Park", projects: [{ id: "proj_5", name: "Data Export Service" }, { id: "proj_2", name: "Conversational BI" }] },
};

export const mockUserAgents: Record<string, { userId: string; userName: string; agents: { id: string; name: string }[] }> = {
  "user-001": { userId: "user-001", userName: "Sarah Chen", agents: [{ id: "agt_1", name: "code-architect" }, { id: "agt_2", name: "test-generator" }] },
  "user-002": { userId: "user-002", userName: "Alex Kim", agents: [{ id: "agt_3", name: "security-reviewer" }] },
  "user-003": { userId: "user-003", userName: "Jordan Lee", agents: [{ id: "agt_4", name: "refactor-bot" }] },
  "user-004": { userId: "user-004", userName: "Morgan Park", agents: [{ id: "agt_6", name: "api-designer" }] },
};
