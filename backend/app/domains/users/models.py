from enum import Enum, StrEnum
from uuid import UUID, uuid4

from sqlalchemy import Boolean, Index, Integer, String, func
from sqlalchemy import Enum as SQLAlchemyEnum
from sqlalchemy.dialects.postgresql import UUID as PostgreSQLUUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin


class UserRole(StrEnum):
    LEARNER = "learner"
    COACH = "coach"


class CoachStatus(StrEnum):
    NOT_APPLIED = "not_applied"
    UNDER_REVIEW = "under_review"
    VERIFIED = "verified"
    SUSPENDED = "suspended"


class ConnectAccountStatus(StrEnum):
    NOT_CREATED = "not_created"
    ONBOARDING = "onboarding"
    RESTRICTED = "restricted"
    READY = "ready"


def _enum_values(enum_class: type[Enum]) -> list[str]:
    return [member.value for member in enum_class]


class User(TimestampMixin, Base):
    __tablename__ = "users"

    id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        primary_key=True,
        default=uuid4,
    )
    email: Mapped[str] = mapped_column(String(320), nullable=False)
    password_hash: Mapped[str | None] = mapped_column(String(255), nullable=True)
    first_name: Mapped[str] = mapped_column(String(100), nullable=False)
    last_name: Mapped[str] = mapped_column(String(100), nullable=False)
    is_active: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True,
        server_default="true",
    )
    role: Mapped[UserRole] = mapped_column(
        SQLAlchemyEnum(
            UserRole,
            name="user_role",
            values_callable=_enum_values,
        ),
        nullable=False,
        default=UserRole.LEARNER,
        server_default=UserRole.LEARNER.value,
    )
    coach_status: Mapped[CoachStatus] = mapped_column(
        SQLAlchemyEnum(
            CoachStatus,
            name="coach_status",
            values_callable=_enum_values,
        ),
        nullable=False,
        default=CoachStatus.NOT_APPLIED,
        server_default=CoachStatus.NOT_APPLIED.value,
    )
    is_admin: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
        server_default="false",
    )
    stripe_customer_id: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True,
        unique=True,
    )
    stripe_account_id: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True,
        unique=True,
    )
    connect_account_status: Mapped[ConnectAccountStatus] = mapped_column(
        SQLAlchemyEnum(
            ConnectAccountStatus,
            name="connect_account_status",
            values_callable=_enum_values,
        ),
        nullable=False,
        default=ConnectAccountStatus.NOT_CREATED,
        server_default=ConnectAccountStatus.NOT_CREATED.value,
    )
    coach_no_show_incidents: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
        server_default="0",
    )

    __table_args__ = (
        Index("uq_users_email_normalized", func.lower(email), unique=True),
        Index("ix_users_coach_status", "coach_status"),
    )
