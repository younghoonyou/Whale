import asyncio
from typing import Literal

from fastapi import APIRouter, status
from pydantic import BaseModel
from sqlalchemy import text

from app.core.config import get_settings
from app.core.dependencies import DatabaseSession
from app.core.exceptions import AppError
from app.redis.dependencies import RedisClient

router = APIRouter(tags=["health"])


class LivenessResponse(BaseModel):
    status: Literal["live"]


class ReadinessResponse(BaseModel):
    status: Literal["ready"]
    postgres: Literal["ok"]
    redis: Literal["ok"]


@router.get("/livez", response_model=LivenessResponse)
async def liveness() -> LivenessResponse:
    return LivenessResponse(status="live")


@router.get("/readyz", response_model=ReadinessResponse)
async def readiness(
    database: DatabaseSession,
    redis: RedisClient,
) -> ReadinessResponse:
    timeout = get_settings().healthcheck_timeout_seconds
    checks = await asyncio.gather(
        asyncio.wait_for(database.execute(text("SELECT 1")), timeout=timeout),
        asyncio.wait_for(redis.ping(), timeout=timeout),
        return_exceptions=True,
    )
    dependency_status = {
        "postgres": "unavailable" if isinstance(checks[0], BaseException) else "ok",
        "redis": "unavailable" if isinstance(checks[1], BaseException) else "ok",
    }
    if "unavailable" in dependency_status.values():
        raise AppError(
            code="SERVICE_UNAVAILABLE",
            message="Service is not ready.",
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            details=dependency_status,
        )
    return ReadinessResponse(status="ready", postgres="ok", redis="ok")
