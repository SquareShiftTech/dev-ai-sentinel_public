"""
GitHub API client: fetch commit details and file patches.
"""

import logging
from typing import Any

import requests

from app.config import get_config
from app.models import CommitDetail, CommitFile, GitHubPushPayload

logger = logging.getLogger(__name__)

GITHUB_API_BASE = "https://api.github.com"


def _headers() -> dict[str, str]:
    """Authorization headers for GitHub API."""
    config = get_config()
    return {
        "Authorization": f"token {config.GITHUB_TOKEN}",
        "Accept": "application/vnd.github.v3+json",
    }


def get_commit_detail(owner: str, repo: str, sha: str) -> CommitDetail:
    """
    Fetch a single commit from GitHub API including files and patches.
    Raises on HTTP errors; returns CommitDetail with empty files on parse issues.
    """
    url = f"{GITHUB_API_BASE}/repos/{owner}/{repo}/commits/{sha}"
    try:
        resp = requests.get(url, headers=_headers(), timeout=30)
        resp.raise_for_status()
        data = resp.json()
    except requests.RequestException as e:
        logger.exception("GitHub API request failed: %s %s %s - %s", owner, repo, sha, e)
        raise

    files: list[CommitFile] = []
    for f in data.get("files") or []:
        files.append(
            CommitFile(
                filename=f.get("filename", ""),
                patch=f.get("patch"),
                status=f.get("status"),
            )
        )
    return CommitDetail(sha=data.get("sha", sha), files=files)


def extract_repo_owner_and_name(payload: GitHubPushPayload) -> tuple[str, str]:
    """
    Get owner and repo name from webhook payload.
    full_name is typically "owner/repo".
    """
    full = (payload.repository.full_name or "").strip()
    if full:
        parts = full.split("/", 1)
        if len(parts) == 2:
            return parts[0], parts[1]
    name = (payload.repository.name or "").strip()
    return "", name


def build_code_changes_from_payload(payload: GitHubPushPayload) -> str:
    """
    For each commit in the webhook, fetch commit detail from GitHub API,
    then concatenate all file patches into a single code_changes string.
    """
    owner, repo = extract_repo_owner_and_name(payload)
    if not owner or not repo:
        logger.warning("Could not determine owner/repo from payload")
        return ""

    patches: list[str] = []
    for commit in payload.commits:
        sha = commit.id
        if not sha:
            continue
        try:
            detail = get_commit_detail(owner, repo, sha)
            for f in detail.files:
                if f.patch:
                    patches.append(f.patch)
        except Exception:
            # Already logged in get_commit_detail
            continue

    return "\n\n---\n\n".join(patches) if patches else ""
