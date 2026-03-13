/** Document shape from INDEX_USERS (user index with nested user object). */
export interface UserIndexDoc {
  user?: {
    name?: string;
    email?: string;
  };
}

/** User item in GET /api/users response. */
export interface UserResponseItem {
  id: string;
  name: string;
  email: string;
}

/**
 * Document shape from message_evaluation_demo_mock_v1 (or message_evaluation) index.
 */
export interface MessageEvaluationDoc {
  message_id: string;
  parent_message_id?: string;
  team_id?: string;
  team_name?: string;
  organization_name?: string;
  evaluation_completed?: boolean;
  issues_found?: boolean;
  '@timestamp'?: string;
  user?: {
    name?: string;
    email?: string;
    role?: string;
  };
  role?: string;
  project_name?: string;
  agent_name?: string;
  user_prompt?: string;
  model?: string;
  input_tokens?: number;
  output_tokens?: number;
  cache_creation_input_tokens?: number;
  cache_read_input_tokens?: number;
  total_tokens?: number;
  input_cost?: number;
  output_cost?: number;
  cache_read_input_cost?: number;
  cache_creation_input_cost?: number;
  total_cost?: number;
  evaluationResults?: Array<{
    title?: string;
    summary?: string;
    complianceScore?: number;
    severity?: string;
    type?: string;
  }>;
}

/** Trace item in GET /api/traces response. */
export interface TraceResponseItem {
  id: string;
  parent_message_id: string;
  role: string;
  agent: string;
  agentId: string;
  project: string;
  user: string;
  '@timestamp': string;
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

export interface TracesApiResponse {
  requestId: string;
  duration_ms: number;
  traces: TraceResponseItem[];
}

/** Cost attributes: organization level. */
export interface CostOrganization {
  organizationId: string;
  organizationName: string;
  totalCost: number;
  totalTokens: number;
  totalLoc: number;
  teamCount: number;
}

/** Organization with nested teams (for GET /organizations response). */
export interface CostOrganizationWithTeams extends CostOrganization {
  teams: CostTeam[];
}

/** Cost attributes: team level (under an organization). */
export interface CostTeam {
  teamId: string;
  teamName: string;
  totalCost: number;
  totalTokens: number;
  totalLoc: number;
  projectCount: number;
}

/** Cost attributes: project level (under a team). */
export interface CostProject {
  projectId: string;
  projectName: string;
  totalCost: number;
  totalTokens: number;
  totalLoc: number;
  userCount: number;
}

/** Cost attributes: user level (under a project). */
export interface CostUser {
  userId: string;
  userName: string;
  userEmail: string;
  totalCost: number;
  totalTokens: number;
  totalLoc: number;
}

/** Notification severity (index mapping). */
export type NotificationSeverity = 'low' | 'medium' | 'high' | 'critical';

/** Notification event type (index mapping). */
export type NotificationEventType =
  | 'commit'
  | 'deploy'
  | 'security_alert'
  | 'cost_alert'
  | 'policy_violation'
  | 'build_failed'
  | 'review_request'
  | 'approval';

/**
 * Document shape from notifications index (schema).
 * @timestamp, title, issue_summary, remediation, repository, commit_id, file, line_change, severity, author
 */
export interface NotificationIndexDoc {
  '@timestamp'?: string;
  title?: string;
  issue_summary?: string;
  remediation?: string;
  repository?: string;
  commit_id?: string;
  file?: string;
  line_change?: string;
  severity?: string;
  author?: string;
}

/** Notification item in GET /api/notifications response (frontend-compatible, derived from index). */
export interface NotificationResponseItem {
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
  remediation?: string;
  file?: string;
  line_change?: string;
}

/** GET /api/notifications response. */
export interface NotificationsApiResponse {
  requestId: string;
  duration_ms: number;
  notifications: NotificationResponseItem[];
}
