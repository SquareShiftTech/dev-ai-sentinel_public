"""
Agent Builder API client: send code changes and parse structured finding from response.
"""

import json
import logging
import re
from typing import Any

import requests

from app.config import get_config
from app.models import AgentBuilderResponse, ExtractedFinding

logger = logging.getLogger(__name__)


def _agent_builder_headers() -> dict[str, str]:
    """Headers for Agent Builder API: ApiKey auth and kbn-xsrf."""
    config = get_config()
    return {
        "Authorization": f"ApiKey {config.AGENT_BUILDER_API_KEY}",
        "kbn-xsrf": "true",
        "Content-Type": "application/json",
    }


def call_agent_builder(code_changes: str) -> AgentBuilderResponse:
    """
    POST code changes to Agent Builder API.
    Returns parsed response; raises on HTTP or parse errors.
    """
    config = get_config()
    url = config.AGENT_BUILDER_URL
    payload = {
        "agent_id": "test_code_complaince_agent",
        "input": code_changes,
    }
    # Step 2: Log and print payload sent to Agent Builder (truncate long input for display)
    max_input_len = 2000
    payload_log = {"agent_id": payload["agent_id"], "input": code_changes[:max_input_len] + ("..." if len(code_changes) > max_input_len else "")}
    logger.info("STEP 2 - Payload sent to Agent Builder: %s", json.dumps(payload_log, indent=2))
    print("\n--- STEP 2: Payload sent to Agent Builder ---")
    print(json.dumps(payload_log, indent=2))
    try:
        resp = requests.post(
            url,
            json=payload,
            headers=_agent_builder_headers(),
            timeout=60,
        )
        resp.raise_for_status()
        data = resp.json()
    except requests.RequestException as e:
        logger.exception("Agent Builder API request failed: %s", e)
        raise
    except json.JSONDecodeError as e:
        logger.exception("Agent Builder response is not valid JSON: %s", e)
        raise

    # Step 3: Log and print response from Agent Builder
    logger.info("STEP 3 - Response from Agent Builder: %s", json.dumps(data, indent=2, default=str))
    print("\n--- STEP 3: Response from Agent Builder ---")
    print(json.dumps(data, indent=2, default=str))

    return AgentBuilderResponse(
        conversation_id=data.get("conversation_id"),
        steps=data.get("steps", []),
        response=data.get("response"),
    )


def _extract_json_from_message(message: str) -> dict[str, Any] | None:
    """
    Extract a JSON object from the end of the message (e.g. after reasoning).
    Tries to find the last {...} block that parses as JSON.
    """
    if not message or not message.strip():
        return None

    # Find all JSON-like blocks (balanced braces)
    pattern = r"\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}"
    matches = re.findall(pattern, message)
    for candidate in reversed(matches):
        try:
            return json.loads(candidate)
        except json.JSONDecodeError:
            continue

    # Fallback: look for ```json ... ``` or last { ... }
    code_block = re.search(r"```(?:json)?\s*(\{[\s\S]*?\})\s*```", message)
    if code_block:
        try:
            return json.loads(code_block.group(1))
        except json.JSONDecodeError:
            pass

    return None


def extract_finding_from_response(agent_response: AgentBuilderResponse) -> ExtractedFinding:
    """
    Extract structured JSON from response.message and map to ExtractedFinding.
    Returns a default ExtractedFinding if parsing fails.
    """
    message = ""
    if agent_response.response:
        message = agent_response.response.message or ""

    data = _extract_json_from_message(message)
    if not data:
        logger.warning("Could not extract JSON from Agent Builder message")
        return ExtractedFinding(
            title="parse_error",
            issue_summary="Failed to extract structured finding from agent response",
            issue_found="",
            remediation="Check Agent Builder response format",
        )

    return ExtractedFinding(
        title=str(data.get("title", "")).strip() or "unknown",
        issue_summary=str(data.get("issue_summary", "")).strip(),
        issue_found=str(data.get("issue_found") or "").strip(),
        remediation=str(data.get("remediation", "")).strip(),
    )
