"""Coach discovery and management HTTP router.

Public routes (any authenticated learner):
  GET  /coaches                  – paginated directory with filters
  GET  /coaches/recommended      – personalised recommendation list
  GET  /coaches/{id}             – full public profile
  GET  /coaches/{id}/availability – weekly slots
  GET  /coaches/{id}/video       – signed playback URL

Coach-only routes (verified / under-review coach operating on their own profile):
  PATCH /coach/profile                  – update own profile fields
  PUT   /coach/availability             – replace weekly availability slots
  POST  /coach/video/upload-url         – get pre-signed S3 upload URL
"""

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Query

from app.core.roles import CoachUser, LearnerUser
from app.domains.coaches.dependencies import CoachServiceDependency
from app.domains.coaches.schemas import (
    AvailabilityResponse,
    CoachFilters,
    CoachListResponse,
    CoachProfilePublic,
    CoachProfileUpdate,
    RecommendedCoachesResponse,
    VideoPlaybackResponse,
    VideoUploadRequest,
    VideoUploadResponse,
    WeeklySlotWrite,
)

router = APIRouter(tags=["coaches"])


# ---------------------------------------------------------------------------
# Public directory
# ---------------------------------------------------------------------------


@router.get("/coaches", response_model=CoachListResponse)
async def list_coaches(
    user: LearnerUser,
    service: CoachServiceDependency,
    sport: str | None = None,
    max_rate_minor: int | None = None,
    min_rating: float | None = None,
    max_distance_km: float | None = None,
    verified_only: bool = False,
    accepting_only: bool = True,
    search: str | None = None,
    latitude: float | None = None,
    longitude: float | None = None,
    limit: Annotated[int, Query(ge=1, le=50)] = 20,
    cursor: str | None = None,
) -> CoachListResponse:
    del user
    filters = CoachFilters(
        sport=sport,
        max_rate_minor=max_rate_minor,
        min_rating=min_rating,
        max_distance_km=max_distance_km,
        verified_only=verified_only,
        accepting_only=accepting_only,
        search=search,
        latitude=latitude,
        longitude=longitude,
    )
    return await service.list_coaches(filters, limit=limit, cursor=cursor)


@router.get("/coaches/recommended", response_model=RecommendedCoachesResponse)
async def get_recommended_coaches(
    user: LearnerUser,
    service: CoachServiceDependency,
    sport: str | None = None,
    latitude: float | None = None,
    longitude: float | None = None,
    limit: Annotated[int, Query(ge=1, le=20)] = 10,
) -> RecommendedCoachesResponse:
    del user
    return await service.get_recommended(latitude, longitude, sport, limit)


@router.get("/coaches/{profile_id}", response_model=CoachProfilePublic)
async def get_coach(
    profile_id: UUID,
    user: LearnerUser,
    service: CoachServiceDependency,
    latitude: float | None = None,
    longitude: float | None = None,
) -> CoachProfilePublic:
    del user
    profile, distance_km = await service.get_coach(profile_id, latitude, longitude)
    data = CoachProfilePublic.model_validate(profile)
    data.distance_km = distance_km
    return data


@router.get(
    "/coaches/{profile_id}/availability", response_model=AvailabilityResponse
)
async def get_coach_availability(
    profile_id: UUID,
    user: LearnerUser,
    service: CoachServiceDependency,
) -> AvailabilityResponse:
    del user
    slots = await service.get_availability(profile_id)
    return AvailabilityResponse(coach_profile_id=profile_id, weekly_slots=slots)


@router.get(
    "/coaches/{profile_id}/video", response_model=VideoPlaybackResponse
)
async def get_coach_video(
    profile_id: UUID,
    user: LearnerUser,
    service: CoachServiceDependency,
) -> VideoPlaybackResponse:
    del user
    url, duration, ttl = await service.get_video_playback_url(profile_id)
    return VideoPlaybackResponse(
        playback_url=url, duration_seconds=duration, expires_in_seconds=ttl
    )


# ---------------------------------------------------------------------------
# Coach-only – profile self-management
# ---------------------------------------------------------------------------


@router.patch("/coach/profile", response_model=CoachProfilePublic)
async def update_own_profile(
    payload: CoachProfileUpdate,
    user: CoachUser,
    service: CoachServiceDependency,
) -> CoachProfilePublic:
    profile = await service.update_profile(user, payload)
    return CoachProfilePublic.model_validate(profile)


@router.put("/coach/availability", response_model=AvailabilityResponse)
async def set_availability(
    slots: list[WeeklySlotWrite],
    user: CoachUser,
    service: CoachServiceDependency,
) -> AvailabilityResponse:
    saved = await service.set_weekly_slots(user, slots)
    profile = await service.get_coach(
        (await service._repo.get_by_user_id(user.id)).id  # type: ignore[union-attr]
    )
    return AvailabilityResponse(
        coach_profile_id=profile[0].id,
        weekly_slots=saved,
    )


@router.post("/coach/video/upload-url", response_model=VideoUploadResponse)
async def get_video_upload_url(
    payload: VideoUploadRequest,
    user: CoachUser,
    service: CoachServiceDependency,
) -> VideoUploadResponse:
    url, s3_key, ttl = await service.create_video_upload_url(
        user.id, payload.filename, payload.content_type
    )
    return VideoUploadResponse(upload_url=url, s3_key=s3_key, expires_in_seconds=ttl)
