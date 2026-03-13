import express from 'express';
import cors from 'cors';
import Anthropic from '@anthropic-ai/sdk';
import { createESClient } from '../src/config/elastic.mjs';
import dotenv from 'dotenv';
dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const claude = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const es = createESClient();

const WIDGET_CATALOG = {
  'adoption-chart':    { title: 'Adoption by Team',       dataFn: 'queryAdoption' },
  'cost-breakdown':    { title: 'Cost Breakdown',          dataFn: 'queryCostBreakdown' },
  'trend-chart':       { title: 'Daily Trend',             dataFn: 'queryTrend' },
  'model-pie':         { title: 'Model Distribution',      dataFn: 'queryModelDist' },
  'kpi-cards':         { title: 'KPI Summary',             dataFn: 'queryKPIs' },
  'error-trend':       { title: 'Error Trends',            dataFn: 'queryErrors' },
  'top-users':         { title: 'Top Users',               dataFn: 'queryTopUsers' },
  'usecase-breakdown': { title: 'Use Case Breakdown',      dataFn: 'queryUseCases' },
  'hourly-heatmap':    { title: 'Activity Heatmap',        dataFn: 'queryHourlyHeatmap' },
  'latency-chart':     { title: 'Latency Percentiles',     dataFn: 'queryLatencyPercentiles' },
  'cost-per-request':  { title: 'Cost Efficiency',         dataFn: 'queryCostPerRequest' },
  'org-hierarchy':     { title: 'Org Hierarchy',            dataFn: 'queryOrgHierarchy' },
};

const SYSTEM_PROMPT = `You are the query engine for a Claude Observability dashboard.
Convert user questions into widget rendering instructions.

AVAILABLE WIDGETS: ${JSON.stringify(WIDGET_CATALOG)}
USER ROLE: {role}

RESPOND WITH ONLY valid JSON, no markdown:
{
  "widgets": [{ "widgetId": "...", "title": "...", "config": { "timeRange": "14d", "metric": "requests" } }],
  "explanation": "1-2 sentence insight",
  "followUps": ["follow-up question 1", "follow-up question 2"]
}`;

app.post('/api/chat', async (req, res) => {
  const { message, role, history = [] } = req.body;
  try {
    const response = await claude.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1000,
      system: SYSTEM_PROMPT.replace('{role}', role),
      messages: [...history.slice(-6), { role: 'user', content: message }],
    });
    const parsed = JSON.parse(response.content[0].text.replace(/```json|```/g, '').trim());
    res.json({ success: true, ...parsed });
  } catch (err) {
    res.json({ success: false, error: err.message });
  }
});

function roleFilter(role, userId, teamId) {
  switch (role) {
    case 'cxo':
    case 'eng-lead':  return { term: { org_id: 'acme' } };
    case 'team-lead': return { term: { team_id: teamId } };
    case 'engineer':  return { term: { user_id: userId } };
    default:          return { term: { org_id: 'acme' } };
  }
}

function buildFilter(body) {
  const { role, userId, teamId, timeRange = '30d' } = body;
  return [
    roleFilter(role, userId, teamId),
    { range: { '@timestamp': { gte: `now-${timeRange}` } } },
  ];
}

app.post('/api/es/kpis', async (req, res) => {
  try {
    const filter = buildFilter(req.body);
    const [usageRes, costRes] = await Promise.all([
      es.search({ index: 'claude-usage', size: 0, query: { bool: { filter } }, aggs: { totalRequests: { value_count: { field: 'request_id' } }, activeUsers: { cardinality: { field: 'user_id' } }, avgLatency: { avg: { field: 'latency_ms' } } } }),
      es.search({ index: 'claude-costs', size: 0, query: { bool: { filter } }, aggs: { totalCost: { sum: { field: 'total_cost_usd' } } } }),
    ]);
    const aggs = usageRes.aggregations;
    res.json({
      totalRequests: aggs.totalRequests.value,
      totalCost: +costRes.aggregations.totalCost.value.toFixed(2),
      adoptionRate: Math.min(100, Math.round(aggs.activeUsers.value / 30 * 100)),
      avgLatency: Math.round(aggs.avgLatency.value ?? 0),
    });
  } catch (err) {
    console.error('[ES ERROR] /api/es/kpis:', err.message);
    res.status(500).json({ error: 'Elasticsearch query failed', detail: err.message });
  }
});

