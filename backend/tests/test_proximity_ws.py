"""Unit tests for WebSocket proximity session (no real network)."""

from __future__ import annotations

import json
from unittest.mock import AsyncMock
from uuid import uuid4

import pytest

from app.domains.proximity.session import ProximitySession, authenticate_ws
from tests.fakes import InMemoryRedis


def _make_settings():
    from app.core.config import Settings

    return Settings(
        app_env="test",
        database_url="postgresql+asyncpg://whale:whale@localhost:5432/whale_test",
        redis_url="redis://localhost:6379/15",
        proximity_key_prefix="prox:",
        proximity_ping_interval_seconds=5,
        proximity_activation_seconds_before=600,
    )


class FakeWebSocket:
    def __init__(self) -> None:
        self.sent: list[str] = []
        self._incoming: list[str] = []
        self.closed = False

    async def accept(self) -> None:
        pass

    async def send_text(self, data: str) -> None:
        self.sent.append(data)

    async def receive_text(self) -> str:
        if not self._incoming:
            from fastapi import WebSocketDisconnect

            raise WebSocketDisconnect(code=1000)
        return self._incoming.pop(0)

    def push(self, msg: dict) -> None:
        self._incoming.append(json.dumps(msg))


@pytest.mark.asyncio
async def test_ping_pong() -> None:
    redis = InMemoryRedis()
    ws = FakeWebSocket()
    ws.push({"type": "ping"})

    session = ProximitySession(
        websocket=ws,
        booking_id=uuid4(),
        user_id=uuid4(),
        role="learner",
        redis=redis,
        settings=_make_settings(),
    )
    await session.handle()
    assert json.loads(ws.sent[0]) == {"type": "pong"}


@pytest.mark.asyncio
async def test_location_without_partner() -> None:
    redis = InMemoryRedis()
    ws = FakeWebSocket()
    ws.push({"type": "location", "lat": 49.28, "lon": -123.12})

    session = ProximitySession(
        websocket=ws,
        booking_id=uuid4(),
        user_id=uuid4(),
        role="learner",
        redis=redis,
        settings=_make_settings(),
    )
    await session.handle()
    msg = json.loads(ws.sent[0])
    assert msg["type"] == "proximity"
    assert msg["distance_km"] is None
    assert msg["learner_lat"] == 49.28


@pytest.mark.asyncio
async def test_location_with_partner() -> None:
    redis = InMemoryRedis()
    booking_id = uuid4()
    settings = _make_settings()

    # Pre-seed coach location
    coach_key = f"{settings.proximity_key_prefix}{booking_id}:coach"
    await redis.set(coach_key, "49.30,-123.15")

    ws = FakeWebSocket()
    ws.push({"type": "location", "lat": 49.28, "lon": -123.12})

    session = ProximitySession(
        websocket=ws,
        booking_id=booking_id,
        user_id=uuid4(),
        role="learner",
        redis=redis,
        settings=settings,
    )
    await session.handle()
    msg = json.loads(ws.sent[0])
    assert msg["type"] == "proximity"
    assert msg["distance_km"] is not None
    assert 0 < msg["distance_km"] < 5  # ~2-3 km


@pytest.mark.asyncio
async def test_invalid_json_returns_error() -> None:
    redis = InMemoryRedis()
    ws = FakeWebSocket()
    ws._incoming.append("NOT VALID JSON")

    session = ProximitySession(
        websocket=ws,
        booking_id=uuid4(),
        user_id=uuid4(),
        role="learner",
        redis=redis,
        settings=_make_settings(),
    )
    await session.handle()
    msg = json.loads(ws.sent[0])
    assert msg["type"] == "error"
    assert msg["code"] == "INVALID_JSON"


@pytest.mark.asyncio
async def test_authenticate_ws_invalid_token() -> None:
    redis = InMemoryRedis()
    settings = _make_settings()
    result = await authenticate_ws("invalid-token", redis, settings)
    assert result is None
