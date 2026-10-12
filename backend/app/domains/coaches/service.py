"""Coach domain service layer."""

from __future__ import annotations

from uuid import UUID

from fastapi import status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AppError
from app.domains.coaches.models import (
    CoachProfile,
    CoachSport,
    WeeklySlot,
)
from app.domains.coaches.recommender import CoachRecommender
from app.domains.coaches.repository import CoachRepository, haversine_km
from app.domains.coaches.schemas import (
    CoachFilters,
    CoachListItem,
    CoachListResponse,
    CoachProfileUpdate,
    RecommendedCoachesResponse,
    WeeklySlotWrite,
)
from app.domains.users.models import CoachStatus, User
from app.services.storage import StorageService


def _to_list_item(
    profile: CoachProfile,
    learner_lat: float | None = None,
    learner_lon: float | None = None,
) -> CoachListItem:
    distance_km: float | None = None
    if (
        learner_lat is not None
        and learner_lon is not None
        and profile.latitude is not None
        and profile.longitude is not None
    ):
        distance_km = haversine_km(
            learner_lat, learner_lon, profile.latitude, profile.longitude
        )
    return CoachListItem(
        id=profile.id,
        coach_user_id=profile.coach_user_id,
        bio=profile.bio,
        hourly_rate_minor=profile.hourly_rate_minor,
        currency=profile.currency,
        avg_rating=profile.avg_rating,
        total_reviews=profile.total_reviews,
        is_accepting_bookings=profile.is_accepting_bookings,
        location_label=profile.location_label,
        distance_km=distance_km,
        sports=list(profile.sports),
        certifications=list(profile.certifications),
    )


class CoachService:
    def __init__(self, session: AsyncSession, storage: StorageService) -> None:
        self._repo = CoachRepository(session)
        self._storage = storage
        self._session = session

    # ------------------------------------------------------------------
    # Directory
    # ------------------------------------------------------------------

    async def list_coaches(
        self,
        filters: CoachFilters,
        limit: int = 20,
        cursor: str | None = None,
    ) -> CoachListResponse:
        profiles, next_cursor = await self._repo.list_coaches(filters, limit, cursor)

        # Post-filter by distance if learner location provided
        items: list[CoachListItem] = []
        for profile in profiles:
            item = _to_list_item(profile, filters.latitude, filters.longitude)
            if filters.max_distance_km is not None and item.distance_km is not None:
                if item.distance_km > filters.max_distance_km:
                    continue
            items.append(item)

        return CoachListResponse(items=items, next_cursor=next_cursor)

    async def get_coach(
        self,
        profile_id: UUID,
        learner_lat: float | None = None,
        learner_lon: float | None = None,
    ) -> tuple[CoachProfile, float | None]:
        profile = await self._repo.get_by_id(profile_id)
        if profile is None:
            raise AppError(
                code="RESOURCE_NOT_FOUND",
                message="Coach not found.",
                status_code=status.HTTP_404_NOT_FOUND,
            )
        distance_km: float | None = None
        if (
            learner_lat is not None
            and learner_lon is not None
            and profile.latitude is not None
            and profile.longitude is not None
        ):
            distance_km = haversine_km(
                learner_lat, learner_lon, profile.latitude, profile.longitude
            )
        return profile, distance_km

    async def get_recommended(
        self,
        learner_lat: float | None,
        learner_lon: float | None,
        sport: str | None,
        limit: int,
    ) -> RecommendedCoachesResponse:
        recommender = CoachRecommender(self._repo)
        return await recommender.recommend(
            learner_lat=learner_lat,
            learner_lon=learner_lon,
            sport=sport,
            limit=limit,
        )

    # ------------------------------------------------------------------
    # Video
    # ------------------------------------------------------------------

    async def create_video_upload_url(
        self, coach_user_id: UUID, filename: str, content_type: str
    ) -> tuple[str, str, int]:
        """Return (upload_url, s3_key, ttl_seconds)."""
        s3_key = f"coach-videos/{coach_user_id}/{filename}"
        url, ttl = await self._storage.presigned_upload_url(
            bucket=self._storage.settings.s3_bucket_coach_videos,
            key=s3_key,
            content_type=content_type,
        )
        return url, s3_key, ttl

    async def get_video_playback_url(
        self, profile_id: UUID
    ) -> tuple[str, int | None, int]:
        """Return (playback_url, duration_seconds, ttl)."""
        profile = await self._repo.get_by_id(profile_id)
        if profile is None or profile.video_s3_key is None:
            raise AppError(
                code="VIDEO_NOT_FOUND",
                message="No video has been uploaded for this coach.",
                status_code=status.HTTP_404_NOT_FOUND,
            )
        url, ttl = await self._storage.presigned_download_url(
            bucket=self._storage.settings.s3_bucket_coach_videos,
            key=profile.video_s3_key,
        )
        return url, profile.video_duration_seconds, ttl

    # ------------------------------------------------------------------
    # Availability
    # ------------------------------------------------------------------

    async def set_weekly_slots(
        self, coach_user: User, slots: list[WeeklySlotWrite]
    ) -> list[WeeklySlot]:
        _require_coach(coach_user)
        profile = await self._repo.get_by_user_id(coach_user.id)
        if profile is None:
            raise AppError(
                code="PROFILE_NOT_FOUND",
                message="Coach profile not found.",
                status_code=status.HTTP_404_NOT_FOUND,
            )
        async with self._session.begin():
            # Replace all existing slots
            for existing in list(profile.weekly_slots):
                await self._session.delete(existing)
            new_slots = [
                WeeklySlot(
                    profile_id=profile.id,
                    day_of_week=s.day_of_week,
                    start_time=s.start_time,
                    end_time=s.end_time,
                    is_active=s.is_active,
                )
                for s in slots
            ]
            for slot in new_slots:
                self._session.add(slot)
            await self._session.flush()
        return new_slots

    async def get_availability(self, profile_id: UUID) -> list[WeeklySlot]:
        profile = await self._repo.get_by_id(profile_id)
        if profile is None:
            raise AppError(
                code="RESOURCE_NOT_FOUND",
                message="Coach not found.",
                status_code=status.HTTP_404_NOT_FOUND,
            )
        return [s for s in profile.weekly_slots if s.is_active]

    # ------------------------------------------------------------------
    # Coach profile self-update
    # ------------------------------------------------------------------

    async def update_profile(
        self, coach_user: User, payload: CoachProfileUpdate
    ) -> CoachProfile:
        _require_coach(coach_user)
        profile = await self._repo.get_by_user_id(coach_user.id)
        if profile is None:
            raise AppError(
                code="PROFILE_NOT_FOUND",
                message="Coach profile not found.",
                status_code=status.HTTP_404_NOT_FOUND,
            )
        async with self._session.begin():
            updates = payload.model_dump(exclude_none=True)
            for field, value in updates.items():
                setattr(profile, field, value)
            await self._session.flush()
        return profile


def _require_coach(user: User) -> None:
    if user.coach_status not in (CoachStatus.UNDER_REVIEW, CoachStatus.VERIFIED):
        raise AppError(
            code="COACH_REQUIRED",
            message="A coach account is required.",
            status_code=status.HTTP_403_FORBIDDEN,
        )
