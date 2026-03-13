# Claude Code Demo — CLAUDE.md

Multi-service AI observability platform. Three main features: **AI Monitoring Dashboard** (12-widget role-based analytics), **Trace Intelligence** (prompt/response audit with compliance scoring), and **AI Intelligence** (hierarchical cost attribution). Two independent services share one Elasticsearch cluster.

---

## Services at a Glance

| Service | Path | Port | Stack |
|---|---|---|---|
| **Frontend** | `claude-code-demo-frontend/` | 5173 (Vite) + 3001 (proxy) | React 18 + Vite + TypeScript + TailwindCSS |
| **Backend** | `claude-code-demo-backend/` | 5010 | Node.js + TypeScript + Express |

Both services must run simultaneously for full functionality.

---

## Commands

### Frontend (`claude-code-demo-frontend/`)
```bash
npm run dev:full   # Start Vite + proxy together (preferred) — concurrently
npm run dev        # Vite dev server only → http://localhost:5173
npm run proxy      # Express proxy only  → http://localhost:3001
npm run build      # Production build → dist/
```

### Backend (`claude-code-demo-backend/`)
```bash
npm run dev        # ts-node-dev with hot reload → http://localhost:5010
npm run build      # Compile TypeScript → dist/
npm run start      # Run compiled dist/index.js
```

### Elasticsearch seed (run from `claude-code-demo-frontend/`)
```bash
npm run es:create    # Create indices with mappings
npm run es:seed      # Seed 7,000+ documents (30 days)
npm run es:verify    # Verify counts/shape
npm run es:setup     # All three in sequence

# Standalone (no npm deps required):
npm run es:generate                       # Generate NDJSON bulk files → scripts/es/
./scripts/es/02-curl-create-indices.sh    # Create indices via curl
./scripts/es/04-curl-bulk-ingest.sh       # Ingest NDJSON via curl _bulk API
```

---

## Environment Variables

### Frontend proxy — `claude-code-demo-frontend/.env`
```bash
# Elasticsearch — pick ONE connection method:
ELASTIC_CLOUD_ID=my-deployment:base64...          # Option A: Cloud ID
ELASTIC_URL=https://my-deployment.es.cloud.es.io  # Option B: Direct URL

# Auth — pick ONE:
ELASTIC_API_KEY=base64EncodedApiKey==             # Option A: API key (preferred)
ELASTIC_USERNAME=elastic                           # Option B: username
ELASTIC_PASSWORD=changeme                          #           password

# Claude API — required for /api/chat endpoint
ANTHROPIC_API_KEY=sk-ant-...
```

### Backend — `claude-code-demo-backend/.env`
```bash
PORT=5010
HOST=0.0.0.0
NODE_ENV=development

# Elasticsearch (note: different var names from frontend)
ELASTICSEARCH_URL=https://my-deployment.es.cloud.es.io
ELASTICSEARCH_USERNAME=elastic
ELASTICSEARCH_PASSWORD=changeme
ELASTICSEARCH_TIMEOUT=30000

# Index names (defaults shown)
INDEX_MESSAGE_EVALUATION_DEMO=message_evaluation_demo_mock_v1
INDEX_USERS=claude-code-users
INDEX_CLAUDE_CODE_OBSERVABILITY_POLICIES=claude_code_observability_policies
```

> **Important:** Frontend uses `ELASTIC_URL` / `ELASTIC_USERNAME`. Backend uses `ELASTICSEARCH_URL` / `ELASTICSEARCH_USERNAME`. These are different env var names for different clients — do not mix them up.

For standalone curl scripts, use shell env vars:
```bash
export ES_URL="https://your-deployment.es.cloud.es.io:443"
export ES_API_KEY="your-api-key"
```

---

## Architecture

