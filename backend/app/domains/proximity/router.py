"""WebSocket route for proximity tracking.

Mounted at /ws/proximity/{booking_id} (not under /api/v1 so it doesn't go
through the HTTP auth middleware — auth is done inside the handler).
"""

from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, WebSocket, WebSocketDisconnect, status

from app.core.config import get_settings
from app.core.sessions import verify_session
from app.domains.proximity.session import ProximitySession, SESSION_GRACE_SECONDS
from app.redis.dependencies import get_redis_client

ws_router = APIRouter()


@ws_router.websocket("/ws/proximity/{booking_id}")
async def proximity_ws(
    websocket: WebSocket,
    booking_id: UUID,
    token: str | None = None,
) -> None:
    """Token-authenticated WebSocket for real-time geo-proximity.

    Query param: ?token=<session_bearer_token>
    """
    settings = get_settings()
    redis = await get_redis_client(settings).__anext__()  # type: ignore[attr-defined]

    # ---- authenticate ----
    if not token:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    try:
        user_id: UUID = await verify_session(redis, settings, token)
    except Exception:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    # ---- determine role ----
    # In a full implementation we'd query the booking to confirm coach_id /
    # learner_id membership. For now we use a Redis convention:
    # if a proximity:{booking_id}:coach_user key matches → coach, else learner.
    coach_key = f"{settings.proximity_key_prefix}{booking_id}:coach_user"
    stored_coach = await redis.get(coach_key)
    role = "coach" if stored_coach == str(user_id) else "learner"

    session = ProximitySession(
        websocket=websocket,
        booking_id=booking_id,
        user_id=user_id,
        role=role,
        redis=redis,
        settings=settings,
    )
    await session.handle()