app.post('/api/es/adoption', async (req, res) => {
  try {
    const filter = buildFilter(req.body);
    const result = await es.search({ index: 'claude-usage', size: 0, query: { bool: { filter } }, aggs: { by_team: { terms: { field: 'team_name', size: 20 }, aggs: { active: { cardinality: { field: 'user_id' } } } } } });
    const TEAM_SIZES = { Platform: 5, Backend: 5, Frontend: 5, 'ML-AI': 5, DevOps: 5, Mobile: 5 };
    const data = result.aggregations.by_team.buckets.map(b => {
      const total = TEAM_SIZES[b.key] ?? 5;
      const active = b.active.value;
      return { team: b.key, active, total, rate: Math.min(100, Math.round(active / total * 100)) };
    });
    res.json(data);
  } catch (err) {
    console.error('[ES ERROR] /api/es/adoption:', err.message);
    res.status(500).json({ error: 'Elasticsearch query failed', detail: err.message });
  }
});

app.post('/api/es/cost-breakdown', async (req, res) => {
  try {
    const filter = buildFilter(req.body);
    const result = await es.search({ index: 'claude-costs', size: 0, query: { bool: { filter } }, aggs: { by_team: { terms: { field: 'team_name', size: 20 }, aggs: { by_model: { terms: { field: 'model', size: 10 }, aggs: { cost: { sum: { field: 'total_cost_usd' } } } } } } } });
    const data = result.aggregations.by_team.buckets.map(tb => {
      const row = { team: tb.key };
      tb.by_model.buckets.forEach(mb => { row[mb.key.replace(/-/g, '_')] = +mb.cost.value.toFixed(2); });
      return row;
    });
    res.json(data);
  } catch (err) {
    console.error('[ES ERROR] /api/es/cost-breakdown:', err.message);
    res.status(500).json({ error: 'Elasticsearch query failed', detail: err.message });
  }
});

app.post('/api/es/trend', async (req, res) => {
  try {
    const { metric = 'requests' } = req.body;
    const filter = buildFilter(req.body);
    const index = metric === 'cost' ? 'claude-costs' : 'claude-usage';
    const subAgg = metric === 'cost' ? { value: { sum: { field: 'total_cost_usd' } } } : metric === 'tokens' ? { value: { sum: { field: 'total_tokens' } } } : { value: { value_count: { field: 'request_id' } } };
    const result = await es.search({ index, size: 0, query: { bool: { filter } }, aggs: { by_day: { date_histogram: { field: '@timestamp', calendar_interval: 'day' }, aggs: subAgg } } });
    const data = result.aggregations.by_day.buckets.map(b => ({
      date: new Date(b.key_as_string).toLocaleDateString('en', { month: 'short', day: 'numeric' }),
      [metric]: metric === 'cost' ? +b.value.value.toFixed(2) : b.value.value,
    }));
    res.json(data);
  } catch (err) {
    console.error('[ES ERROR] /api/es/trend:', err.message);
    res.status(500).json({ error: 'Elasticsearch query failed', detail: err.message });
  }
});

app.post('/api/es/model-distribution', async (req, res) => {
  try {
    const filter = buildFilter(req.body);
    const result = await es.search({ index: 'claude-usage', size: 0, query: { bool: { filter } }, aggs: { by_model: { terms: { field: 'model', size: 10 } } } });
    const DISPLAY = { 'opus-4': 'Opus 4', 'sonnet-4': 'Sonnet 4', 'haiku-4-5': 'Haiku 4.5' };
    const data = result.aggregations.by_model.buckets.map(b => ({ name: DISPLAY[b.key] ?? b.key, value: b.doc_count }));
    res.json(data);
  } catch (err) {
    console.error('[ES ERROR] /api/es/model-distribution:', err.message);
    res.status(500).json({ error: 'Elasticsearch query failed', detail: err.message });
  }
});

app.post('/api/es/errors', async (req, res) => {
  try {
    const filter = buildFilter(req.body);
    const result = await es.search({ index: 'claude-errors', size: 0, query: { bool: { filter } }, aggs: { by_day: { date_histogram: { field: '@timestamp', calendar_interval: 'day' }, aggs: { by_type: { terms: { field: 'error_type', size: 10 } } } } } });
    const data = result.aggregations.by_day.buckets.map(b => {
      const row = { date: new Date(b.key_as_string).toLocaleDateString('en', { month: 'short', day: 'numeric' }) };
      b.by_type.buckets.forEach(tb => { row[tb.key] = tb.doc_count; });
      return row;
    });
    res.json(data);
  } catch (err) {
    console.error('[ES ERROR] /api/es/errors:', err.message);
    res.status(500).json({ error: 'Elasticsearch query failed', detail: err.message });
  }
});

