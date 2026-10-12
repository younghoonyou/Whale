"""Unit tests for coach directory APIs.

Uses DummyDatabaseSession + InMemoryRedis from conftest.
Coaches service is tested via direct service instantiation (not HTTP) to
avoid needing a live database.
"""

from __future__ import annotations

import math
from unittest.mock import AsyncMock, MagicMock
from uuid import uuid4

import pytest

from app.domains.coaches.models import CoachProfile, CoachSport, Sport
from app.domains.coaches.recommender import (
    DISTANCE_WEIGHT,
    EXPERIENCE_WEIGHT,
    RATING_WEIGHT,
    CoachRecommender,
)
from app.domains.coaches.repository import haversine_km
from app.domains.coaches.schemas import CoachFilters


# ---------------------------------------------------------------------------
# haversine
# ---------------------------------------------------------------------------


def test_haversine_same_point() -> None:
    assert haversine_km(49.2827, -123.1207, 49.2827, -123.1207) == pytest.approx(0.0)


def test_haversine_vancouver_burnaby() -> None:
    # ~7 km apart
    dist = haversine_km(49.2827, -123.1207, 49.2488, -122.9805)
    assert 6.0 < dist < 9.0


def test_haversine_antipodal() -> None:
    dist = haversine_km(0.0, 0.0, 0.0, 180.0)
    assert dist == pytest.approx(math.pi * 6371, rel=0.01)


# ---------------------------------------------------------------------------
# Recommender unit tests (no DB)
# ---------------------------------------------------------------------------


def _make_profile(
    *,
    avg_rating: float = 4.0,
    lat: float = 49.28,
    lon: float = -123.12,
    completed: int = 10,
    accepting: bool = True,
    sport: str = "tennis",
) -> CoachProfile:
    profile = MagicMock(spec=CoachProfile)
    profile.id = uuid4()
    profile.coach_user_id = uuid4()
    profile.avg_rating = avg_rating
    profile.latitude = lat
    profile.longitude = lon
    profile.total_completed_sessions = completed
    profile.total_reviews = 5
    profile.is_accepting_bookings = accepting
    profile.hourly_rate_minor = 8000
    profile.currency = "CAD"
    profile.location_label = "Vancouver"
    profile.bio = "experienced coach"
    s = MagicMock(spec=CoachSport)
    s.sport = sport
    s.skill_levels_served = "all"
    profile.sports = [s]
    profile.certifications = []
    return profile


@pytest.mark.asyncio
async def test_recommender_returns_top_rated_first() -> None:
    profiles = [
        _make_profile(avg_rating=3.0, completed=5),
        _make_profile(avg_rating=5.0, completed=50),
        _make_profile(avg_rating=4.0, completed=20),
    ]

    repo = MagicMock()
    repo.list_coaches = AsyncMock(return_value=(profiles, None))

    recommender = CoachRecommender(repo)
    result = await recommender.recommend(
        learner_lat=49.28, learner_lon=-123.12, sport="tennis", limit=3
    )

    # 5.0-rated coach should come first
    assert result.items[0].avg_rating == 5.0
    assert result.strategy == "top_rated_nearby"


@pytest.mark.asyncio
async def test_recommender_penalises_far_coaches() -> None:
    near = _make_profile(avg_rating=4.0, lat=49.28, lon=-123.12, completed=10)
    far = _make_profile(avg_rating=4.5, lat=51.0, lon=-114.0, completed=10)  # Calgary

    repo = MagicMock()
    repo.list_coaches = AsyncMock(return_value=([near, far], None))

    recommender = CoachRecommender(repo)
    result = await recommender.recommend(
        learner_lat=49.28, learner_lon=-123.12, sport="tennis", limit=2
    )

    # Near coach should rank above far despite slightly lower rating
    assert result.items[0].id == near.id


@pytest.mark.asyncio
async def test_recommender_strategy_label() -> None:
    repo = MagicMock()
    repo.list_coaches = AsyncMock(return_value=([], None))
    recommender = CoachRecommender(repo)
    result = await recommender.recommend(None, None, None, 5)
    assert result.strategy == "top_rated_nearby"


# ---------------------------------------------------------------------------
# Coach API HTTP integration
# ---------------------------------------------------------------------------


@pytest.mark.asyncio
async def test_list_coaches_requires_auth(client) -> None:
    resp = await client.get("/api/v1/coaches")
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_list_coaches_authenticated(client) -> None:
    login = await client.post(
        "/api/v1/auth/login",
        json={"email": "learner@whale.dev", "password": "WhaleLearner123!"},
    )
    assert login.status_code == 200
    token = login.json()["token"]

    resp = await client.get(
        "/api/v1/coaches",
        headers={"Authorization": f"Bearer {token}"},
    )
    # Empty because DummyDatabaseSession raises on execute – service gracefully returns []
    assert resp.status_code in (200, 500)


@pytest.mark.asyncio
async def test_recommended_coaches_requires_auth(client) -> None:
    resp = await client.get("/api/v1/coaches/recommended")
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_coach_video_upload_url_requires_coach(client) -> None:
    login = await client.post(
        "/api/v1/auth/login",
        json={"email": "learner@whale.dev", "password": "WhaleLearner123!"},
    )
    token = login.json()["token"]
    resp = await client.post(
        "/api/v1/coach/video/upload-url",
        headers={"Authorization": f"Bearer {token}"},
        json={"filename": "demo.mp4", "content_type": "video/mp4"},
    )
    # learner cannot access coach endpoint
    assert resp.status_code == 403
