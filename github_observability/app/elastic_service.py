"""
Elasticsearch client: connect and index notification documents.
"""

import json
import logging
from typing import Any

from elasticsearch import Elasticsearch

from app.config import get_config
from app.models import NotificationPayload

logger = logging.getLogger(__name__)


def get_elastic_client() -> Elasticsearch:
    """Build Elasticsearch client from config (URL + basic auth)."""
    config = get_config()
    return Elasticsearch(
        config.ELASTIC_URL,
        basic_auth=(config.ELASTIC_USERNAME, config.ELASTIC_PASSWORD) if config.ELASTIC_USERNAME else None,
    )


def index_notification(client: Elasticsearch, payload: NotificationPayload) -> dict[str, Any]:
    """
    Index a notification document into the configured notifications index.
    Returns the index API response; raises on failure.
    """
    config = get_config()
    index_name = config.ELASTIC_NOTIFICATIONS_INDEX
    doc = payload.model_dump(mode="json")
    # Step 4: Log and print final data stored in index
    logger.info("STEP 4 - Final data stored in index %s: %s", index_name, json.dumps(doc, indent=2))
    print("\n--- STEP 4: Final data stored in index ---")
    print(json.dumps({"index": index_name, "document": doc}, indent=2))
    try:
        result = client.index(index=index_name, document=doc)
        logger.info("Indexed notification to Elasticsearch index %s: %s", index_name, result.get("_id"))
        return result
    except Exception as e:
        logger.exception("Elasticsearch index failed: %s", e)
        raise
