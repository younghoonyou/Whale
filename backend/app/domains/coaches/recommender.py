"""Decoupled coach recommendation engine.

The recommender is intentionally isolated behind a clean interface so the
strategy can be swapped (e.g. replaced with an ML/AI model) without touching
the API layer.

Current strategy: "top_rated_nearby"
  1. Filter to verified, accepting coaches who match the requested sport.
  2. Score each coach:
       score = avg_rating * RATING_WEIGHT
             - distance_km * DISTANCE_WEIGHT   (if learner location provided)
             + log(1 + total_completed_sessions) * EXPERIENCE_WEIGHT
  3. Return top-N by score.
"""

from __future__ import annotations

import math
from typing import Protocol

from app.domains.coaches.repository import CoachRepository, haversine_km
from app.domains.coaches.schemas import (
    CoachFilters,
    CoachListItem,
    RecommendedCoachesResponse,
)

# Scoring weights (tunable constants, no AI required)
RATING_WEIGHT = 2.0
DISTANCE_WEIGHT = 0.05  # per km – lower weight so nearby mediocre beats distant excellent only at extremes
EXPERIENCE_WEIGHT = 0.3  # log-dampened so it's an additive bonus, not dominant


class RecommenderStrategy(Protocol):
    """Protocol for all future recommender backends (ML, collaborative filter, …)."""

    async def recommend(
        self,
        learner_lat: float | None,
        learner_lon: float | None,
        sport: str | None,
        limit: int,
    ) -> RecommendedCoachesResponse: ...


class CoachRecommender:
    """Heuristic recommender; strategy can be replaced without changing callers."""

    def __init__(self, repo: CoachRepository) -> None:
        self._repo = repo

    async def recommend(
        self,
        learner_lat: float | None,
        learner_lon: float | None,
        sport: str | None,
        limit: int = 10,
    ) -> RecommendedCoachesResponse:
        filters = CoachFilters(
            sport=sport,
            accepting_only=True,
            latitude=learner_lat,
            longitude=learner_lon,
        )
        # Fetch a larger candidate pool (3× limit) then re-rank locally
        profiles, _ = await self._repo.list_coaches(filters, limit=limit * 3)

        def _score(p) -> float:  # type: ignore[no-untyped-def]
            rating_score = (p.avg_rating or 0.0) * RATING_WEIGHT
            experience_score = math.log1p(p.total_completed_sessions) * EXPERIENCE_WEIGHT
            distance_penalty = 0.0
            if (
                learner_lat is not None
                and learner_lon is not None
                and p.latitude is not None
                and p.longitude is not None
            ):
                km = haversine_km(learner_lat, learner_lon, p.latitude, p.longitude)
                distance_penalty = km * DISTANCE_WEIGHT
            return rating_score + experience_score - distance_penalty

        ranked = sorted(profiles, key=_score, reverse=True)[:limit]

        items = [
            CoachListItem(
                id=p.id,
                coach_user_id=p.coach_user_id,
                bio=p.bio,
                hourly_rate_minor=p.hourly_rate_minor,
                currency=p.currency,
                avg_rating=p.avg_rating,
                total_reviews=p.total_reviews,
                is_accepting_bookings=p.is_accepting_bookings,
                location_label=p.location_label,
                distance_km=(
                    haversine_km(learner_lat, learner_lon, p.latitude, p.longitude)
                    if learner_lat and learner_lon and p.latitude and p.longitude
                    else None
                ),
                sports=list(p.sports),
                certifications=list(p.certifications),
            )
            for p in ranked
        ]
        return RecommendedCoachesResponse(
            items=items,
            strategy="top_rated_nearby",
        )