```
claude-code-demo-frontend/
├── src/
│   ├── App.tsx                          Router + context providers (Auth, User, AIMonitoring)
│   ├── pages/
│   │   ├── LoginPage.tsx                Auth entry point
│   │   ├── AIMonitoringPage.tsx         12-widget role-based dashboard
│   │   ├── TraceIntelligencePage.tsx    Trace/prompt list with project filters + compliance
│   │   └── TraceDetailPage.tsx          Individual trace drill-down
│   ├── modules/ai-intelligence/
│   │   ├── pages/AIIntelligencePage.tsx Cost breakdown hierarchical UI
│   │   ├── components/cost/             CostBreakdownTab, CostNodeGraph, CostSummaryCards
│   │   ├── components/chat/             ChatPanel (tile composer), TileGrid, TileCard
│   │   ├── services/aiIntelligence.api.ts  Chat/tile intent parsing (mock)
│   │   └── hooks/useCostBreakdown.ts    Cost data fetching
│   ├── ai-monitoring/
│   │   ├── Dashboard.jsx                Role-aware widget grid + chat sidebar
│   │   ├── WidgetGrid.jsx               Lazy-loads 12 widget types + data dispatch
│   │   ├── ChatPanel.jsx                Chat UI → intent parsing → widget composer
│   │   ├── data/
│   │   │   ├── esClient.js              Proxy client with mock fallback (USE_MOCK toggle)
│   │   │   └── mockData.js              Mock generators for all 12 widgets
│   │   └── widgets/                     12 chart/table components
│   ├── components/
│   │   ├── AppLayout.tsx                Sidebar + top nav shell
│   │   ├── AppSidebar.tsx               Left navigation
│   │   ├── TopNavBar.tsx                Role selector + persona switcher
│   │   ├── TracesTabView.tsx            Trace list with filters
│   │   ├── TraceMetadataPanel.tsx       Trace detail drawer
│   │   └── ui/                          Radix UI (Button, Checkbox, Popover, Calendar…)
│   ├── contexts/
│   │   ├── AuthContext.tsx              Login/session state
│   │   ├── UserContext.tsx              Currently viewed user
│   │   └── AIMonitoringContext.tsx      viewerRole, activeTab, tab visibility rules
│   └── lib/
│       ├── costAttributesApi.ts         Backend API client (traces, users, cost hierarchy)
│       └── mockData.ts                  Shared mock generators
├── server/
│   └── proxy.js                         Express :3001 — /api/chat + /api/es/*
├── src/config/
│   └── elastic.mjs                      ES client factory (reads ELASTIC_* vars)
└── scripts/
    ├── create-indices.mjs / seed-data.mjs / verify-data.mjs
    └── es/                              Curl scripts + NDJSON bulk files

claude-code-demo-backend/
└── src/
    ├── index.ts                         Express app :5010 + middleware
    ├── routes/                          tracesRoutes, costAttributesRoutes, usersRoutes
    ├── services/                        tracesService, costAttributesService, usersService
    ├── config/                          Elasticsearch client (v8), env config
    ├── middleware/                      requestId, errorHandler, cors
    └── types/                           TypeScript interfaces
```

---

## Feature 1: AI Monitoring Dashboard

**Page:** `AIMonitoringPage.tsx` → `ai-monitoring/Dashboard.jsx`

Role-based widget dashboard backed by the Express proxy and Elasticsearch. `USE_MOCK` in `esClient.js` controls whether real ES queries are attempted.

### Toggle mock vs real data

`claude-code-demo-frontend/src/ai-monitoring/data/esClient.js` line 2:
```js
const USE_MOCK = false;  // true = always mock, false = ES with silent mock fallback
```

### Elasticsearch indices (AI Monitoring)

| Index | Purpose | Key fields |
|---|---|---|
| `claude-usage` | Every API request | `@timestamp`, `user_id`, `team_id`, `model`, `input_tokens`, `output_tokens`, `latency_ms`, `success`, `use_case` |
| `claude-costs` | Cost per request | `@timestamp`, `team_id`, `model`, `input_cost_usd`, `output_cost_usd`, `total_cost_usd`, `cost_center` |
| `claude-errors` | Failed requests only | `@timestamp`, `team_id`, `error_type`, `status_code`, `retry_count` |

### Role-based ES filtering

| Role | Filter |
|---|---|
| `cxo` | `term: { org_id: 'acme' }` — sees everything |
| `eng-lead` | `term: { org_id: 'acme' }` — sees everything |
| `team-lead` | `term: { team_id: teamId }` — scoped to their team |
| `engineer` | `term: { user_id: userId }` — scoped to themselves |

### Seed data reference

