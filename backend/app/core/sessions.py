from __future__ import annotations

import hashlib
import json
import secrets
from datetime import UTC, datetime
from typing import Any
from uuid import UUID

from fastapi import status
from redis.asyncio import Redis

from app.core.config import Settings
from app.core.exceptions import AppError

SESSION_PAYLOAD_VERSION = 1


def hash_session_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def session_key(settings: Settings, token_digest: str) -> str:
    return f"{settings.session_key_prefix}{token_digest}"


def session_created_key(settings: Settings, token_digest: str) -> str:
    return f"{settings.session_key_prefix}created:{token_digest}"


async def create_session(
    redis: Redis,
    settings: Settings,
    *,
    user_id: UUID,
) -> str:
    token = secrets.token_urlsafe(32)
    digest = hash_session_token(token)
    created_at = datetime.now(UTC).isoformat()
    payload = json.dumps(
        {
            "v": SESSION_PAYLOAD_VERSION,
            "user_id": str(user_id),
            "created_at": created_at,
        }
    )
    try:
        await redis.set(
            session_key(settings, digest),
            payload,
            ex=settings.session_idle_ttl_seconds,
        )
        await redis.set(
            session_created_key(settings, digest),
            created_at,
            ex=settings.session_absolute_ttl_seconds,
        )
    except Exception as exc:
        raise _unavailable() from exc
    return token


async def load_session(
    redis: Redis,
    settings: Settings,
    token: str,
) -> dict[str, Any] | None:
    digest = hash_session_token(token)
    try:
        payload, created_at = await redis.mget(
            session_key(settings, digest),
            session_created_key(settings, digest),
        )
    except Exception as exc:
        raise _unavailable() from exc
    if payload is None or created_at is None:
        return None
    try:
        data = json.loads(payload)
        user_id = UUID(data["user_id"])
    except (KeyError, TypeError, ValueError, json.JSONDecodeError):
        return None
    await refresh_session_idle(redis, settings, digest)
    return {"user_id": user_id, "created_at": created_at}


async def refresh_session_idle(
    redis: Redis,
    settings: Settings,
    token_digest: str,
) -> None:
    try:
        await redis.expire(
            session_key(settings, token_digest),
            settings.session_idle_ttl_seconds,
        )
    except Exception as exc:
        raise _unavailable() from exc


async def revoke_session(redis: Redis, settings: Settings, token: str) -> None:
    digest = hash_session_token(token)
    try:
        await redis.delete(
            session_key(settings, digest),
            session_created_key(settings, digest),
        )
    except Exception as exc:
        raise _unavailable() from exc


def _unavailable() -> AppError:
    return AppError(
        code="AUTHENTICATION_UNAVAILABLE",
        message="Authentication is temporarily unavailable.",
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
    )
