import { Client } from '@elastic/elasticsearch';
import config from '../config';
import type { MessageEvaluationDoc, TraceResponseItem } from '../types';

const INDEX = config.indices.messageEvaluationDemo;

function mapSeverityToRiskLevel(severity: string | undefined): string {
  if (!severity) return 'LOW';
  const s = severity.toUpperCase();
  if (s === 'CRITICAL') return 'CRITICAL';
  if (s === 'HIGH') return 'HIGH';
  if (s === 'MEDIUM') return 'MEDIUM';
  return 'LOW';
}

function docToTrace(doc: MessageEvaluationDoc): TraceResponseItem {
  const results = doc.evaluationResults ?? [];
  const complianceScore =
    results.length > 0
      ? Math.round(
          results.reduce((sum, r) => sum + (r.complianceScore ?? 0), 0) / results.length
        )
      : 100;
  const violatedPolicies = results
    .filter((r) => (r.complianceScore ?? 100) < 80)
    .map((r) => ({ name: r.title ?? '', severity: r.severity ?? 'MEDIUM' }));
  const worstSeverity = results.reduce<string | null>((acc, r) => {
    const sev = r.severity ?? 'LOW';
    const order = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1 };
    if (!acc) return sev;
    return order[sev as keyof typeof order] > order[acc as keyof typeof order] ? sev : acc;
  }, null);
  const riskLevel = mapSeverityToRiskLevel(worstSeverity ?? 'LOW');

  const userEmail =
    typeof doc.user === 'object' && doc.user?.email
      ? doc.user.email
      : typeof doc.user === 'string'
        ? doc.user
        : '';

  return {
    id: doc.message_id ?? '',
    parent_message_id: doc.parent_message_id ?? '',
    role: doc.role ?? 'user',
    agent: doc.agent_name ?? 'unknown',
    agentId: doc.team_id ?? `agent-${(doc.agent_name ?? 'unknown').replace(/\s+/g, '-').toLowerCase()}`,
    project: doc.project_name ?? '',
    user: userEmail,
    '@timestamp': doc['@timestamp'] ?? new Date().toISOString(),
    inputTokens: doc.input_tokens ?? 0,
    outputTokens: doc.output_tokens ?? 0,
    totalTokens: doc.total_tokens ?? 0,
    cost: doc.total_cost ?? 0,
    Model: doc.model ?? '',
    userPrompt: doc.user_prompt ?? '',
    modelResponse: '',
    toolCalls: [],
    compliance: {
      complianceScore,
      description: '',
      riskLevel,
      violatedPolicies,
    },
  };
}

export async function fetchAllTraces(client: Client): Promise<TraceResponseItem[]> {
  const all: TraceResponseItem[] = [];
  let from = 0;
  const size = 500;

  for (;;) {
    const response = await client.search({
      index: INDEX,
      body: {
        from,
        size,
        query: { match_all: {} },
        sort: [{ '@timestamp': 'desc' }],
      },
    });

    const hits = (response.hits.hits ?? []) as Array<{ _source: MessageEvaluationDoc }>;
    if (hits.length === 0) break;

    for (const hit of hits) {
      all.push(docToTrace(hit._source));
    }
    if (hits.length < size) break;
    from += size;
  }

  return all;
}
