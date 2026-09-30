from __future__ import annotations

from datetime import datetime
from enum import Enum, StrEnum
from uuid import UUID, uuid4

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy import Enum as SQLAlchemyEnum
from sqlalchemy.dialects.postgresql import UUID as PostgreSQLUUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin


class LessonType(StrEnum):
    PRIVATE = "private"
    GROUP = "group"


class LessonState(StrEnum):
    PENDING_CONFIRMATION = "pending_confirmation"
    PENDING_MINIMUM = "pending_minimum"
    SCHEDULED = "scheduled"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


def _enum_values(enum_class: type[Enum]) -> list[str]:
    return [member.value for member in enum_class]


class Lesson(TimestampMixin, Base):
    __tablename__ = "lessons"

    id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        primary_key=True,
        default=uuid4,
    )
    coach_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
    )
    lesson_type: Mapped[LessonType] = mapped_column(
        SQLAlchemyEnum(
            LessonType,
            name="lesson_type",
            values_callable=_enum_values,
        ),
        nullable=False,
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    starts_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
    )
    ends_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
    )
    location: Mapped[str] = mapped_column(String(500), nullable=False)
    price_amount_minor: Mapped[int] = mapped_column(BigInteger, nullable=False)
    currency: Mapped[str] = mapped_column(
        String(3),
        nullable=False,
        default="CAD",
        server_default="CAD",
    )
    min_participants: Mapped[int] = mapped_column(Integer, nullable=False)
    max_participants: Mapped[int] = mapped_column(Integer, nullable=False)
    booking_cutoff_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
    )
    group_finalization_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    group_finalized_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    state: Mapped[LessonState] = mapped_column(
        SQLAlchemyEnum(
            LessonState,
            name="lesson_state",
            values_callable=_enum_values,
        ),
        nullable=False,
        default=LessonState.PENDING_CONFIRMATION,
        server_default=LessonState.PENDING_CONFIRMATION.value,
    )

    participants: Mapped[list[LessonParticipant]] = relationship(
        back_populates="lesson",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )

    __table_args__ = (
        CheckConstraint(
            "ends_at > starts_at",
            name="lesson_end_after_start",
        ),
        CheckConstraint(
            "price_amount_minor >= 0",
            name="lesson_price_nonnegative",
        ),
        CheckConstraint(
            "(lesson_type = 'group' AND min_participants = 2 "
            "AND max_participants >= 2 AND group_finalization_at IS NOT NULL) OR "
            "(lesson_type = 'private' AND min_participants = 1 "
            "AND max_participants = 1 AND group_finalization_at IS NULL)",
            name="lesson_type_capacity",
        ),
        CheckConstraint(
            "booking_cutoff_at <= starts_at",
            name="lesson_booking_cutoff_before_start",
        ),
        CheckConstraint(
            "group_finalization_at IS NULL OR group_finalization_at <= starts_at",
            name="lesson_group_finalization_before_start",
        ),
        CheckConstraint(
            "currency = upper(currency) AND char_length(currency) = 3",
            name="lesson_currency_iso_code",
        ),
        UniqueConstraint(
            "id",
            "coach_id",
            name="uq_lessons_id_coach_id",
        ),
        Index("ix_lessons_coach_starts_at", "coach_id", "starts_at"),
        Index("ix_lessons_state_starts_at", "state", "starts_at"),
    )


class LessonParticipant(TimestampMixin, Base):
    __tablename__ = "lesson_participants"

    lesson_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("lessons.id", ondelete="CASCADE"),
        primary_key=True,
    )
    user_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("users.id", ondelete="RESTRICT"),
        primary_key=True,
    )
    review_skipped_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    lesson: Mapped[Lesson] = relationship(back_populates="participants")

    __table_args__ = (Index("ix_lesson_participants_user_id", "user_id"),)
