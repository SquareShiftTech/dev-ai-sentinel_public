# Claude Code Demo Backend

Node.js API for traces and cost attributes, reading from the `message_evaluation_demo_mock_v1` Elasticsearch index (or any index with the same schema as `message_evaluation`).

## Setup

```bash
npm install
cp .env.example .env
# Edit .env with ELASTICSEARCH_* and INDEX_MESSAGE_EVALUATION_DEMO if needed
```

## Run

```bash
npm run dev    # development (port 5010)
npm run build && npm start
```

## APIs

### 1. Traces

**GET /api/traces**

Fetches all documents from the message_evaluation index and returns them in the standard trace shape.

**Response:**

```json
{
  "requestId": "uuid",
  "duration_ms": 344,
  "traces": [
    {
      "id": "msg-004",
      "parent_message_id": "msg-003",
      "role": "user",
      "agent": "eval-agent",
      "agentId": "agent-002",
      "project": "code-analytics",
      "user": "himal@squareshift.co",
      "@timestamp": "2026-03-11T09:10:15.560Z",
      "inputTokens": 120,
      "outputTokens": 150,
      "totalTokens": 307,
      "cost": 0.0046,
      "Model": "claude-3-sonnet",
      "userPrompt": "...",
      "modelResponse": "",
      "toolCalls": [],
      "compliance": {
        "complianceScore": 100,
        "description": "",
        "riskLevel": "LOW",
        "violatedPolicies": []
      }
    }
  ]
}
```

Index fields are mapped as follows: `message_id` → `id`, `user.email` → `user`, `project_name` → `project`, `agent_name` → `agent`, `total_cost` → `cost`, `evaluationResults` → `compliance` (score, risk level, violated policies). LOC is not in the index; `toolCalls` is returned empty.

---

### 2. Cost Attributes (hierarchical)

**GET /api/cost-attributes/organizations**

Returns all organizations with aggregated `totalCost`, `totalTokens`, `totalLoc` (0 if not in index), and `teamCount`.

**GET /api/cost-attributes/organizations/:organizationName/teams**

Returns teams under the given organization with `totalCost`, `totalTokens`, `totalLoc`, and `projectCount`. Call this when the user clicks an organization.

**GET /api/cost-attributes/organizations/:organizationName/teams/:teamId/projects**

Returns projects under the given team with `totalCost`, `totalTokens`, `totalLoc`, and `userCount`. Call when the user clicks a team.

**GET /api/cost-attributes/organizations/:organizationName/teams/:teamId/projects/:projectName/users**

Returns users under the given project with `totalCost`, `totalTokens`, and `totalLoc`. Call when the user clicks a project.

All path parameters (`organizationName`, `teamId`, `projectName`) should be URL-encoded. Responses are of the form `{ organizations }`, `{ teams }`, `{ projects }`, or `{ users }`.

## Environment

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | 5010 | Server port |
| `HOST` | 0.0.0.0 | Server host |
| `ELASTICSEARCH_URL` | http://localhost:9200 | Elasticsearch node |
| `ELASTICSEARCH_USERNAME` | elastic | ES username |
| `ELASTICSEARCH_PASSWORD` | (empty) | ES password |
| `INDEX_MESSAGE_EVALUATION_DEMO` | message_evaluation_demo_mock_v1 | Index name |

## Index schema

The index must follow the `message_evaluation` schema (e.g. from `scripts/message_evaluation_generator.py`), with fields such as: `message_id`, `parent_message_id`, `organization_name`, `team_id`, `team_name`, `project_name`, `user` (object with `name`, `email`, `role`), `user_prompt`, `model`, `input_tokens`, `output_tokens`, `total_tokens`, `total_cost`, `evaluationResults` (nested).