app.post('/api/es/top-users', async (req, res) => {
  try {
    const filter = buildFilter(req.body);
    const [usageRes, costRes] = await Promise.all([
      es.search({ index: 'claude-usage', size: 0, query: { bool: { filter } }, aggs: { by_user: { terms: { field: 'user_name', size: 10, order: { _count: 'desc' } }, aggs: { avgLatency: { avg: { field: 'latency_ms' } } } } } }),
      es.search({ index: 'claude-costs', size: 0, query: { bool: { filter } }, aggs: { by_user: { terms: { field: 'user_name', size: 10 }, aggs: { totalCost: { sum: { field: 'total_cost_usd' } } } } } }),
    ]);
    const costMap = {};
    costRes.aggregations.by_user.buckets.forEach(b => { costMap[b.key] = +b.totalCost.value.toFixed(2); });
    const data = usageRes.aggregations.by_user.buckets.map(b => ({
      user: b.key,
      requests: b.doc_count,
      cost: costMap[b.key] ?? 0,
      latency: Math.round(b.avgLatency.value ?? 0),
    }));
    res.json(data);
  } catch (err) {
    console.error('[ES ERROR] /api/es/top-users:', err.message);
    res.status(500).json({ error: 'Elasticsearch query failed', detail: err.message });
  }
});

app.post('/api/es/use-cases', async (req, res) => {
  try {
    const filter = buildFilter(req.body);
    const result = await es.search({ index: 'claude-usage', size: 0, query: { bool: { filter } }, aggs: { by_use_case: { terms: { field: 'use_case', size: 20, order: { _count: 'desc' } }, aggs: { tokens: { sum: { field: 'total_tokens' } } } } } });
    const data = result.aggregations.by_use_case.buckets.map(b => ({ useCase: b.key, requests: b.doc_count, tokens: b.tokens.value }));
    res.json(data);
  } catch (err) {
    console.error('[ES ERROR] /api/es/use-cases:', err.message);
    res.status(500).json({ error: 'Elasticsearch query failed', detail: err.message });
  }
});

app.post('/api/es/hourly-heatmap', async (req, res) => {
  try {
    const filter = buildFilter(req.body);
    const result = await es.search({ index: 'claude-usage', size: 0, query: { bool: { filter } }, aggs: { by_hour: { date_histogram: { field: '@timestamp', fixed_interval: '1h' } } } });
    const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
    const matrix = Array.from({ length: 24 }, (_, h) => { const row = { hour: h }; DAY_KEYS.forEach(d => { row[d] = 0; }); return row; });
    result.aggregations.by_hour.buckets.forEach(b => {
      const dt = new Date(b.key_as_string);
      matrix[dt.getHours()][DAY_KEYS[dt.getDay()]] = (matrix[dt.getHours()][DAY_KEYS[dt.getDay()]] || 0) + b.doc_count;
    });
    const ordered = matrix.map(row => { const { sun, ...rest } = row; return { ...rest, sat: row.sat, sun }; });
    res.json(ordered);
  } catch (err) {
    console.error('[ES ERROR] /api/es/hourly-heatmap:', err.message);
    res.status(500).json({ error: 'Elasticsearch query failed', detail: err.message });
  }
});

app.post('/api/es/latency-percentiles', async (req, res) => {
  try {
    const filter = buildFilter(req.body);
    const result = await es.search({ index: 'claude-usage', size: 0, query: { bool: { filter } }, aggs: { by_day: { date_histogram: { field: '@timestamp', calendar_interval: 'day' }, aggs: { percentiles: { percentiles: { field: 'latency_ms', percents: [50, 90, 99] } } } } } });
    const data = result.aggregations.by_day.buckets.map(b => ({
      date: new Date(b.key_as_string).toLocaleDateString('en', { month: 'short', day: 'numeric' }),
      p50: Math.round(b.percentiles.values['50.0'] ?? 0),
      p90: Math.round(b.percentiles.values['90.0'] ?? 0),
      p99: Math.round(b.percentiles.values['99.0'] ?? 0),
    }));
    res.json(data);
  } catch (err) {
    console.error('[ES ERROR] /api/es/latency-percentiles:', err.message);
    res.status(500).json({ error: 'Elasticsearch query failed', detail: err.message });
  }
});

