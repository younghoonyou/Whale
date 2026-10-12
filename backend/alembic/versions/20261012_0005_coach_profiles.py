"""Alembic migration 0005 – Coach profiles, sports, certifications, weekly slots."""

from collections.abc import Sequence

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "20261012_0005"
down_revision: str | None = "20260919_0004"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

sport_enum = postgresql.ENUM(
    "fitness", "tennis", "pickleball", name="sport", create_type=False
)
cert_status_enum = postgresql.ENUM(
    "not_submitted",
    "under_review",
    "verified",
    "action_required",
    "expired",
    name="certification_status",
    create_type=False,
)


def upgrade() -> None:
    bind = op.get_bind()
    sport_enum.create(bind, checkfirst=True)
    cert_status_enum.create(bind, checkfirst=True)

    op.create_table(
        "coach_profiles",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("coach_user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("bio", sa.Text(), nullable=False, server_default=""),
        sa.Column(
            "playing_experience_years", sa.SmallInteger(), nullable=False, server_default="0"
        ),
        sa.Column(
            "coaching_experience_years", sa.SmallInteger(), nullable=False, server_default="0"
        ),
        sa.Column("hourly_rate_minor", sa.Integer(), nullable=False),
        sa.Column(
            "currency", sa.String(length=3), nullable=False, server_default=sa.text("'CAD'")
        ),
        sa.Column("latitude", sa.Float(), nullable=True),
        sa.Column("longitude", sa.Float(), nullable=True),
        sa.Column("location_label", sa.String(length=255), nullable=True),
        sa.Column("video_s3_key", sa.String(length=1024), nullable=True),
        sa.Column("video_duration_seconds", sa.Integer(), nullable=True),
        sa.Column("avg_rating", sa.Float(), nullable=False, server_default="0.0"),
        sa.Column("total_reviews", sa.Integer(), nullable=False, server_default="0"),
        sa.Column(
            "total_completed_sessions", sa.Integer(), nullable=False, server_default="0"
        ),
        sa.Column(
            "is_accepting_bookings", sa.Boolean(), nullable=False, server_default="false"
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
            ["coach_user_id"],
            ["users.id"],
            name=op.f("fk_coach_profiles_coach_user_id_users"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_coach_profiles")),
        sa.UniqueConstraint(
            "coach_user_id", name=op.f("uq_coach_profiles_coach_user_id")
        ),
        sa.CheckConstraint("hourly_rate_minor > 0", name="cp_hourly_rate_positive"),
        sa.CheckConstraint(
            "latitude IS NULL OR (latitude >= -90 AND latitude <= 90)",
            name="cp_latitude_range",
        ),
        sa.CheckConstraint(
            "longitude IS NULL OR (longitude >= -180 AND longitude <= 180)",
            name="cp_longitude_range",
        ),
    )
    op.create_index("ix_coach_profiles_avg_rating", "coach_profiles", ["avg_rating"])
    op.create_index(
        "ix_coach_profiles_location", "coach_profiles", ["latitude", "longitude"]
    )

    op.create_table(
        "coach_sports",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("profile_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("sport", sport_enum, nullable=False),
        sa.Column(
            "skill_levels_served", sa.String(length=128), nullable=False, server_default="all"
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
            ["profile_id"],
            ["coach_profiles.id"],
            name=op.f("fk_coach_sports_profile_id_coach_profiles"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_coach_sports")),
        sa.UniqueConstraint(
            "profile_id", "sport", name="uq_coach_sports_profile_sport"
        ),
    )
    op.create_index("ix_coach_sports_sport", "coach_sports", ["sport"])

    op.create_table(
        "certifications",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("profile_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("issuing_org", sa.String(length=255), nullable=False),
        sa.Column("s3_key", sa.String(length=1024), nullable=True),
        sa.Column("status", cert_status_enum, nullable=False, server_default="not_submitted"),
        sa.Column("verified_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=True),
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
            ["profile_id"],
            ["coach_profiles.id"],
            name=op.f("fk_certifications_profile_id_coach_profiles"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_certifications")),
    )
    op.create_index(
        "ix_certifications_profile_status", "certifications", ["profile_id", "status"]
    )

    op.create_table(
        "weekly_slots",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("profile_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("day_of_week", sa.SmallInteger(), nullable=False),
        sa.Column("start_time", sa.Time(), nullable=False),
        sa.Column("end_time", sa.Time(), nullable=False),
        sa.Column(
            "is_active", sa.Boolean(), nullable=False, server_default="true"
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
            ["profile_id"],
            ["coach_profiles.id"],
            name=op.f("fk_weekly_slots_profile_id_coach_profiles"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_weekly_slots")),
        sa.CheckConstraint(
            "day_of_week >= 0 AND day_of_week <= 6", name="ws_valid_day"
        ),
        sa.CheckConstraint("end_time > start_time", name="ws_end_after_start"),
    )
    op.create_index(
        "ix_weekly_slots_profile_day", "weekly_slots", ["profile_id", "day_of_week"]
    )


def downgrade() -> None:
    op.drop_table("weekly_slots")
    op.drop_table("certifications")
    op.drop_table("coach_sports")
    op.drop_table("coach_profiles")
    cert_status_enum.drop(op.get_bind(), checkfirst=True)
    sport_enum.drop(op.get_bind(), checkfirst=True)
