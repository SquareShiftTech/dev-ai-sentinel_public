# DevAI Sentinel

**AI Developer Productivity, Cost & Compliance Platform**

Product Specification — Broad Strokes

Version 0.1 | March 2026

SQUARESHIFT | INTERNAL — Engineering Team

---

## 1. The Problem

Every engineering org deploying AI coding agents — Claude Code, Cursor, Codex CLI, Copilot, Windsurf — faces the same blind spot: they have zero visibility into what these agents are actually doing, what it costs, and whether the prompts and generated code comply with security and IP policies.

Today, a developer can accidentally paste proprietary source code into a prompt, an agent can generate code with known vulnerability patterns, and a team can burn through $50K in tokens in a week — and nobody knows until the credit card bill arrives or the security audit fails.

**The gap:** there is no unified observability layer purpose-built for the AI-assisted development workflow.

---

## 2. The Product — DevAI Sentinel

DevAI Sentinel is a real-time monitoring, cost governance, and compliance platform for AI-assisted software development. It intercepts every interaction between developers and their AI coding agents, indexes it, analyzes it, and surfaces actionable intelligence to both developers and engineering leaders.

Think of it as **Elastic for your AI dev tools** — but instead of monitoring infrastructure, it monitors the human-AI collaboration layer.

### 2.1 One-Line Pitch

> *"Know exactly what your AI agents are doing, what it costs, and whether it's safe — before the code ships."*

### 2.2 Target Users

| Persona | Pain | Value from Sentinel |
|---|---|---|
| **Individual Developer** | No idea how much my AI usage costs or if I'm leaking sensitive code in prompts | Real-time floating widget on my Mac showing cost, flagged prompts, and compliance status |
| **Engineering Manager** | Can't see AI usage patterns across my team or enforce prompt hygiene | Team-level dashboards, cost attribution by developer, ability to push instant blocker scripts |
| **VP/Director of Engineering** | No way to forecast AI tooling costs or prove compliance to security/legal | Hierarchical drill-down across teams, historical pattern analysis, exportable compliance reports |

---

## 3. Architecture Overview

The system is a pipeline with four stages: **Capture**, **Transport**, **Analyze**, and **Surface**.

### 3.1 Capture Layer

We intercept developer–agent interactions at the source using first-class extension points built into each coding tool:

- **Hooks** (Claude Code, Codex CLI) — native lifecycle hooks that fire on prompt send, response receive, and tool execution.
- **Extensions / Plugins** (Cursor, VS Code-based agents) — lightweight extensions that capture prompt and response payloads.
- **CLI Wrappers** (fallback) — for tools without native hooks, a thin CLI wrapper captures stdin/stdout.

The capture layer is deliberately thin. It does not evaluate or block — it just ships raw event data to the transport layer with minimal latency overhead.

### 3.2 Transport Layer

- **Elastic Agent** — deployed on each developer's machine. Collects captured events, buffers them, and ships to Logstash.
- **Logstash** — receives raw events, normalizes the schema (different agents emit different formats), enriches with metadata (developer ID, team, project, git branch), and forwards to Elasticsearch.

### 3.3 Analysis & Storage Layer

- **Elasticsearch Cluster** — the core datastore. Stores every prompt, response, token count, cost estimate, and compliance flag as indexed, searchable documents.
- **Agent Builder Framework** — a set of ML/LLM agents running on the Elasticsearch cluster that continuously evaluate the data:
  - **Cost Agent:** computes token usage and maps to dollar costs per model, per developer, per team.
  - **Compliance Agent:** evaluates prompts and responses against configurable rule sets (PII detection, proprietary code patterns, license violations, security anti-patterns).
  - **Pattern Agent:** mines the historical prompt repository for recurring patterns — cost-saving opportunities, repeated compliance violations, prompt anti-patterns that lead to poor output quality.

### 3.4 Surface Layer

Two presentation modes, one shared backend:

- **Floating Mac Widget** — a slim, always-visible vertical strip on the developer's screen showing real-time cost ticker, compliance status, and flagged-prompt count. Expandable to full pane.
- **Full Application Pane** — three core views: Monitor, Investigate, and Allocate (detailed in Section 4).

---

## 4. Core Capabilities

### 4.1 Monitor

A dynamic, chat-driven dashboard. The developer or manager types a natural-language question and the system instantly generates a visualization tile and places it on the canvas.

**How It Works**

- User types: "Show me my token spend this week by model."
- The NL-to-query engine translates this into an Elasticsearch aggregation.
- A visualization tile (chart, metric, table) renders on the canvas in real time.
- The user can drag, resize, reorder, or delete tiles to compose their own dashboard.
- Dashboard layouts persist per user.

**Key Design Principle:** Zero-config dashboards. No one should need to learn a query language or configure a dashboard builder. You ask a question, you get a chart. That's it.