app.post('/api/es/cost-per-request', async (req, res) => {
  try {
    const filter = buildFilter(req.body);
    const [costRes, usageRes] = await Promise.all([
      es.search({ index: 'claude-costs', size: 0, query: { bool: { filter } }, aggs: { by_day: { date_histogram: { field: '@timestamp', calendar_interval: 'day' }, aggs: { cost: { sum: { field: 'total_cost_usd' } } } } } }),
      es.search({ index: 'claude-usage', size: 0, query: { bool: { filter } }, aggs: { by_day: { date_histogram: { field: '@timestamp', calendar_interval: 'day' }, aggs: { requests: { value_count: { field: 'request_id' } } } } } }),
    ]);
    const reqMap = {};
    usageRes.aggregations.by_day.buckets.forEach(b => { reqMap[b.key] = b.requests.value; });
    const data = costRes.aggregations.by_day.buckets.filter(b => reqMap[b.key] > 0).map(b => ({
      date: new Date(b.key_as_string).toLocaleDateString('en', { month: 'short', day: 'numeric' }),
      costPerRequest: +(b.cost.value / reqMap[b.key]).toFixed(5),
    }));
    res.json(data);
  } catch (err) {
    console.error('[ES ERROR] /api/es/cost-per-request:', err.message);
    res.status(500).json({ error: 'Elasticsearch query failed', detail: err.message });
  }
});

app.get('/api/health', async (req, res) => {
  try {
    await es.ping();
    res.json({ status: 'ok', elasticsearch: 'connected' });
  } catch (err) {
    res.status(503).json({ status: 'error', elasticsearch: err.message });
  }
});

app.post('/api/es/org-hierarchy', async (req, res) => {
  try {
    const filter = buildFilter(req.body);
    const [usageRes, costRes] = await Promise.all([
      es.search({
        index: 'claude-usage', size: 0,
        query: { bool: { filter } },
        aggs: {
          by_team: {
            terms: { field: 'team_name', size: 20 },
            aggs: {
              requests: { value_count: { field: 'request_id' } },
              avgLatency: { avg: { field: 'latency_ms' } },
              by_user: {
                terms: { field: 'user_name', size: 30 },
                aggs: {
                  requests: { value_count: { field: 'request_id' } },
                  avgLatency: { avg: { field: 'latency_ms' } },
                },
              },
            },
          },
        },
      }),
      es.search({
        index: 'claude-costs', size: 0,
        query: { bool: { filter } },
        aggs: {
          totalCost: { sum: { field: 'total_cost_usd' } },
          by_team: {
            terms: { field: 'team_name', size: 20 },
            aggs: {
              cost: { sum: { field: 'total_cost_usd' } },
              by_user: {
                terms: { field: 'user_name', size: 30 },
                aggs: { cost: { sum: { field: 'total_cost_usd' } } },
              },
            },
          },
        },
      }),
    ]);
    const teamCostMap = {};
    const userCostMap = {};
    costRes.aggregations.by_team.buckets.forEach(tb => {
      teamCostMap[tb.key] = +tb.cost.value.toFixed(2);
      tb.by_user.buckets.forEach(ub => { userCostMap[ub.key] = +ub.cost.value.toFixed(2); });
    });
    const children = usageRes.aggregations.by_team.buckets.map(tb => ({
      id: tb.key, name: tb.key, type: 'team',
      metrics: { requests: tb.requests.value, cost: teamCostMap[tb.key] ?? 0, avgLatency: Math.round(tb.avgLatency.value ?? 0) },
      children: tb.by_user.buckets.map(ub => ({
        id: ub.key, name: ub.key, type: 'user',
        metrics: { requests: ub.requests.value, cost: userCostMap[ub.key] ?? 0, avgLatency: Math.round(ub.avgLatency.value ?? 0) },
        children: [],
      })),
    }));
    const totalRequests = children.reduce((s, t) => s + t.metrics.requests, 0);
    const totalCost = +costRes.aggregations.totalCost.value.toFixed(2);
    res.json({
      id: 'acme', name: 'Acme Corp', type: 'organization',
      metrics: { requests: totalRequests, cost: totalCost },
      children,
    });
  } catch (err) {
    console.error('[ES ERROR] /api/es/org-hierarchy:', err.message);
    res.status(500).json({ error: 'Elasticsearch query failed', detail: err.message });
  }
});

app.listen(3001, () => console.log('Proxy on :3001'));
