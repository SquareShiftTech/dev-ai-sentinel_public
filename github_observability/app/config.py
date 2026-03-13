"""
Application configuration loaded from environment variables.
Uses python-dotenv for local development.
"""

import os
from functools import lru_cache

from dotenv import load_dotenv

# Load .env from project root (github_observability/) so it's found regardless of cwd
_ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
load_dotenv(os.path.join(_ROOT_DIR, ".env"))


@lru_cache(maxsize=1)
def get_config() -> "Config":
    """Return cached config instance."""
    return Config()


class Config:
    """Centralized configuration from environment."""

    # GitHub
    GITHUB_TOKEN: str = os.getenv("GITHUB_TOKEN", "")

    # Agent Builder
    AGENT_BUILDER_URL: str = os.getenv("AGENT_BUILDER_URL", "")
    AGENT_BUILDER_API_KEY: str = os.getenv("AGENT_BUILDER_API_KEY", "")

    # Elasticsearch (support both ELASTIC_* and ELASTICSEARCH_* env names)
    ELASTIC_URL: str = os.getenv("ELASTIC_URL") or os.getenv("ELASTICSEARCH_URL", "http://localhost:9200")
    ELASTIC_USERNAME: str = os.getenv("ELASTIC_USERNAME") or os.getenv("ELASTICSEARCH_USERNAME", "")
    ELASTIC_PASSWORD: str = os.getenv("ELASTIC_PASSWORD") or os.getenv("ELASTICSEARCH_PASSWORD", "")
    ELASTIC_NOTIFICATIONS_INDEX: str = os.getenv("ELASTIC_NOTIFICATIONS_INDEX", "notifications")

    def validate(self) -> None:
        """Raise ValueError if required settings are missing."""
        if not self.GITHUB_TOKEN:
            raise ValueError("GITHUB_TOKEN is required")
        if not self.AGENT_BUILDER_URL:
            raise ValueError("AGENT_BUILDER_URL is required")
        if not self.AGENT_BUILDER_API_KEY:
            raise ValueError("AGENT_BUILDER_API_KEY is required")
        if not self.ELASTIC_URL:
            raise ValueError("ELASTIC_URL is required")
