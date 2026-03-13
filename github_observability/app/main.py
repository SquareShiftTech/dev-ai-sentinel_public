"""
FastAPI application: GitHub webhook endpoint and request handling.
"""

import json
import logging
from typing import Any

from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse

from app.config import get_config
from app.models import GitHubPushPayload
from app.notification_service import process_webhook

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="GitHub Observability",
    description="Webhook ingestion and security evaluation via Agent Builder and Elasticsearch",
    version="1.0.0",
)


@app.on_event("startup")
def startup_validate_config() -> None:
    """Validate required environment variables on startup (fail fast)."""
    try:
        get_config().validate()
    except ValueError as e:
        logger.error("Configuration error: %s", e)
        raise


@app.get("/health")
def health() -> dict[str, str]:
    """Health check endpoint."""
    return {"status": "ok"}


@app.post("/github/webhook")
async def github_webhook(request: Request) -> JSONResponse:
    """
    Receive GitHub push webhook: parse payload, fetch commit diffs,
    call Agent Builder, extract finding, and index notification into Elasticsearch.
    """
    # Read raw body first so we can handle empty body and form-encoded payload
    body_bytes = await request.body()
    content_type = (request.headers.get("content-type") or "").lower()

    if not body_bytes:
        logger.warning("Empty webhook body (Content-Type: %s)", content_type)
        return JSONResponse(
            status_code=status.HTTP_400_BAD_REQUEST,
            content={"error": "Empty body", "hint": "Ensure webhook payload is sent as JSON or form payload"},
        )

    # GitHub may send application/x-www-form-urlencoded with payload=<json>
    if "application/x-www-form-urlencoded" in content_type:
        try:
            from urllib.parse import parse_qs
            parsed = parse_qs(body_bytes.decode("utf-8"))
            payload_str = (parsed.get("payload") or [None])[0]
            if not payload_str:
                raise ValueError("No 'payload' field in form body")
            import json as _json
            body = _json.loads(payload_str)
        except Exception as e:
            logger.warning("Invalid form-encoded webhook body: %s", e)
            return JSONResponse(
                status_code=status.HTTP_400_BAD_REQUEST,
                content={"error": "Invalid form payload", "detail": str(e)},
            )
    else:
        try:
            import json as _json
            body = _json.loads(body_bytes.decode("utf-8"))
        except Exception as e:
            logger.warning("Invalid webhook body (not JSON): %s", e)
            return JSONResponse(
                status_code=status.HTTP_400_BAD_REQUEST,
                content={"error": "Invalid JSON payload", "detail": str(e)},
            )

    # Parse and validate webhook payload (repository.name, commits[].id, author, added, modified)
    try:
        payload = GitHubPushPayload(
            repository=body.get("repository", {}),
            commits=body.get("commits", []),
        )
    except Exception as e:
        logger.warning("Webhook payload validation failed: %s", e)
        return JSONResponse(
            status_code=status.HTTP_400_BAD_REQUEST,
            content={"error": "Invalid webhook payload", "detail": str(e)},
        )

    if not payload.commits:
        logger.info("Webhook received with no commits (e.g. branch delete); skipping")
        return JSONResponse(
            status_code=status.HTTP_200_OK,
            content={"message": "No commits to process"},
        )

    # Step 1: Log and print payload received in GitHub webhook
    webhook_payload_log = {"repository": body.get("repository"), "commits": body.get("commits")}
    logger.info("STEP 1 - Payload received in GitHub webhook: %s", json.dumps(webhook_payload_log, indent=2))
    print("\n--- STEP 1: Payload received in GitHub webhook ---")
    print(json.dumps(webhook_payload_log, indent=2))

    result: dict[str, Any] = process_webhook(payload)

    if result.get("success"):
        return JSONResponse(
            status_code=status.HTTP_200_OK,
            content=result,
        )
    return JSONResponse(
        status_code=status.HTTP_502_BAD_GATEWAY,
        content={"error": result.get("error", "Processing failed")},
    )
