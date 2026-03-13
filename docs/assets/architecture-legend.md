# Squareshift Sentinel — Architecture Reference

## Full Pipeline: Data → Inference → Agents → Evaluation → Observability

This document describes each block in the architecture diagram (`architecture-full-pipeline.svg`). The pipeline flows top-to-bottom through 5 layers, with cross-cutting concerns spanning layers 2–5.

---

### Layer 1: Data Sources

AI coding tools that generate raw logs — the primary data sources feeding the Sentinel pipeline.

| Block | Purpose | Log Format |
|---|---|---|
| Cursor | AI-native code editor — captures prompts, completions, tool calls, and session metadata | JSONL session logs |
| Claude Code | Anthropic's CLI agent — records conversations, tool use, file edits, and token usage | JSONL conversation logs |
| VSCode AI | GitHub Copilot and AI extensions in VS Code — captures completions, suggestions, and usage telemetry | Telemetry & usage logs |
| Codex CLI | OpenAI's terminal-based coding agent — logs prompts, responses, and execution traces | Structured output logs |

**Connector → Layer 2:** *Ingest & preprocess* — raw logs are collected, normalized, and routed to the inference and ingestion layers.

---

### Layer 2: LLM Inferencing

The core model execution layer powered by **Amazon Bedrock** and **Elastic Inference Service**.

| Block | Purpose | Technologies |
|---|---|---|
| AWS Bedrock Models | LLM execution via Amazon Bedrock — managed access to foundation models with pay-per-token pricing and no infrastructure to manage | Claude Sonnet/Haiku (Anthropic), Amazon Nova Pro/Lite, Llama (Meta) |
| AWS Bedrock Gateway | Traffic management — Bedrock Runtime API handles model invocation, guardrails for content filtering, CloudWatch for logging, and IAM for auth | Bedrock Runtime API, Bedrock Guardrails, CloudWatch logging, IAM authentication, cross-region inference |
| Elastic Inference Service | Embedding & NLP via Elasticsearch's `_inference` API — unified interface to deploy and call embedding models directly from Elasticsearch | Amazon Titan Embeddings (via Bedrock), ELSER (Elastic Learned Sparse Encoder), Cohere on Bedrock, E5 multilingual |

**Connector → Layer 3:** *Model responses + embeddings* — completions and vector representations flow to orchestration.

---

### Layer 3: Agent Builder & Orchestration

The coordination layer that chains LLM calls with tools, memory, and structured prompts.

| Block | Purpose | Technologies |
|---|---|---|
| Logstash Pipeline | Log ingestion — parses raw logs from Claude Code and Cursor IDEs, normalizes fields, and routes to Elasticsearch | Logstash (Grok filter → JSON filter → Elasticsearch output), Filebeat, Elastic Agent |
| Bedrock Agents | Autonomous agent orchestration — AWS Bedrock Agents perform multi-step reasoning, invoke tools via action groups, and query knowledge bases backed by S3 and Elasticsearch | Action groups, Bedrock Knowledge Bases, AWS Lambda functions, S3 data sources |
| ES Vector Store & RAG | Context augmentation via Elasticsearch — retrieval-augmented generation using Elasticsearch as the vector store with kNN (HNSW) search, semantic reranking, and hybrid BM25 + dense retrieval | Elasticsearch kNN, HNSW, semantic search, hybrid retrieval (BM25 + dense vectors) |
| Elastic AI Assistant | Built-in Elastic AI capabilities — Playground for prompt experimentation, connectors to Bedrock models, attack discovery for security, and natural language to ES|QL query generation | Elastic AI Playground, Elastic Connectors (Bedrock), Attack Discovery, ES|QL generation |

**Internal connection:** Bidirectional *RAG retrieval loop* between Logstash Pipeline and ES Vector Store — parsed log data feeds the vector index, and retrieval augments evaluation context.

**Connector → Layer 4:** *Agent outputs + tool results* — completed agent responses and tool call results flow to evaluation.

---

### Layer 4: Evaluation & Guardrails

The safety and quality gate — every output is scored before reaching the observability layer.