- **Org:** Acme Corp (`org_id: acme`)
- **Teams (6):** platform, backend, frontend, ml-ai, devops, mobile
- **Users (30):** u01–u30, 5 per team — cxo × 2, eng-lead × 4, team-lead × 6, engineer × 18
- **Models:** opus-4 (15%), sonnet-4 (55%), haiku-4-5 (30%)
- **Cost rates per 1M tokens:** opus-4 $15/$75, sonnet-4 $3/$15, haiku-4-5 $0.25/$1.25
- **30 days:** weekdays 200-280 req/day, weekends 60-100, +45% growth trend

### Widget Registry

All 12 widgets must be registered in both `widgetComponents` and `fetchers` in `WidgetGrid.jsx`.

| `widgetId` | Component | Data function | Chart type |
|---|---|---|---|
| `kpi-cards` | `KPICards` | `queryKPIs` | 4-card grid |
| `adoption-chart` | `AdoptionChart` | `queryAdoption` | Horizontal bar |
| `cost-breakdown` | `CostBreakDown` | `queryCostBreakdown` | Stacked bar |
| `trend-chart` | `TrendChart` | `queryTrend` | Area (metric prop: requests/cost/tokens) |
| `model-pie` | `ModelPie` | `queryModelDist` | Donut pie |
| `error-trend` | `ErrorTrend` | `queryErrors` | Stacked area (5 error types) |
| `top-users` | `TopUsersTable` | `queryTopUsers` | HTML table with inline bars |
| `usecase-breakdown` | `UseCaseBreakdown` | `queryUseCases` | Horizontal bar |
| `hourly-heatmap` | `HourlyHeatmap` | `queryHourlyHeatmap` | Pure CSS grid (no Recharts) |
| `latency-chart` | `LatencyChart` | `queryLatencyPercentiles` | Multi-line (p50/p90/p99) |
| `cost-per-request` | `CostPerRequest` | `queryCostPerRequest` | Area with avg reference line |
| `org-hierarchy` | `OrgHierarchyTree` | `queryOrgHierarchy` | Recursive tree with detail panel |

### Adding a new widget

1. Create `src/ai-monitoring/widgets/MyWidget.jsx` — use `.widget-card` + `.widget-title` CSS classes
2. Add mock generator to `src/ai-monitoring/data/mockData.js`
3. Add `queryMyWidget` to `src/ai-monitoring/data/esClient.js` (proxy call + mock fallback)
4. Add `POST /api/es/my-widget` to `server/proxy.js`
5. Register in `WidgetGrid.jsx`: `widgetComponents` + `fetchers`
6. Add keyword triggers to `ChatPanel.jsx` `localIntentParse()`
7. Add to relevant role defaults in `AIMonitoringContext.tsx`

### `span: 'full'` config

```js
{ widgetId: 'kpi-cards', title: 'Executive Summary', config: { span: 'full' } }
```
`WidgetGrid.jsx` applies `style={{ gridColumn: '1 / -1' }}` when `config.span === 'full'`.

### OrgHierarchyTree (`org-hierarchy`)

Full-width widget (`src/ai-monitoring/widgets/OrgHierarchyTree.jsx`). Uses embedded `MOCK_ORG` (37-node static tree) when `data` prop is `null` (proxy down or `USE_MOCK = true`).

- **Tree structure** — org → team → user; nodes click-to-expand, click-to-select
- **Detail panel** — click any node → inline metric row (requests, cost, avgLatency)
- **Search** — text input dims non-matching nodes to 35% opacity
- **Badges** — req count (`--cyan`), cost (`--amber`), avg latency (`--violet`) shown per node
- **Node colours** — `var(--amber)` organization, `var(--cyan)` team, `var(--violet)` user
- **`queryOrgHierarchy`** returns `null` on fallback; `null` triggers the embedded mock (no separate mock generator needed in `mockData.js`)

### Proxy Endpoints (AI Monitoring)

All accept `POST { role, userId, teamId, orgId, timeRange }`. Default `timeRange = '30d'`.

