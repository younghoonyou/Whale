"""Create lessons, participants, and ratings tables.

Revision ID: 20260919_0002
Revises: 20260823_0001
Create Date: 2026-09-19 14:10:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "20260919_0002"
down_revision: str | None = "20260823_0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

lesson_type = postgresql.ENUM(
    "individual",
    "group",
    name="lesson_type",
    create_type=False,
)
lesson_state = postgresql.ENUM(
    "pending_confirmation",
    "scheduled",
    "in_progress",
    "completed",
    "cancelled",
    name="lesson_state",
    create_type=False,
)


def upgrade() -> None:
    bind = op.get_bind()
    lesson_type.create(bind, checkfirst=True)
    lesson_state.create(bind, checkfirst=True)

    op.create_table(
        "lessons",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("coach_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("lesson_type", lesson_type, nullable=False),
        sa.Column("starts_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("ends_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("location", sa.String(length=500), nullable=False),
        sa.Column("price_amount_minor", sa.BigInteger(), nullable=False),
        sa.Column(
            "currency",
            sa.String(length=3),
            server_default=sa.text("'CAD'"),
            nullable=False,
        ),
        sa.Column("seat_capacity", sa.Integer(), nullable=True),
        sa.Column(
            "state",
            lesson_state,
            server_default=sa.text("'pending_confirmation'"),
            nullable=False,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "currency = upper(currency) AND char_length(currency) = 3",
            name=op.f("ck_lessons_lesson_currency_iso_code"),
        ),
        sa.CheckConstraint(
            "ends_at > starts_at",
            name=op.f("ck_lessons_lesson_end_after_start"),
        ),
        sa.CheckConstraint(
            "price_amount_minor >= 0",
            name=op.f("ck_lessons_lesson_price_nonnegative"),
        ),
        sa.CheckConstraint(
            "(lesson_type = 'group' AND seat_capacity > 0) OR "
            "(lesson_type = 'individual' AND seat_capacity IS NULL)",
            name=op.f("ck_lessons_lesson_type_capacity"),
        ),
        sa.ForeignKeyConstraint(
            ["coach_id"],
            ["users.id"],
            name=op.f("fk_lessons_coach_id_users"),
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_lessons")),
        sa.UniqueConstraint(
            "id",
            "coach_id",
            name="uq_lessons_id_coach_id",
        ),
    )
    op.create_index(
        "ix_lessons_coach_starts_at",
        "lessons",
        ["coach_id", "starts_at"],
    )
    op.create_index(
        "ix_lessons_state_starts_at",
        "lessons",
        ["state", "starts_at"],
    )

    op.create_table(
        "lesson_participants",
        sa.Column(
            "lesson_id",
            postgresql.UUID(as_uuid=True),
            nullable=False,
        ),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "review_skipped_at",
            sa.DateTime(timezone=True),
            nullable=True,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["lesson_id"],
            ["lessons.id"],
            name=op.f("fk_lesson_participants_lesson_id_lessons"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            name=op.f("fk_lesson_participants_user_id_users"),
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint(
            "lesson_id",
            "user_id",
            name=op.f("pk_lesson_participants"),
        ),
    )
    op.create_index(
        "ix_lesson_participants_user_id",
        "lesson_participants",
        ["user_id"],
    )

    op.create_table(
        "ratings",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("lesson_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("coach_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("reviewer_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("rating", sa.Integer(), nullable=False),
        sa.Column("comment", sa.Text(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "comment IS NULL OR (char_length(btrim(comment)) BETWEEN 1 AND 2000)",
            name=op.f("ck_ratings_rating_comment_length"),
        ),
        sa.CheckConstraint(
            "rating BETWEEN 1 AND 5",
            name=op.f("ck_ratings_rating_between_one_and_five"),
        ),
        sa.CheckConstraint(
            "reviewer_id <> coach_id",
            name=op.f("ck_ratings_rating_reviewer_not_coach"),
        ),
        sa.ForeignKeyConstraint(
            ["lesson_id", "coach_id"],
            ["lessons.id", "lessons.coach_id"],
            name="fk_ratings_lesson_coach_lessons",
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["lesson_id", "reviewer_id"],
            [
                "lesson_participants.lesson_id",
                "lesson_participants.user_id",
            ],
            name="fk_ratings_lesson_reviewer_participants",
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_ratings")),
        sa.UniqueConstraint(
            "lesson_id",
            "reviewer_id",
            name="uq_ratings_lesson_reviewer",
        ),
    )
    op.create_index(
        "ix_ratings_coach_created_at",
        "ratings",
        ["coach_id", "created_at"],
    )


def downgrade() -> None:
    op.drop_index("ix_ratings_coach_created_at", table_name="ratings")
    op.drop_table("ratings")
    op.drop_index(
        "ix_lesson_participants_user_id",
        table_name="lesson_participants",
    )
    op.drop_table("lesson_participants")
    op.drop_index("ix_lessons_state_starts_at", table_name="lessons")
    op.drop_index("ix_lessons_coach_starts_at", table_name="lessons")
    op.drop_table("lessons")

    bind = op.get_bind()
    lesson_state.drop(bind, checkfirst=True)
    lesson_type.drop(bind, checkfirst=True)
