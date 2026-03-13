"""
Pydantic models for webhook payloads, API requests/responses, and notifications.
"""

from typing import Any

from pydantic import BaseModel, Field


# --- GitHub webhook payload (subset we use) ---


class GitAuthor(BaseModel):
    """Git commit author from webhook."""

    name: str = ""
    email: str | None = None


class WebhookCommit(BaseModel):
    """Single commit from GitHub push webhook."""

    id: str = Field(..., description="Commit SHA")
    message: str = ""
    author: GitAuthor | None = None
    added: list[str] = Field(default_factory=list)
    modified: list[str] = Field(default_factory=list)
    removed: list[str] = Field(default_factory=list)


class WebhookRepository(BaseModel):
    """Repository info from webhook."""

    name: str = ""
    full_name: str = ""


class GitHubPushPayload(BaseModel):
    """Parsed GitHub push webhook payload."""

    repository: WebhookRepository = Field(default_factory=WebhookRepository)
    commits: list[WebhookCommit] = Field(default_factory=list)

    class Config:
        extra = "ignore"


# --- GitHub API response (commit detail) ---


class CommitFile(BaseModel):
    """File change from GitHub commit API."""

    filename: str = ""
    patch: str | None = None
    status: str | None = None

    class Config:
        extra = "ignore"


class CommitDetail(BaseModel):
    """Commit detail from GitHub API (files with patches)."""

    sha: str = ""
    files: list[CommitFile] = Field(default_factory=list)

    class Config:
        extra = "ignore"


# --- Agent Builder API ---


class AgentBuilderRequest(BaseModel):
    """Request body sent to Agent Builder API."""

    agent_id: str = "test_code_complaince_agent"
    input: str = ""


class AgentBuilderResponseStep(BaseModel):
    """Single step in Agent Builder response (minimal)."""

    class Config:
        extra = "ignore"


class AgentBuilderResponseInner(BaseModel):
    """Inner response with message from Agent Builder."""

    message: str = ""

    class Config:
        extra = "ignore"


class AgentBuilderResponse(BaseModel):
    """Full response from Agent Builder API."""

    conversation_id: str | None = None
    steps: list[Any] = Field(default_factory=list)
    response: AgentBuilderResponseInner | None = None

    class Config:
        extra = "ignore"


# --- Extracted structured finding (from message JSON) ---


class ExtractedFinding(BaseModel):
    """Structured finding extracted from Agent Builder message JSON."""

    title: str = ""
    issue_summary: str = ""
    issue_found: str = ""
    remediation: str = ""


# --- Notification document (stored in Elasticsearch) ---


class NotificationPayload(BaseModel):
    """Final notification document indexed into Elasticsearch."""

    timestamp: str = ""
    title: str = ""
    issue_summary: str = ""
    issue_found: str = ""
    remediation: str = ""
    repository: str = ""
    commit_id: str = ""
    file: str = ""
    line_change: str = ""
    severity: str = "critical"
    author: str = ""

    class Config:
        extra = "allow"
