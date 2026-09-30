from __future__ import annotations

from datetime import datetime
from enum import Enum, StrEnum
from uuid import UUID, uuid4

from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy import Enum as SQLAlchemyEnum
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.dialects.postgresql import UUID as PostgreSQLUUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin


def _enum_values(enum_class: type[Enum]) -> list[str]:
    return [member.value for member in enum_class]


class BookingStatus(StrEnum):
    RESERVED = "reserved"
    CONFIRMED = "confirmed"
    CANCELLED = "cancelled"
    COMPLETED = "completed"
    DISPUTED = "disputed"
    COACH_NO_SHOW = "coach_no_show"
    LEARNER_NO_SHOW = "learner_no_show"
    REFUNDED = "refunded"
    EXPIRED = "expired"


class PaymentStatus(StrEnum):
    REQUIRES_PAYMENT = "requires_payment"
    PROCESSING = "processing"
    PAID = "paid"
    FAILED = "failed"
    PARTIALLY_REFUNDED = "partially_refunded"
    REFUNDED = "refunded"
    DISPUTED = "disputed"


class RefundStatus(StrEnum):
    PENDING = "pending"
    SUCCEEDED = "succeeded"
    FAILED = "failed"
    CANCELLED = "cancelled"


class TransferStatus(StrEnum):
    PENDING = "pending"
    SUCCEEDED = "succeeded"
    FAILED = "failed"
    REVERSED = "reversed"
    PARTIALLY_REVERSED = "partially_reversed"


class AttendanceConfirmation(StrEnum):
    PENDING = "pending"
    ATTENDED = "attended"
    NO_SHOW = "no_show"


class AttendanceStatus(StrEnum):
    PENDING = "pending"
    VERIFIED = "verified"
    DISPUTED = "disputed"
    COACH_NO_SHOW = "coach_no_show"
    LEARNER_NO_SHOW = "learner_no_show"


class LedgerAccount(StrEnum):
    CASH = "cash"
    COACH_LIABILITY = "coach_liability"
    PLATFORM_COMMISSION = "platform_commission"
    REFUND_LIABILITY = "refund_liability"
    PROCESSING_FEES = "processing_fees"
    ADJUSTMENTS = "adjustments"


class LedgerDirection(StrEnum):
    DEBIT = "debit"
    CREDIT = "credit"


class LedgerEntryType(StrEnum):
    LEARNER_PAYMENT = "learner_payment"
    COACH_LIABILITY = "coach_liability"
    PLATFORM_COMMISSION = "platform_commission"
    REFUND = "refund"
    COACH_TRANSFER = "coach_transfer"
    PROCESSING_FEE = "processing_fee"
    REVERSAL = "reversal"
    ADJUSTMENT = "adjustment"


class WebhookEventStatus(StrEnum):
    PENDING = "pending"
    PROCESSING = "processing"
    PROCESSED = "processed"
    RETRY = "retry"
    FAILED = "failed"


class OperationType(StrEnum):
    CREATE_REFUND = "create_refund"
    CREATE_TRANSFER = "create_transfer"
    REVERSE_TRANSFER = "reverse_transfer"
    RECONCILE_PAYMENT = "reconcile_payment"
    FINALIZE_GROUP = "finalize_group"


class OperationStatus(StrEnum):
    PENDING = "pending"
    PROCESSING = "processing"
    SUCCEEDED = "succeeded"
    RETRY = "retry"
    FAILED = "failed"
    REQUIRES_RECONCILIATION = "requires_reconciliation"


class PayoutStatus(StrEnum):
    PENDING = "pending"
    IN_TRANSIT = "in_transit"
    PAID = "paid"
    FAILED = "failed"
    CANCELLED = "cancelled"


