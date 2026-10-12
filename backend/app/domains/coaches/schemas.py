"""Pydantic schemas for the coaches domain."""

from __future__ import annotations

from datetime import datetime, time
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class CoachSportRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    sport: str
    skill_levels_served: str


class CertificationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    issuing_org: str
    status: str
    # s3_key intentionally omitted – never expose raw S3 keys publicly


class WeeklySlotRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    day_of_week: int  # 0=Mon … 6=Sun
    start_time: time
    end_time: time
    is_active: bool


class WeeklySlotWrite(BaseModel):
    day_of_week: int = Field(ge=0, le=6)
    start_time: time
    end_time: time
    is_active: bool = True


class CoachProfilePublic(BaseModel):
    """Public-facing coach profile returned to learners."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    coach_user_id: UUID
    bio: str
    playing_experience_years: int
    coaching_experience_years: int
    hourly_rate_minor: int
    currency: str
    latitude: float | None
    longitude: float | None
    location_label: str | None
    avg_rating: float
    total_reviews: int
    total_completed_sessions: int
    is_accepting_bookings: bool
    sports: list[CoachSportRead]
    certifications: list[CertificationRead]
    # distance_km is injected at query time – not stored
    distance_km: float | None = None
    # video playback URL is a signed S3 URL injected at read time
    video_url: str | None = None


class CoachListItem(BaseModel):
    """Slim card representation for list views."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    coach_user_id: UUID
    bio: str
    hourly_rate_minor: int
    currency: str
    avg_rating: float
    total_reviews: int
    is_accepting_bookings: bool
    location_label: str | None
    distance_km: float | None = None
    sports: list[CoachSportRead]
    certifications: list[CertificationRead]


class CoachListResponse(BaseModel):
    items: list[CoachListItem]
    next_cursor: str | None
    total: int | None = None


class CoachFilters(BaseModel):
    sport: str | None = None
    max_rate_minor: int | None = Field(default=None, ge=0)
    min_rating: float | None = Field(default=None, ge=0, le=5)
    max_distance_km: float | None = Field(default=None, gt=0)
    verified_only: bool = False
    accepting_only: bool = True
    search: str | None = Field(default=None, max_length=200)
    # learner location (optional – used for distance sort)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)


class RecommendedCoachesResponse(BaseModel):
    items: list[CoachListItem]
    strategy: str  # describes algorithm used, e.g. "top_rated_nearby"


class AvailabilityResponse(BaseModel):
    coach_profile_id: UUID
    weekly_slots: list[WeeklySlotRead]


class CoachProfileUpdate(BaseModel):
    bio: str | None = Field(default=None, max_length=5000)
    playing_experience_years: int | None = Field(default=None, ge=0, le=80)
    coaching_experience_years: int | None = Field(default=None, ge=0, le=80)
    hourly_rate_minor: int | None = Field(default=None, gt=0)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    location_label: str | None = Field(default=None, max_length=255)
    is_accepting_bookings: bool | None = None


class VideoUploadRequest(BaseModel):
    filename: str = Field(min_length=1, max_length=255)
    content_type: str = Field(
        default="video/mp4", pattern=r"^video/(mp4|quicktime|webm|x-msvideo)$"
    )


class VideoUploadResponse(BaseModel):
    upload_url: str
    s3_key: str
    expires_in_seconds: int


class VideoPlaybackResponse(BaseModel):
    playback_url: str
    duration_seconds: int | None
    expires_in_seconds: int
