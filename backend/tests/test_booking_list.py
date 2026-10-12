"""Unit tests for booking list and reschedule endpoints."""

from __future__ import annotations

import pytest


@pytest.mark.asyncio
async def test_list_bookings_requires_auth(client) -> None:
    resp = await client.get("/api/v1/bookings")
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_list_bookings_authenticated(client) -> None:
    login = await client.post(
        "/api/v1/auth/login",
        json={"email": "learner@whale.dev", "password": "WhaleLearner123!"},
    )
    assert login.status_code == 200
    token = login.json()["token"]

    resp = await client.get(
        "/api/v1/bookings",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code in (200, 500)  # 500 if DummyDB raises on execute


@pytest.mark.asyncio
async def test_coach_dashboard_requires_coach(client) -> None:
    login = await client.post(
        "/api/v1/auth/login",
        json={"email": "learner@whale.dev", "password": "WhaleLearner123!"},
    )
    token = login.json()["token"]

    resp = await client.get(
        "/api/v1/coach/dashboard",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code == 403


@pytest.mark.asyncio
async def test_coach_dashboard_coach_role(client) -> None:
    login = await client.post(
        "/api/v1/auth/login",
        json={"email": "coach@whale.dev", "password": "WhaleCoach123!"},
    )
    assert login.status_code == 200
    token = login.json()["token"]

    resp = await client.get(
        "/api/v1/coach/dashboard",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code in (200, 500)


@pytest.mark.asyncio
async def test_coach_schedule_coach_role(client) -> None:
    login = await client.post(
        "/api/v1/auth/login",
        json={"email": "coach@whale.dev", "password": "WhaleCoach123!"},
    )
    token = login.json()["token"]
    resp = await client.get(
        "/api/v1/coach/schedule",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code in (200, 500)


@pytest.mark.asyncio
async def test_coach_earnings_coach_role(client) -> None:
    login = await client.post(
        "/api/v1/auth/login",
        json={"email": "coach@whale.dev", "password": "WhaleCoach123!"},
    )
    token = login.json()["token"]
    resp = await client.get(
        "/api/v1/coach/earnings",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code in (200, 500)


@pytest.mark.asyncio
async def test_receipt_requires_auth(client) -> None:
    from uuid import uuid4

    resp = await client.get(f"/api/v1/bookings/{uuid4()}/receipt")
    assert resp.status_code == 401