| Endpoint | Indices | Returns |
|---|---|---|
| `POST /api/es/kpis` | usage + costs | `{ totalRequests, totalCost, adoptionRate, avgLatency }` |
| `POST /api/es/adoption` | usage | `[{ team, active, total, rate }]` |
| `POST /api/es/cost-breakdown` | costs | `[{ team, opus_4, sonnet_4, haiku_4_5 }]` |
| `POST /api/es/trend` | usage or costs | `[{ date, requests\|cost\|tokens }]` — driven by `metric` param |
| `POST /api/es/model-distribution` | usage | `[{ name, value }]` |
| `POST /api/es/errors` | errors | `[{ date, rate_limit, context_length, server_error, timeout, auth_error }]` |
| `POST /api/es/top-users` | usage + costs | `[{ user, requests, cost, latency }]` |
| `POST /api/es/use-cases` | usage | `[{ useCase, requests, tokens }]` |
| `POST /api/es/hourly-heatmap` | usage | `[{ hour, mon, tue, … sun }]` 24 rows |
| `POST /api/es/latency-percentiles` | usage | `[{ date, p50, p90, p99 }]` |
| `POST /api/es/cost-per-request` | costs + usage | `[{ date, costPerRequest }]` |
| `POST /api/es/org-hierarchy` | usage + costs | nested tree `{ id, name, type, children[], metrics }` — org → team → user |
| `POST /api/chat` | — | `{ widgets, explanation, followUps }` via Anthropic SDK (Claude Sonnet) |
| `GET /api/health` | — | `{ status: 'ok', elasticsearch: 'connected' }` or 503 on ES failure |

All endpoints return `{ error, detail }` with HTTP 500 on failure.

### Chat Endpoint

`/api/chat` calls the **Anthropic SDK directly** (`@anthropic-ai/sdk`). Requires `ANTHROPIC_API_KEY` in `claude-code-demo-frontend/.env`.

```js
const claude = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const response = await claude.messages.create({
  model: 'claude-sonnet-4-20250514',
  max_tokens: 1000,
  system: SYSTEM_PROMPT.replace('{role}', role),
  messages: [...history.slice(-6), { role: 'user', content: message }],
});
```

### Default Dashboards per Role

| Role | Widgets (in order) |
|---|---|
| `cxo` | org-hierarchy (full), kpi-cards (full), adoption-chart, trend-chart (cost), cost-per-request, usecase-breakdown, hourly-heatmap, model-pie |
| `eng-lead` | org-hierarchy (full), cost-breakdown, model-pie, error-trend, latency-chart, top-users, usecase-breakdown, trend-chart (requests) |
| `team-lead` | org-hierarchy (full), adoption-chart, trend-chart (requests), top-users, cost-breakdown, error-trend, latency-chart |
| `engineer` | kpi-cards (full), trend-chart (requests), model-pie, latency-chart, cost-per-request |

Chat-requested widgets are prepended (newest on top). Layouts persisted per tab in `localStorage` under `claude-demo-layouts` as `{ [tabId]: widgetArray }`.

### Role-Scoped Tab Visibility

Managed in `AIMonitoringContext.tsx`.

| `viewerRole` | Visible tabs |
|---|---|
| `cxo` | CXO · Eng Lead · Team Lead · Engineer |
| `eng-lead` | Eng Lead · Team Lead · Engineer |
| `team-lead` | Team Lead · Engineer |
| `engineer` | Engineer only |

- `viewerRole` — logged-in persona; drives ES query scoping and tab visibility; resets `activeTab` on change
- `activeTab` — currently viewed dashboard tab; can differ from `viewerRole`
- `ChatPanel` receives both and keys suggestion chips on `activeTab` so chips update when switching tabs

---

## Feature 2: Trace Intelligence

**Page:** `TraceIntelligencePage.tsx` + `TraceDetailPage.tsx`

Fetches all AI prompt/response traces from the backend. Shows compliance scoring, risk levels, and violated policies. Backed entirely by the **backend service** (port 5010).

### Elasticsearch index (Traces)

**Index:** `message_evaluation_demo_mock_v1` (configurable via `INDEX_MESSAGE_EVALUATION_DEMO`)

**Key fields used:**
- `role`, `agent`, `agentId`, `project`, `user`
- `@timestamp`
- `inputTokens`, `outputTokens`, `totalTokens`, `cost`
- `userPrompt`, `modelResponse`, `toolCalls`
- `evaluationResults[]` — array of `{ name, severity, passed }` — drives compliance scoring

### Compliance scoring