class Booking(TimestampMixin, Base):
    __tablename__ = "bookings"

    id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        primary_key=True,
        default=uuid4,
    )
    lesson_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("lessons.id", ondelete="RESTRICT"),
        nullable=False,
    )
    learner_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
    )
    status: Mapped[BookingStatus] = mapped_column(
        SQLAlchemyEnum(
            BookingStatus,
            name="booking_status",
            values_callable=_enum_values,
        ),
        nullable=False,
        default=BookingStatus.RESERVED,
        server_default=BookingStatus.RESERVED.value,
    )
    payment_status: Mapped[PaymentStatus] = mapped_column(
        SQLAlchemyEnum(
            PaymentStatus,
            name="payment_status",
            values_callable=_enum_values,
        ),
        nullable=False,
        default=PaymentStatus.REQUIRES_PAYMENT,
        server_default=PaymentStatus.REQUIRES_PAYMENT.value,
    )
    price_amount: Mapped[int] = mapped_column(BigInteger, nullable=False)
    currency: Mapped[str] = mapped_column(String(3), nullable=False)
    commission_basis_points: Mapped[int] = mapped_column(Integer, nullable=False)
    platform_fee_amount: Mapped[int] = mapped_column(BigInteger, nullable=False)
    coach_earnings_amount: Mapped[int] = mapped_column(BigInteger, nullable=False)
    commission_policy_version: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
    )
    cancellation_policy_version: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
    )
    reservation_expires_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
    )
    confirmed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    cancelled_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    settlement_eligible_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    __table_args__ = (
        CheckConstraint("price_amount > 0", name="booking_price_positive"),
        CheckConstraint(
            "commission_basis_points BETWEEN 0 AND 10000",
            name="booking_commission_basis_points",
        ),
        CheckConstraint(
            "platform_fee_amount >= 0 AND coach_earnings_amount >= 0",
            name="booking_allocations_nonnegative",
        ),
        CheckConstraint(
            "price_amount = platform_fee_amount + coach_earnings_amount",
            name="booking_allocation_balanced",
        ),
        CheckConstraint(
            "currency = lower(currency) AND char_length(currency) = 3",
            name="booking_currency_iso_code",
        ),
        Index("ix_bookings_lesson_status", "lesson_id", "status"),
        Index("ix_bookings_learner_created_at", "learner_id", "created_at"),
        Index(
            "uq_bookings_active_lesson_learner",
            "lesson_id",
            "learner_id",
            unique=True,
            postgresql_where=text(
                "status IN ('reserved', 'confirmed', 'completed', 'disputed', "
                "'coach_no_show', 'learner_no_show')"
            ),
        ),
    )


class Payment(TimestampMixin, Base):
    __tablename__ = "payments"

    id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        primary_key=True,
        default=uuid4,
    )
    booking_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("bookings.id", ondelete="RESTRICT"),
        nullable=False,
    )
    stripe_payment_intent_id: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
        unique=True,
    )
    stripe_charge_id: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True,
        unique=True,
    )
    amount: Mapped[int] = mapped_column(BigInteger, nullable=False)
    currency: Mapped[str] = mapped_column(String(3), nullable=False)
    status: Mapped[PaymentStatus] = mapped_column(
        SQLAlchemyEnum(
            PaymentStatus,
            name="payment_status",
            values_callable=_enum_values,
            create_type=False,
        ),
        nullable=False,
    )
    paid_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    __table_args__ = (
        CheckConstraint("amount > 0", name="payment_amount_positive"),
        CheckConstraint(
            "currency = lower(currency) AND char_length(currency) = 3",
            name="payment_currency_iso_code",
        ),
        UniqueConstraint("booking_id", name="uq_payments_booking_id"),
        Index("ix_payments_booking_created_at", "booking_id", "created_at"),
    )


class Refund(TimestampMixin, Base):
    __tablename__ = "refunds"

    id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        primary_key=True,
        default=uuid4,
    )
    booking_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("bookings.id", ondelete="RESTRICT"),
        nullable=False,
    )
    payment_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("payments.id", ondelete="RESTRICT"),
        nullable=False,
    )
    stripe_refund_id: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True,
        unique=True,
    )
    amount: Mapped[int] = mapped_column(BigInteger, nullable=False)
    reason: Mapped[str] = mapped_column(String(100), nullable=False)
    status: Mapped[RefundStatus] = mapped_column(
        SQLAlchemyEnum(
            RefundStatus,
            name="refund_status",
            values_callable=_enum_values,
        ),
        nullable=False,
        default=RefundStatus.PENDING,
        server_default=RefundStatus.PENDING.value,
    )
    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    __table_args__ = (
        CheckConstraint("amount > 0", name="refund_amount_positive"),
        Index("ix_refunds_booking_created_at", "booking_id", "created_at"),
    )


