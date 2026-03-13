import { Client } from '@elastic/elasticsearch';
import config from '../config';
import type {
  NotificationIndexDoc,
  NotificationResponseItem,
  NotificationSeverity,
  NotificationEventType,
} from '../types';

const INDEX = config.indices.notifications;

function normalizeSeverity(value: string | undefined): NotificationSeverity {
  if (!value) return 'low';
  const s = value.toLowerCase();
  if (s === 'critical' || s === 'high' || s === 'medium' || s === 'low') return s as NotificationSeverity;
  return 'low';
}

/** Derive event_type from title (e.g. github_secret_exposure -> security_alert). */
function eventTypeFromTitle(title: string | undefined): NotificationEventType {
  if (!title) return 'security_alert';
  const t = title.toLowerCase().replace(/\s+/g, '_');
  if (t.includes('secret') || t.includes('exposure') || t.includes('key') || t.includes('security'))
    return 'security_alert';
  if (t.includes('cost') || t.includes('spend')) return 'cost_alert';
  if (t.includes('policy') || t.includes('violation')) return 'policy_violation';
  if (t.includes('build') || t.includes('fail')) return 'build_failed';
  if (t.includes('commit')) return 'commit';
  if (t.includes('deploy')) return 'deploy';
  if (t.includes('review')) return 'review_request';
  if (t.includes('approval')) return 'approval';
  return 'security_alert';
}

function docToNotification(doc: NotificationIndexDoc, esId?: string): NotificationResponseItem {
  const id = esId ?? '';
  const timestamp = doc['@timestamp'] ?? new Date().toISOString();
  const summary = doc.issue_summary ?? '';
  const author = doc.author ?? '';
  const parts: string[] = [];
  if (doc.remediation?.trim()) parts.push(doc.remediation.trim());
  if (doc.file?.trim()) parts.push(`File: ${doc.file.trim()}`);
  if (doc.line_change?.trim()) parts.push(`Line change: ${doc.line_change.trim()}`);
  const detailedMessage = parts.length > 0 ? parts.join('\n\n') : undefined;

  const out: NotificationResponseItem = {
    id,
    title: doc.title ?? '',
    summary,
    timestamp,
    event_type: eventTypeFromTitle(doc.title),
    repository: doc.repository ?? '',
    commit_id: doc.commit_id ?? '',
    user_name: author,
    author,
    severity: normalizeSeverity(doc.severity),
    ...(detailedMessage ? { detailedMessage } : {}),
    ...(doc.remediation ? { remediation: doc.remediation } : {}),
    ...(doc.file ? { file: doc.file } : {}),
    ...(doc.line_change ? { line_change: doc.line_change } : {}),
  };
  return out;
}

/** Mapping for the notifications index (schema: @timestamp, title, issue_summary, remediation, repository, commit_id, file, line_change, severity, author). */
const NOTIFICATIONS_INDEX_MAPPING = {
  mappings: {
    properties: {
      '@timestamp': { type: 'date' },
      title: { type: 'keyword' },
      issue_summary: { type: 'text' },
      remediation: { type: 'text' },
      repository: { type: 'keyword' },
      commit_id: { type: 'keyword' },
      file: { type: 'keyword' },
      line_change: { type: 'text' },
      severity: { type: 'keyword' },
      author: { type: 'keyword' },
    },
  },
} as const;

function isIndexNotFound(err: unknown): boolean {
  const msg = (err as Error).message ?? String(err);
  return msg.includes('index_not_found') || msg.includes('no such index');
}

function isResourceAlreadyExists(err: unknown): boolean {
  const msg = (err as Error).message ?? String(err);
  return msg.includes('resource_already_exists') || msg.includes('already_exists');
}

/**
 * Creates the notifications index with the schema mapping if it does not exist.
 * Idempotent: safe to call when the index already exists.
 */
export async function ensureNotificationsIndex(client: Client): Promise<void> {
  try {
    await client.indices.create({
      index: INDEX,
      body: NOTIFICATIONS_INDEX_MAPPING,
    });
  } catch (err) {
    if (isResourceAlreadyExists(err)) return;
    throw err;
  }
}

/**
 * Fetches all notifications from the notifications index.
 * If the index does not exist, creates it with the schema mapping and returns an empty array.
 */
export async function fetchAllNotifications(client: Client): Promise<NotificationResponseItem[]> {
  const all: NotificationResponseItem[] = [];
  let from = 0;
  const size = 500;

  try {
    for (;;) {
      const response = await client.search({
        index: INDEX,
        body: {
          from,
          size,
          query: { match_all: {} },
          sort: [{ '@timestamp': { unmapped_type: 'date', order: 'desc' } }],
        },
      });

      const hits = (response.hits.hits ?? []) as Array<{ _id: string; _source: NotificationIndexDoc }>;
      if (hits.length === 0) break;

      for (const hit of hits) {
        all.push(docToNotification(hit._source, hit._id));
      }
      if (hits.length < size) break;
      from += size;
    }
  } catch (err) {
    if (isIndexNotFound(err)) {
      await ensureNotificationsIndex(client);
      return [];
    }
    throw err;
  }

  return all;
}
