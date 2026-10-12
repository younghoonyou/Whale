"""Coach-profile domain models.

These tables hold all public and operational coach data:
  - CoachProfile   – core bio, pricing, geo-coordinates, video
  - CoachSport     – sports a coach teaches (multi-row per coach)
  - Certification  – uploaded credential with verification status
  - WeeklySlot     – recurring availability windows (UTC day-of-week + time range)
"""

from __future__ import annotations

from datetime import time
from enum import Enum, StrEnum
from uuid import UUID, uuid4

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    SmallInteger,
    String,
    Text,
    Time,
    UniqueConstraint,
)
from sqlalchemy import Enum as SQLAlchemyEnum
from sqlalchemy.dialects.postgresql import UUID as PGUUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin


def _enum_values(enum_class: type[Enum]) -> list[str]:
    return [member.value for member in enum_class]


class CertificationStatus(StrEnum):
    NOT_SUBMITTED = "not_submitted"
    UNDER_REVIEW = "under_review"
    VERIFIED = "verified"
    ACTION_REQUIRED = "action_required"
    EXPIRED = "expired"


class Sport(StrEnum):
    FITNESS = "fitness"
    TENNIS = "tennis"
    PICKLEBALL = "pickleball"


class SkillLevel(StrEnum):
    BEGINNER = "beginner"
    INTERMEDIATE = "intermediate"
    ADVANCED = "advanced"
    ALL = "all"


class CoachProfile(TimestampMixin, Base):
    """Extended public-facing coach profile.

    One row per user who has coach_status >= UNDER_REVIEW.
    Linked 1-to-1 with users.id via coach_user_id.
    """

    __tablename__ = "coach_profiles"

    id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True), primary_key=True, default=uuid4
    )
    coach_user_id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
    )
    bio: Mapped[str] = mapped_column(Text, nullable=False, default="")
    playing_experience_years: Mapped[int] = mapped_column(
        SmallInteger, nullable=False, default=0
    )
    coaching_experience_years: Mapped[int] = mapped_column(
        SmallInteger, nullable=False, default=0
    )
    hourly_rate_minor: Mapped[int] = mapped_column(
        Integer, nullable=False
    )  # integer cents CAD
    currency: Mapped[str] = mapped_column(
        String(3), nullable=False, default="CAD", server_default="CAD"
    )
    # Geolocation of the coach's primary training area
    latitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    longitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    location_label: Mapped[str | None] = mapped_column(String(255), nullable=True)
    # Video (S3 key, null until uploaded)
    video_s3_key: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    video_duration_seconds: Mapped[int | None] = mapped_column(
        Integer, nullable=True
    )
    # Average rating (maintained by trigger / background job)
    avg_rating: Mapped[float] = mapped_column(
        Float, nullable=False, default=0.0, server_default="0.0"
    )
    total_reviews: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default="0"
    )
    total_completed_sessions: Mapped[int] = mapped_column(
        Integer, nullable=False, default=0, server_default="0"
    )
    is_accepting_bookings: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default="false"
    )

    sports: Mapped[list[CoachSport]] = relationship(
        back_populates="profile", cascade="all, delete-orphan"
    )
    certifications: Mapped[list[Certification]] = relationship(
        back_populates="profile", cascade="all, delete-orphan"
    )
    weekly_slots: Mapped[list[WeeklySlot]] = relationship(
        back_populates="profile", cascade="all, delete-orphan"
    )

    __table_args__ = (
        CheckConstraint("hourly_rate_minor > 0", name="cp_hourly_rate_positive"),
        CheckConstraint(
            "latitude IS NULL OR (latitude >= -90 AND latitude <= 90)",
            name="cp_latitude_range",
        ),
        CheckConstraint(
            "longitude IS NULL OR (longitude >= -180 AND longitude <= 180)",
            name="cp_longitude_range",
        ),
        Index("ix_coach_profiles_avg_rating", "avg_rating"),
        Index("ix_coach_profiles_location", "latitude", "longitude"),
    )


class CoachSport(TimestampMixin, Base):
    """Sports a coach teaches, with skill levels they can serve."""

    __tablename__ = "coach_sports"

    id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True), primary_key=True, default=uuid4
    )
    profile_id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True),
        ForeignKey("coach_profiles.id", ondelete="CASCADE"),
        nullable=False,
    )
    sport: Mapped[Sport] = mapped_column(
        SQLAlchemyEnum(Sport, name="sport", values_callable=_enum_values),
        nullable=False,
    )
    skill_levels_served: Mapped[str] = mapped_column(
        String(128), nullable=False, default="all"
    )  # comma-separated SkillLevel values

    profile: Mapped[CoachProfile] = relationship(back_populates="sports")

    __table_args__ = (
        UniqueConstraint("profile_id", "sport", name="uq_coach_sports_profile_sport"),
        Index("ix_coach_sports_sport", "sport"),
    )


class Certification(TimestampMixin, Base):
    """Coach certification submitted for verification."""

    __tablename__ = "certifications"

    id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True), primary_key=True, default=uuid4
    )
    profile_id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True),
        ForeignKey("coach_profiles.id", ondelete="CASCADE"),
        nullable=False,
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    issuing_org: Mapped[str] = mapped_column(String(255), nullable=False)
    s3_key: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    status: Mapped[CertificationStatus] = mapped_column(
        SQLAlchemyEnum(
            CertificationStatus,
            name="certification_status",
            values_callable=_enum_values,
        ),
        nullable=False,
        default=CertificationStatus.NOT_SUBMITTED,
        server_default=CertificationStatus.NOT_SUBMITTED.value,
    )
    verified_at: Mapped[None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    expires_at: Mapped[None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    profile: Mapped[CoachProfile] = relationship(back_populates="certifications")

    __table_args__ = (Index("ix_certifications_profile_status", "profile_id", "status"),)


class WeeklySlot(TimestampMixin, Base):
    """Recurring weekly availability block.

    day_of_week: 0=Monday … 6=Sunday (ISO weekday - 1).
    All times stored in UTC; the client is responsible for timezone display.
    """

    __tablename__ = "weekly_slots"

    id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True), primary_key=True, default=uuid4
    )
    profile_id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True),
        ForeignKey("coach_profiles.id", ondelete="CASCADE"),
        nullable=False,
    )
    day_of_week: Mapped[int] = mapped_column(
        SmallInteger, nullable=False
    )  # 0=Mon, 6=Sun
    start_time: Mapped[time] = mapped_column(Time, nullable=False)
    end_time: Mapped[time] = mapped_column(Time, nullable=False)
    is_active: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=True, server_default="true"
    )

    profile: Mapped[CoachProfile] = relationship(back_populates="weekly_slots")

    __table_args__ = (
        CheckConstraint(
            "day_of_week >= 0 AND day_of_week <= 6", name="ws_valid_day"
        ),
        CheckConstraint("end_time > start_time", name="ws_end_after_start"),
        Index("ix_weekly_slots_profile_day", "profile_id", "day_of_week"),
    )
