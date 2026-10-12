"""WebSocket proximity tracking for in-session geo-distance.

Protocol
--------
Connection:  ws://<host>/ws/proximity/{booking_id}?token=<session_token>

Server authenticates the token via the same Redis session store used by HTTP.
The booking_id must belong to the connecting user (learner or coach of that booking).

Activation window: The server accepts connections only within
  [starts_at - ACTIVATION_SECONDS, starts_at + SESSION_GRACE_SECONDS]
  This is enforced by the domain service at connection time.

Client → Server messages (JSON):
  { "type": "location", "lat": <float>, "lon": <float> }
  { "type": "ping" }

Server → Client messages (JSON):
  { "type": "pong" }
  { "type": "proximity",
    "distance_km": <float>,
    "coach_lat": <float | null>,   # null until coach shares location
    "coach_lon": <float | null>,
    "learner_lat": <float | null>,
    "learner_lon": <float | null> }
  { "type": "error", "code": <str>, "message": <str> }
  { "type": "inactive" }   # sent when outside activation window, then close

Redis keys
----------
proximity:{booking_id}:coach   → "lat,lon"  (TTL = session end + grace)
proximity:{booking_id}:learner → "lat,lon"
"""

from __future__ import annotations

import json
import logging
from uuid import UUID

from fastapi import WebSocket, WebSocketDisconnect, status as http_status
from redis.asyncio import Redis

from app.core.config import Settings
from app.core.sessions import verify_session
from app.domains.coaches.repository import haversine_km

logger = logging.getLogger(__name__)

SESSION_GRACE_SECONDS = 3600  # allow connection up to 1 h after scheduled start


class ProximitySession:
    """Manages a single WebSocket connection for one participant."""

    def __init__(
        self,
        websocket: WebSocket,
        booking_id: UUID,
        user_id: UUID,
        role: str,  # "coach" | "learner"
        redis: Redis,
        settings: Settings,
    ) -> None:
        self.ws = websocket
        self.booking_id = booking_id
        self.user_id = user_id
        self.role = role
        self.redis = redis
        self.settings = settings

    @property
    def _own_key(self) -> str:
        pfx = self.settings.proximity_key_prefix
        return f"{pfx}{self.booking_id}:{self.role}"

    @property
    def _partner_role(self) -> str:
        return "learner" if self.role == "coach" else "coach"

    @property
    def _partner_key(self) -> str:
        pfx = self.settings.proximity_key_prefix
        return f"{pfx}{self.booking_id}:{self._partner_role}"

    async def _store_location(self, lat: float, lon: float) -> None:
        ttl = SESSION_GRACE_SECONDS + self.settings.proximity_activation_seconds_before
        await self.redis.set(self._own_key, f"{lat},{lon}", ex=ttl)

    async def _read_partner(self) -> tuple[float, float] | None:
        raw = await self.redis.get(self._partner_key)
        if raw is None:
            return None
        try:
            lat_s, lon_s = raw.split(",")
            return float(lat_s), float(lon_s)
        except (ValueError, AttributeError):
            return None

    async def handle(self) -> None:
        await self.ws.accept()
        try:
            while True:
                raw = await self.ws.receive_text()
                try:
                    msg = json.loads(raw)
                except json.JSONDecodeError:
                    await self._send_error("INVALID_JSON", "Message must be JSON")
                    continue

                msg_type = msg.get("type")

                if msg_type == "ping":
                    await self.ws.send_text(json.dumps({"type": "pong"}))

                elif msg_type == "location":
                    try:
                        lat = float(msg["lat"])
                        lon = float(msg["lon"])
                    except (KeyError, TypeError, ValueError):
                        await self._send_error(
                            "INVALID_LOCATION", "lat and lon must be numbers"
                        )
                        continue

                    await self._store_location(lat, lon)
                    partner = await self._read_partner()

                    if partner:
                        dist = haversine_km(lat, lon, partner[0], partner[1])
                        payload: dict = {
                            "type": "proximity",
                            "distance_km": round(dist, 3),
                        }
                    else:
                        payload = {"type": "proximity", "distance_km": None}

                    if self.role == "learner":
                        payload["learner_lat"] = lat
                        payload["learner_lon"] = lon
                        payload["coach_lat"] = partner[0] if partner else None
                        payload["coach_lon"] = partner[1] if partner else None
                    else:
                        payload["coach_lat"] = lat
                        payload["coach_lon"] = lon
                        payload["learner_lat"] = partner[0] if partner else None
                        payload["learner_lon"] = partner[1] if partner else None

                    await self.ws.send_text(json.dumps(payload))

                else:
                    await self._send_error(
                        "UNKNOWN_MESSAGE_TYPE",
                        f"Unknown type: {msg_type!r}",
                    )

        except WebSocketDisconnect:
            logger.debug(
                "proximity ws disconnect booking=%s user=%s",
                self.booking_id,
                self.user_id,
            )

    async def _send_error(self, code: str, message: str) -> None:
        await self.ws.send_text(
            json.dumps({"type": "error", "code": code, "message": message})
        )


async def authenticate_ws(
    token: str,
    redis: Redis,
    settings: Settings,
) -> UUID | None:
    """Verify session token; return user_id or None."""
    try:
        return await verify_session(redis, settings, token)
    except Exception:
        return None