### 4.2 Investigate

A time-series prompt timeline. The developer scrolls through a chronological feed of every prompt and response, with flagged items visually highlighted.

**Core Interactions**

- Filter by: time range, agent type, compliance flag, cost threshold, project/repo.
- Each timeline entry shows: prompt text (truncated), response summary, token count, cost, compliance flags with severity.
- Click to expand: full prompt/response, the specific compliance rule triggered, suggested remediation.
- Batch actions: dismiss flags, mark as false positive, escalate to manager.

**Key Design Principle:** This is a developer's personal audit trail. It should feel like `git log`, not like a compliance dashboard. Fast, scannable, keyboard-navigable.

### 4.3 Allocate

A hierarchical tree view built for managers. Shows cost and compliance metrics rolled up across organizational structure.

**Core Interactions**

- Tree root = the manager's org. Drill down through: Division → Team → Developer.
- Each node shows: total cost (period), cost trend, compliance score, number of flagged prompts, top violation categories.
- Drill to developer level: see individual prompt patterns, cost breakdown by agent/model, compliance history.
- Export: CSV/PDF for finance and audit workflows.

**Key Design Principle:** A manager should be able to answer "which team is burning the most tokens and why?" in under 10 seconds.

#### Budget Controls

Allocate doubles as the governance surface for token spend. Managers can set and enforce cost limits directly from the tree view.

**Setting Budgets**

- At any node in the org tree (division, team, or individual developer), the manager can set a monthly or weekly token budget in USD.
- Budgets cascade downward: a team budget of $5,000/month auto-distributes across developers unless overridden at the individual level.
- Visual indicators show burn rate against budget — green/amber/red — at every level of the tree.

**Enforcement Modes**

- **Soft limit (default):** Developer and manager get notified at 80% and 100% thresholds. No blocking. Usage continues but is flagged.
- **Hard limit:** At 100%, the system pushes a blocker script (same mechanism as Section 5.2) that throttles or blocks new prompts until the next budget cycle or until the manager raises the limit.
- **Approval gate:** At threshold, developer can request a budget extension directly from the widget. Manager approves/denies from Allocate view.

**Budget vs. Actuals**

- Each tree node shows: budget set, actual spend, projected spend (linear extrapolation from current burn rate), and variance.
- Managers can export budget-vs-actuals as CSV for finance reconciliation.

**Key Design Principle:** Budgets are guardrails, not handcuffs. The default is soft limits with clear visibility. Hard limits are opt-in and require the manager to explicitly choose enforcement. The goal is cost awareness first, cost control second.

---

## 5. Advanced Capabilities

### 5.1 ML Pattern Engine

Beyond real-time evaluation, we run a pattern analysis engine against the historical prompt repository. This is the intelligence layer that turns raw data into strategic insight.

**What It Finds**

| Pattern Type | Example | Action |
|---|---|---|
| **Cost Waste** | Developer repeatedly sends the same boilerplate context in every prompt, burning tokens on redundant input | Suggest prompt template or context caching |
| **Security Leak** | Multiple developers on the same project are pasting API keys into prompts | Alert + auto-push blocker rule |
| **Quality Signal** | Prompts with certain structure produce higher-quality code (measured by fewer follow-up corrections) | Surface as "best practice" template |
| **Compliance Drift** | A team's compliance score has been declining over 2 weeks — gradual, not sudden | Alert manager with trend analysis |

### 5.2 Instant Blocker Scripts

This is the enforcement mechanism. When a manager or the ML engine identifies a harmful pattern, Sentinel can push a blocker script that intercepts the problem at the developer's machine before the prompt ever reaches the AI agent.

**How It Works**

1. Manager identifies pattern (e.g., "developers are sending production database credentials in prompts").
2. Manager creates a blocker rule in the Sentinel UI (or the ML engine auto-suggests one).
3. Sentinel pushes a script/hook to the Elastic Agent on target machines.
4. The script attaches to the coding agent's hook system and blocks or redacts the matching pattern before the prompt is sent.
5. Developer gets a clear, non-intrusive notification explaining what was blocked and why.

**Key Design Principle:** Blocker scripts are surgical, not blunt. They target specific patterns with regex or semantic matching — they don't disable the AI agent. The developer can still work; they just can't send that specific class of problematic prompt.

### 5.3 Codebase-as-Knowledge-Graph

Sentinel can ingest an entire codebase and convert it into a searchable knowledge layer that augments the monitoring and compliance engines.

**Two Modes**

- **Document Index:** READMEs, inline docs, architecture decision records, and comments are extracted and indexed. This lets the compliance agent understand what code is proprietary, what's sensitive, and what the codebase's own security policies are.
- **Network Graph:** The codebase is parsed into a dependency and call graph — modules, functions, imports, API boundaries. This lets the system understand the blast radius when an AI-generated code suggestion touches a critical path.