class CoachTransfer(TimestampMixin, Base):
    __tablename__ = "coach_transfers"

    id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        primary_key=True,
        default=uuid4,
    )
    booking_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("bookings.id", ondelete="RESTRICT"),
        nullable=False,
    )
    coach_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
    )
    stripe_transfer_id: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True,
        unique=True,
    )
    amount: Mapped[int] = mapped_column(BigInteger, nullable=False)
    currency: Mapped[str] = mapped_column(String(3), nullable=False)
    status: Mapped[TransferStatus] = mapped_column(
        SQLAlchemyEnum(
            TransferStatus,
            name="transfer_status",
            values_callable=_enum_values,
        ),
        nullable=False,
        default=TransferStatus.PENDING,
        server_default=TransferStatus.PENDING.value,
    )
    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    __table_args__ = (
        CheckConstraint("amount > 0", name="coach_transfer_amount_positive"),
        UniqueConstraint("booking_id", name="uq_coach_transfers_booking_id"),
        Index("ix_coach_transfers_coach_created_at", "coach_id", "created_at"),
    )


class Attendance(TimestampMixin, Base):
    __tablename__ = "attendance"

    id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        primary_key=True,
        default=uuid4,
    )
    booking_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("bookings.id", ondelete="RESTRICT"),
        nullable=False,
        unique=True,
    )
    coach_confirmation: Mapped[AttendanceConfirmation] = mapped_column(
        SQLAlchemyEnum(
            AttendanceConfirmation,
            name="attendance_confirmation",
            values_callable=_enum_values,
        ),
        nullable=False,
        default=AttendanceConfirmation.PENDING,
        server_default=AttendanceConfirmation.PENDING.value,
    )
    learner_confirmation: Mapped[AttendanceConfirmation] = mapped_column(
        SQLAlchemyEnum(
            AttendanceConfirmation,
            name="attendance_confirmation",
            values_callable=_enum_values,
            create_type=False,
        ),
        nullable=False,
        default=AttendanceConfirmation.PENDING,
        server_default=AttendanceConfirmation.PENDING.value,
    )
    status: Mapped[AttendanceStatus] = mapped_column(
        SQLAlchemyEnum(
            AttendanceStatus,
            name="attendance_status",
            values_callable=_enum_values,
        ),
        nullable=False,
        default=AttendanceStatus.PENDING,
        server_default=AttendanceStatus.PENDING.value,
    )
    coach_confirmed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    learner_confirmed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    verified_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    evidence: Mapped[dict[str, object] | None] = mapped_column(
        JSONB,
        nullable=True,
    )


class PaymentLedger(Base):
    __tablename__ = "payment_ledger"

    id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        primary_key=True,
        default=uuid4,
    )
    transaction_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        nullable=False,
    )
    booking_id: Mapped[UUID | None] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("bookings.id", ondelete="RESTRICT"),
        nullable=True,
    )
    entry_type: Mapped[LedgerEntryType] = mapped_column(
        SQLAlchemyEnum(
            LedgerEntryType,
            name="ledger_entry_type",
            values_callable=_enum_values,
        ),
        nullable=False,
    )
    account: Mapped[LedgerAccount] = mapped_column(
        SQLAlchemyEnum(
            LedgerAccount,
            name="ledger_account",
            values_callable=_enum_values,
        ),
        nullable=False,
    )
    direction: Mapped[LedgerDirection] = mapped_column(
        SQLAlchemyEnum(
            LedgerDirection,
            name="ledger_direction",
            values_callable=_enum_values,
        ),
        nullable=False,
    )
    amount: Mapped[int] = mapped_column(BigInteger, nullable=False)
    currency: Mapped[str] = mapped_column(String(3), nullable=False)
    external_reference: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True,
    )
    description: Mapped[str] = mapped_column(String(500), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("now()"),
    )

    __table_args__ = (
        CheckConstraint("amount > 0", name="ledger_amount_positive"),
        Index("ix_payment_ledger_booking_created_at", "booking_id", "created_at"),
        Index("ix_payment_ledger_transaction_id", "transaction_id"),
    )


class StripeWebhookEvent(Base):
    __tablename__ = "stripe_webhook_events"

    stripe_event_id: Mapped[str] = mapped_column(String(255), primary_key=True)
    event_type: Mapped[str] = mapped_column(String(255), nullable=False)
    stripe_object_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    stripe_account_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    status: Mapped[WebhookEventStatus] = mapped_column(
        SQLAlchemyEnum(
            WebhookEventStatus,
            name="webhook_event_status",
            values_callable=_enum_values,
        ),
        nullable=False,
        default=WebhookEventStatus.PENDING,
        server_default=WebhookEventStatus.PENDING.value,
    )
    received_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("now()"),
    )
    processed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    attempt_count: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
        server_default="0",
    )
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)

    __table_args__ = (
        Index("ix_webhook_events_status_received", "status", "received_at"),
    )


