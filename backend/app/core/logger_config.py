"""Custom structured logging configuration for the Whale API."""

from __future__ import annotations

import logging
from typing import Any

from app.core.config import Settings
from app.utils.logger import StructuredJsonFormatter

NOISY_LOGGERS = (
    "uvicorn.access",
    "httpx",
    "httpcore",
    "stripe",
)


def configure_logging(settings: Settings) -> None:
    """Replace root handlers with Whale's JSON formatter and env-based level."""
    handler = logging.StreamHandler()
    handler.setFormatter(
        StructuredJsonFormatter(
            service=settings.app_name,
            environment=settings.app_env,
        )
    )
    root_logger = logging.getLogger()
    root_logger.handlers.clear()
    root_logger.addHandler(handler)
    root_logger.setLevel(_parse_level(settings.log_level))

    for name in NOISY_LOGGERS:
        noisy = logging.getLogger(name)
        noisy.handlers.clear()
        noisy.propagate = True
        noisy.setLevel(logging.WARNING)


def get_logger(name: str) -> logging.Logger:
    return logging.getLogger(name)


def extra_fields(**fields: Any) -> dict[str, Any]:
    """Build a logging extra dict while dropping empty values."""
    return {key: value for key, value in fields.items() if value is not None}


def _parse_level(value: str) -> int:
    level = logging.getLevelName(value.upper())
    if isinstance(level, int):
        return level
    return logging.INFO
