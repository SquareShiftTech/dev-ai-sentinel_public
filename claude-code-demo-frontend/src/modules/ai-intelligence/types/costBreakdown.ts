export type NodeType = "organization" | "team" | "project" | "user";

export interface CostMetrics {
  cost: number;
  tokens: number;
  loc: number;
  requests: number;
  errors: number;
  avgLatencyMs?: number;
}

export interface CostBreakdownNode {
  id: string;
  name: string;
  type: NodeType;
  metrics: CostMetrics;
  children?: CostBreakdownNode[];
}