class SettlementOperation(TimestampMixin, Base):
    __tablename__ = "settlement_operations"

    operation_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        primary_key=True,
        default=uuid4,
    )
    booking_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("bookings.id", ondelete="RESTRICT"),
        nullable=False,
    )
    operation_type: Mapped[OperationType] = mapped_column(
        SQLAlchemyEnum(
            OperationType,
            name="settlement_operation_type",
            values_callable=_enum_values,
        ),
        nullable=False,
    )
    idempotency_key: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
        unique=True,
    )
    stripe_object_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    amount: Mapped[int | None] = mapped_column(BigInteger, nullable=True)
    context: Mapped[dict[str, object] | None] = mapped_column(JSONB, nullable=True)
    status: Mapped[OperationStatus] = mapped_column(
        SQLAlchemyEnum(
            OperationStatus,
            name="settlement_operation_status",
            values_callable=_enum_values,
        ),
        nullable=False,
        default=OperationStatus.PENDING,
        server_default=OperationStatus.PENDING.value,
    )
    attempt_count: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
        server_default="0",
    )
    next_attempt_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    last_error: Mapped[str | None] = mapped_column(Text, nullable=True)

    __table_args__ = (
        UniqueConstraint(
            "booking_id",
            "operation_type",
            name="uq_settlement_operation_booking_type",
        ),
        Index(
            "ix_settlement_operations_status_next_attempt",
            "status",
            "next_attempt_at",
        ),
    )


class CoachPayout(TimestampMixin, Base):
    __tablename__ = "coach_payouts"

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
    stripe_payout_id: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
        unique=True,
    )
    amount: Mapped[int] = mapped_column(BigInteger, nullable=False)
    currency: Mapped[str] = mapped_column(String(3), nullable=False)
    status: Mapped[PayoutStatus] = mapped_column(
        SQLAlchemyEnum(
            PayoutStatus,
            name="payout_status",
            values_callable=_enum_values,
        ),
        nullable=False,
    )
    arrival_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    failure_code: Mapped[str | None] = mapped_column(String(255), nullable=True)

    __table_args__ = (
        CheckConstraint("amount > 0", name="coach_payout_amount_positive"),
        Index("ix_coach_payouts_coach_created_at", "coach_id", "created_at"),
    )


class DisputeResolution(TimestampMixin, Base):
    __tablename__ = "dispute_resolutions"

    id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        primary_key=True,
        default=uuid4,
    )
    booking_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("bookings.id", ondelete="RESTRICT"),
        nullable=False,
    )
    decided_by: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
    )
    decision: Mapped[str] = mapped_column(String(100), nullable=False)
    evidence: Mapped[dict[str, object]] = mapped_column(JSONB, nullable=False)
    rationale: Mapped[str] = mapped_column(Text, nullable=False)
    decided_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
    )

    __table_args__ = (Index("ix_dispute_resolutions_booking", "booking_id"),)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        primary_key=True,
        default=uuid4,
    )
    actor_user_id: Mapped[UUID | None] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=True,
    )
    action: Mapped[str] = mapped_column(String(255), nullable=False)
    resource_type: Mapped[str] = mapped_column(String(100), nullable=False)
    resource_id: Mapped[str] = mapped_column(String(255), nullable=False)
    details: Mapped[dict[str, object] | None] = mapped_column(JSONB, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=text("now()"),
    )

    __table_args__ = (Index("ix_audit_logs_resource", "resource_type", "resource_id"),)


class NotificationOutbox(TimestampMixin, Base):
    __tablename__ = "notification_outbox"

    id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        primary_key=True,
        default=uuid4,
    )
    user_id: Mapped[UUID] = mapped_column(
        PostgreSQLUUID(as_uuid=True),
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
    )
    event_type: Mapped[str] = mapped_column(String(100), nullable=False)
    payload: Mapped[dict[str, object]] = mapped_column(JSONB, nullable=False)
    delivered: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
        server_default="false",
    )
    delivered_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    __table_args__ = (
        Index("ix_notification_outbox_pending", "delivered", "created_at"),
    )
