from uuid import UUID, uuid4

from sqlalchemy import (
    CheckConstraint,
    ForeignKeyConstraint,
    Index,
    Integer,
    Text,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import UUID as PostgreSQLUUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin


class Rating(TimestampMixin, Base):
    __tablename__ = "ratings"

    id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        primary_key=True,
        default=uuid4,
    )
    lesson_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        nullable=False,
    )
    coach_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        nullable=False,
    )
    reviewer_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        nullable=False,
    )
    rating: Mapped[int] = mapped_column(Integer, nullable=False)
    comment: Mapped[str | None] = mapped_column(Text, nullable=True)

    __table_args__ = (
        ForeignKeyConstraint(
            ["lesson_id", "coach_id"],
            ["lessons.id", "lessons.coach_id"],
            ondelete="CASCADE",
            name="fk_ratings_lesson_coach_lessons",
        ),
        ForeignKeyConstraint(
            ["lesson_id", "reviewer_id"],
            ["lesson_participants.lesson_id", "lesson_participants.user_id"],
            ondelete="CASCADE",
            name="fk_ratings_lesson_reviewer_participants",
        ),
        CheckConstraint(
            "rating BETWEEN 1 AND 5",
            name="rating_between_one_and_five",
        ),
        CheckConstraint(
            "comment IS NULL OR (char_length(btrim(comment)) BETWEEN 1 AND 2000)",
            name="rating_comment_length",
        ),
        CheckConstraint(
            "reviewer_id <> coach_id",
            name="rating_reviewer_not_coach",
        ),
        UniqueConstraint(
            "lesson_id",
            "reviewer_id",
            name="uq_ratings_lesson_reviewer",
        ),
        Index("ix_ratings_coach_created_at", "coach_id", "created_at"),
    )