Calculated in `tracesService` from `evaluationResults`:
- `complianceScore` — percentage of policies passed (0–100)
- `riskLevel` — derived from failed policy severity
- `violatedPolicies` — list of `{ name, severity }` where `passed === false`

### Backend API (Traces)

| Endpoint | Method | Returns |
|---|---|---|
| `GET /api/traces` | GET | `TraceResponseItem[]` — all traces with compliance data (size=500) |
| `GET /api/users` | GET | `{ users: [{ id, name, email }] }` |
| `GET /health` | GET | `{ status, timestamp, services: { elasticsearch } }` |

### Frontend API client

`claude-code-demo-frontend/src/lib/costAttributesApi.ts`:
- `fetchDemoTraces()` → calls `GET http://localhost:5010/api/traces`
- `getUsersList()` → calls `GET http://localhost:5010/api/users`
- `demoTraceToDetail(trace)` — maps `DemoTraceItem` → `TraceDetailResponse` for the UI

---

## Feature 3: AI Intelligence (Cost Attribution)

**Page:** `modules/ai-intelligence/pages/AIIntelligencePage.tsx`

Hierarchical cost breakdown: Organization → Teams → Projects → Users. Expandable tree with metrics. Backed by the **backend service** (port 5010).

### Elasticsearch index (Cost)

Uses `message_evaluation_demo_mock_v1` (same index as traces). Cost hierarchy built via multi-level ES aggregations.

### Backend API (Cost Attributes)

| Endpoint | Returns |
|---|---|
| `GET /api/cost-attributes/organizations` | All orgs with nested teams + metrics |
| `GET /api/cost-attributes/organizations/:org/teams` | Teams in org with metrics |
| `GET /api/cost-attributes/organizations/:org/teams/:teamId/projects` | Projects in team |
| `GET /api/cost-attributes/organizations/:org/teams/:teamId/projects/:project/users` | Users in project |

Each level returns: `totalCost`, `totalTokens`, `count` (teamCount / projectCount / userCount).

### Cost node shape

```ts
{
  id, name, type,       // 'organization' | 'team' | 'project' | 'user'
  totalCost, totalTokens,
  teamCount | projectCount | userCount,
  children?: CostBreakdownNode[]
}
```

### Frontend API client

`claude-code-demo-frontend/src/lib/costAttributesApi.ts`:
- `getOrganizations()`, `getTeams(org)`, `getProjects(org, team)`, `getUsers(org, team, project)`
- `mapOrganizationsToNodes()`, `mapTeamsToNodes()` — shape data for the tree component

---

## CSS Design System

All colours in `:root` in `claude-code-demo-frontend/src/ai-monitoring/App.css`. Never hardcode hex values in components.

```css
--bg:     #05080f   /* page background */
--panel:  #0c1220   /* sidebar, header */
--card:   #111a2e   /* widget card background */
--border: #1a2744   /* card borders, dividers */
--mint:   #34d399   /* success, p50 latency */
--cyan:   #22d3ee   /* primary accent, requests */
--violet: #a78bfa   /* secondary accent, latency */
--amber:  #fbbf24   /* cost, warnings */
--rose:   #fb7185   /* errors, danger */
--text:   #e8edf5   /* primary text */
--dim:    #8b9cc0   /* secondary text */
--muted:  #4a5a80   /* axis labels, placeholders */
```

All AI Monitoring widget components must use `.widget-card` and `.widget-title` CSS classes. AI Intelligence and Trace Intelligence use TailwindCSS.

---

## ES Client Notes

### Frontend proxy — `@elastic/elasticsearch` v9

Properties go at the **root level**, not inside `body`:
```js
// Correct (v9)
client.search({ index: 'claude-usage', query: {...}, aggs: {...}, size: 0 })
// Wrong (v7/v8 style)
client.search({ index: 'claude-usage', body: { query, aggs } })
```
Bulk API uses `operations` array:
```js
client.bulk({ operations: [{ index: { _index: '...' } }, { ...doc }] })
```
Client factory: `claude-code-demo-frontend/src/config/elastic.mjs` (ESM `.mjs` required for Node.js scripts)

### Backend — `@elastic/elasticsearch` v8

Uses v8 API style (`body` wrapper). Keep in sync with the backend client version when writing new service queries.