| Block | Purpose | Technologies |
|---|---|---|
| Policy Engine | Safety enforcement — rules-based and ML-based checks that flag or block unsafe content | Custom Rules, PII Detection, Toxicity Filters, Prompt Injection Defense |
| Evaluation Scoring | Compliance measurement — quantitative scoring of each trace against organizational policies | Compliance Score (0–100), Risk Level (low/med/high/critical), Violated Policies list |
| Quality Metrics | Output quality — automated assessment of factual accuracy, relevance, and performance | Hallucination Detection, Faithfulness Scoring, Answer Relevance, Latency SLA |

> **Implementation note:** This layer maps to the `evaluationResults[]` array in the `message_evaluation_demo_mock_v1` Elasticsearch index. The `tracesService` calculates `complianceScore`, `riskLevel`, and `violatedPolicies` from each trace's evaluation results.

**Connector → Layer 5:** *Evaluated traces + metrics* — scored and annotated traces flow into Sentinel observability.

---

### Layer 5: Squareshift Sentinel — Observability

The monitoring and analytics platform. Three features provide full visibility into AI operations.

| Block | Purpose | Features |
|---|---|---|
| AI Monitoring Dashboard | Real-time operational analytics — 12-widget role-based dashboard showing cost, usage, errors, and latency across the organization | 12 widget types (KPIs, adoption, cost breakdown, trends, model distribution, errors, top users, use cases, heatmap, latency, cost-per-request, org hierarchy), role-based filtering (CXO/Eng Lead/Team Lead/Engineer) |
| Trace Intelligence | Audit and compliance — every prompt/response pair is captured with full metadata and compliance scoring | Prompt/response audit trail, compliance score visualization, policy violation tracking, risk level indicators, project-level filtering |
| AI Intelligence (Cost) | Financial attribution — hierarchical cost breakdown enabling chargeback and budget management | Org → Team → Project → User cost hierarchy, token usage attribution, expandable tree with drill-down metrics |

**Backing Store:** All data persists in an **Elasticsearch cluster** with the following indices:

---

### Elasticsearch Indices

| Index | Purpose | Key Fields |
|---|---|---|
| `claude-usage` | Every API request with token counts and performance data | `@timestamp`, `user_id`, `team_id`, `model`, `input_tokens`, `output_tokens`, `latency_ms`, `success`, `use_case` |
| `claude-costs` | Cost attribution per request | `@timestamp`, `team_id`, `model`, `input_cost_usd`, `output_cost_usd`, `total_cost_usd`, `cost_center` |
| `claude-errors` | Failed request tracking | `@timestamp`, `team_id`, `error_type`, `status_code`, `retry_count` |
| `message_evaluation_demo_mock_v1` | Trace data with evaluation results for compliance scoring | `role`, `agent`, `project`, `user`, `userPrompt`, `modelResponse`, `evaluationResults[]`, `cost`, `totalTokens` |

---

### Cross-cutting Concerns

These span layers 2–5 (from LLM Inferencing through Sentinel Observability):

- **Logging & Tracing** — Every LLM call, tool invocation, and evaluation result is captured with correlation IDs. Enables end-to-end trace reconstruction from initial prompt through final scored output.

- **Auth & RBAC** — Role-based access control scopes data visibility at every layer. Four roles form a hierarchy:
  - **CXO** — sees all organization data across all teams
  - **Eng Lead** — sees all organization data (same scope as CXO, different dashboard defaults)
  - **Team Lead** — scoped to their team's data only (`team_id` filter)
  - **Engineer** — scoped to their own data only (`user_id` filter)

---

### Diagram Files

| File | Description |
|---|---|
| `architecture-full-pipeline.svg` | Dark background version (matches app theme, `--bg: #05080f`) |
| `architecture-full-pipeline-light.svg` | Light background version (white, for docs and presentations) |
| `architecture-legend.md` | This file — block-by-block reference |

### Color Coding

| Layer | Dark Theme | Light Theme | Meaning |
|---|---|---|---|
| Data Sources | Gray (`#1a2744`) | Gray (`#f3f4f6`) | Raw inputs, neutral |
| LLM Inferencing | Blue (`#0f2a4a`) | Blue (`#eff6ff`) | Core inference |
| Agent Builder | Purple (`#1f1845`) | Purple (`#f5f3ff`) | Orchestration |
| Evaluation | Teal (`#0a2e2a`) | Teal (`#f0fdfa`) | Safety/quality |
| Sentinel | Coral (`#2e1410`, stroke `#C0392B`) | Coral (`#fff5f5`, stroke `#C0392B`) | Brand observability |
