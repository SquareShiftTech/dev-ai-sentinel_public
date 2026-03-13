"""
Orchestrates the full flow: webhook -> GitHub -> Agent Builder -> notification -> Elasticsearch.
Builds the notification payload and delegates to services.
Stores in notification index only when issue_found is true; otherwise logs to console only.
"""

import json
import logging
from datetime import datetime, timezone
from typing import Any

from app.agent_builder_service import call_agent_builder, extract_finding_from_response
from app.elastic_service import get_elastic_client, index_notification
from app.github_service import build_code_changes_from_payload
from app.models import (
    ExtractedFinding,
    GitHubPushPayload,
    NotificationPayload,
    WebhookCommit,
)

logger = logging.getLogger(__name__)


def _is_issue_found_true(finding: ExtractedFinding) -> bool:
    """Return True if issue_found indicates an issue was found (store in index)."""
    val = (finding.issue_found or "").strip()
    if not val:
        return False
    return val.lower() in ("true", "yes", "1") or bool(val)


def _first_commit_info(payload: GitHubPushPayload) -> tuple[str, str]:
    """Get commit_id and author from first commit for notification."""
    if not payload.commits:
        return "", ""
    c: WebhookCommit = payload.commits[0]
    author = (c.author.name if c.author else "") or ""
    return c.id, author


def _sample_file_and_line(payload: GitHubPushPayload) -> tuple[str, str]:
    """Pick a representative file and line change for the notification."""
    for commit in payload.commits:
        for f in commit.modified or []:
            if f:
                return f, ""
        for f in commit.added or []:
            if f:
                return f, ""
    return "", ""


def build_notification_payload(
    payload: GitHubPushPayload,
    finding: ExtractedFinding,
    line_change_sample: str = "",
) -> NotificationPayload:
    """
    Build the final notification document from webhook data and extracted finding.
    """
    commit_id, author = _first_commit_info(payload)
    file_name, _ = _sample_file_and_line(payload)
    if line_change_sample:
        file_name = file_name or ""

    return NotificationPayload(
        timestamp=datetime.now(tz=timezone.utc).isoformat(),
        title=finding.title,
        issue_summary=finding.issue_summary,
        issue_found=finding.issue_found,
        remediation=finding.remediation,
        repository=payload.repository.name or payload.repository.full_name or "",
        commit_id=commit_id,
        file=file_name,
        line_change=line_change_sample,
        severity="critical",
        author=author,
    )


def process_webhook(payload: GitHubPushPayload) -> dict[str, Any]:
    """
    Full pipeline:
    1. Build code_changes from GitHub commits
    2. Call Agent Builder with code_changes
    3. Extract structured finding from response
    4. Build notification payload
    5. Index into Elasticsearch

    Returns a result dict with success flag and optional error message.
    """
    repo_name = payload.repository.name or payload.repository.full_name or "unknown"
    logger.info("Processing webhook for repository: %s, commits: %d", repo_name, len(payload.commits))

    # Step 1: Fetch commit details and build code_changes
    try:
        code_changes = build_code_changes_from_payload(payload)
    except Exception as e:
        logger.exception("Failed to build code changes from GitHub: %s", e)
        return {"success": False, "error": f"GitHub: {e!s}"}

    if not code_changes.strip():
        logger.warning("No code changes to analyze for repo %s", repo_name)
        return {"success": True, "message": "No code changes to analyze"}

    # Step 2 & 3: Call Agent Builder and extract finding
    try:
        agent_response = call_agent_builder(code_changes)
        finding = extract_finding_from_response(agent_response)
    except Exception as e:
        logger.exception("Agent Builder failed: %s", e)
        return {"success": False, "error": f"Agent Builder: {e!s}"}

    # Optional: take first line of patch as line_change sample (e.g. a + or - line)
    line_sample = ""
    for line in code_changes.splitlines():
        line = line.strip()
        if line.startswith("+") or line.startswith("-"):
            line_sample = line[:500]
            break

    # Step 4: Build notification
    notification = build_notification_payload(payload, finding, line_change_sample=line_sample)

    # Step 5: Index into Elasticsearch only when issue_found is true; otherwise log to console only
    if not _is_issue_found_true(finding):
        logger.info("issue_found is not true; skipping index. Finding: title=%s issue_found=%r", finding.title, finding.issue_found)
        print("\n--- Not stored (issue_found is not true) ---")
        print(json.dumps(notification.model_dump(), indent=2))
        return {"success": True, "message": "No issue found; not stored", "notification": notification.model_dump()}

    try:
        client = get_elastic_client()
        index_notification(client, notification)
    except Exception as e:
        logger.exception("Elasticsearch index failed: %s", e)
        return {"success": False, "error": f"Elasticsearch: {e!s}"}

    return {"success": True, "notification": notification.model_dump()}
