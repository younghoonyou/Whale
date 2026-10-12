from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.domains.lessons.models import LessonState, LessonType
from app.domains.payments.models import (
    AttendanceConfirmation,
    AttendanceStatus,
    BookingStatus,
    PaymentStatus,
)
from app.domains.users.models import ConnectAccountStatus


class LessonCreate(BaseModel):
    lesson_type: LessonType
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(default="", max_length=5000)
    location: str = Field(min_length=1, max_length=500)
    price_amount: int = Field(gt=0)
    currency: Literal["cad"] = "cad"
    starts_at: datetime
    ends_at: datetime
    booking_cutoff_at: datetime
    max_participants: int = Field(default=1, ge=1, le=100)

    @model_validator(mode="after")
    def validate_lesson(self) -> "LessonCreate":
        timestamps = (self.starts_at, self.ends_at, self.booking_cutoff_at)
        if any(
            value.tzinfo is None or value.utcoffset() is None for value in timestamps
        ):
            raise ValueError("All lesson timestamps must include a timezone")
        if self.ends_at <= self.starts_at:
            raise ValueError("ends_at must be after starts_at")
        if self.booking_cutoff_at > self.starts_at:
            raise ValueError("booking_cutoff_at must not be after starts_at")
        if self.lesson_type is LessonType.PRIVATE and self.max_participants != 1:
            raise ValueError("Private lessons must have max_participants=1")
        if self.lesson_type is LessonType.GROUP and self.max_participants < 2:
            raise ValueError("Group lessons must allow at least two participants")
        return self


class LessonUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=5000)
    location: str | None = Field(default=None, min_length=1, max_length=500)
    price_amount: int | None = Field(default=None, gt=0)
    currency: Literal["cad"] | None = None
    lesson_type: LessonType | None = None
    max_participants: int | None = Field(default=None, ge=1, le=100)
    starts_at: datetime | None = None
    ends_at: datetime | None = None
    booking_cutoff_at: datetime | None = None


class LessonRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    coach_id: UUID
    lesson_type: LessonType
    title: str
    description: str
    location: str
    price_amount_minor: int
    currency: str
    min_participants: int
    max_participants: int
    starts_at: datetime
    ends_at: datetime
    booking_cutoff_at: datetime
    group_finalization_at: datetime | None
    group_finalized_at: datetime | None
    state: LessonState
    created_at: datetime
    updated_at: datetime


class BookingRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    lesson_id: UUID
    learner_id: UUID
    status: BookingStatus
    payment_status: PaymentStatus
    price_amount: int
    currency: str
    commission_basis_points: int
    platform_fee_amount: int
    coach_earnings_amount: int
    commission_policy_version: str
    cancellation_policy_version: str
    reservation_expires_at: datetime
    confirmed_at: datetime | None
    cancelled_at: datetime | None
    completed_at: datetime | None
    settlement_eligible_at: datetime | None
    created_at: datetime
    updated_at: datetime


class ParticipantRead(BaseModel):
    booking_id: UUID
    learner_id: UUID
    status: BookingStatus
    confirmed_at: datetime | None


class PaymentIntentRead(BaseModel):
    booking_id: UUID
    payment_intent_id: str
    client_secret: str
    amount: int
    currency: str
    status: PaymentStatus


class PaymentRead(BaseModel):
    booking_id: UUID
    payment_intent_id: str
    charge_id: str | None
    amount: int
    currency: str
    status: PaymentStatus
    paid_at: datetime | None


class ConnectAccountRead(BaseModel):
    account_id: str
    status: ConnectAccountStatus
    transfers_active: bool
    requirements_due: list[str] = Field(default_factory=list)


class OnboardingLinkRead(BaseModel):
    url: str


class CancellationRead(BaseModel):
    booking_id: UUID
    status: BookingStatus
    refund_amount: int
    coach_compensation: int
    platform_commission: int
    operation_status: str


class AttendanceConfirmRequest(BaseModel):
    confirmation: Literal["attended"]


class NoShowReportRequest(BaseModel):
    evidence: dict[str, object] = Field(default_factory=dict)


class AttendanceRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    booking_id: UUID
    coach_confirmation: AttendanceConfirmation
    learner_confirmation: AttendanceConfirmation
    status: AttendanceStatus
    coach_confirmed_at: datetime | None
    learner_confirmed_at: datetime | None
    verified_at: datetime | None


class DisputeResolutionRequest(BaseModel):
    decision: Literal[
        "completed",
        "full_refund",
        "coach_no_show",
        "learner_no_show",
    ]
    rationale: str = Field(min_length=1, max_length=5000)
    evidence: dict[str, object] = Field(default_factory=dict)


class BookingListResponse(BaseModel):
    items: list[BookingRead]
    next_cursor: str | None


class RescheduleRequest(BaseModel):
    new_lesson_id: UUID


class ReceiptRead(BaseModel):
    booking_id: UUID
    lesson_id: UUID
    learner_id: UUID
    price_amount: int
    platform_fee_amount: int
    coach_earnings_amount: int
    currency: str
    status: str
    paid_at: datetime | None
    lesson_title: str | None = None
    lesson_starts_at: datetime | None = None
    lesson_location: str | None = None