**Why This Matters:** Without codebase context, the compliance agent is operating blind. It can catch generic PII patterns, but it can't know that `calculatePremium()` in your insurance product is business-critical IP that should never appear in an AI prompt. The knowledge graph gives the engine that context.

---

## 6. Technology Stack

| Layer | Technology | Notes |
|---|---|---|
| Capture | Native hooks (Claude Code, Codex CLI), VS Code extensions, CLI wrappers | Language depends on agent — TypeScript, Python, Bash |
| Transport | Elastic Agent + Logstash | Standard Elastic Stack deployment |
| Storage & Analysis | Elasticsearch + Elastic Agent Framework (ML) | Agent Builder for compliance/cost/pattern agents |
| Mac Widget | Swift / SwiftUI | Floating window, WebSocket for real-time updates |
| Full App Pane | React + D3/Recharts + Elasticsearch DSL | Embedded in the Mac app or standalone web |
| NL-to-Query | LLM (Claude API / local model) | Translates natural language to ES aggregations |
| Knowledge Graph | Tree-sitter (parsing) + Neo4j or ES graph | Codebase structure and dependency mapping |

---

## 7. Core Data Model (Simplified)

Every interaction captured by the system produces a **Prompt Event** document in Elasticsearch. This is the atomic unit of data in Sentinel.

| Field | Type | Description |
|---|---|---|
| `event_id` | UUID | Unique event identifier |
| `timestamp` | datetime | When the prompt was sent |
| `developer_id` | string | Developer identity (from machine / SSO) |
| `team_id` | string | Org hierarchy mapping |
| `agent_type` | enum | claude_code \| cursor \| codex_cli \| copilot \| other |
| `prompt_text` | text | Full prompt content (encrypted at rest) |
| `response_summary` | text | Truncated/summarized response |
| `tokens_in` / `tokens_out` | integer | Token counts for cost calculation |
| `cost_usd` | float | Computed cost based on model pricing |
| `compliance_flags[]` | array | List of triggered rules with severity |
| `git_context` | object | Repo, branch, commit hash at time of prompt |
| `project_id` | string | Project/repo association |
| `budget_config` | object | Budget limits, enforcement mode, and thresholds per team/developer node |

---

## 8. What We Are Not Building (Yet)

Clarity on scope is as important as the feature list. In v1, we are explicitly not building:

- **A prompt rewriting engine.** We detect and flag — we don't auto-rewrite prompts. That's a v2 capability.
- **Cross-company benchmarking.** No aggregated comparisons across different Sentinel deployments. Single-tenant only in v1.
- **Agent-agnostic proxy.** We're not routing all AI traffic through a central proxy. We use native hooks. This limits us to supported agents but avoids the latency and reliability issues of a proxy architecture.
- **Code review / PR integration.** Sentinel monitors the prompt layer, not the commit layer. Integration with PR workflows is on the roadmap but not in v1.

---

## 9. Open Questions for Engineering

These are decisions we need to make before detailed design:

1. **Prompt storage and privacy:** Do we store full prompt text or only hashed/summarized versions? Full text enables better pattern analysis but raises data sensitivity concerns.
2. **Blocker script sandboxing:** How do we prevent a badly written blocker script from breaking a developer's entire AI workflow? Need a sandbox/rollback mechanism.
3. **NL-to-query reliability:** What's our fallback when the LLM generates a bad Elasticsearch query? Do we show an error, a suggested correction, or a pre-built dashboard?
4. **Knowledge graph freshness:** How often do we re-index the codebase? On every commit? Nightly? On-demand?
5. **Elastic licensing:** Are we building on Elastic Cloud, self-managed, or offering both? This affects the Agent Builder framework availability.
6. **Budget cycle mechanics:** Do budgets reset on calendar boundaries (1st of month) or rolling windows (last 30 days)? Calendar is simpler for finance; rolling is more accurate for engineering. Need input from both sides.

---

## 10. What Happens Next

This document is the broad-strokes alignment artifact. Once the engineering team has read this and we've resolved the open questions in Section 9, the next deliverables are:

1. **Detailed Feature Specs** — one per core capability (Monitor, Investigate, Allocate) with wireframes, API contracts, and acceptance criteria.
2. **Architecture Design Document** — Elasticsearch index design, Logstash pipeline configs, agent framework schemas, WebSocket protocol for the widget.
3. **Capture Layer POC** — build hooks for Claude Code and Cursor first (highest adoption in our org), validate the data pipeline end-to-end.
4. **Mac Widget Prototype** — floating strip with live cost ticker and compliance flag count, connected to a mock ES backend.

---

*End of Document*
