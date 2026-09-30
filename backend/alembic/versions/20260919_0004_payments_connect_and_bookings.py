"""Add Connect fields, lesson booking terms, and payment tables.

Revision ID: 20260919_0004
Revises: 20260919_0003
Create Date: 2026-09-19 15:10:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "20260919_0004"
down_revision: str | None = "20260919_0003"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

coach_status = postgresql.ENUM(
    "not_applied",
    "under_review",
    "verified",
    "suspended",
    name="coach_status",
    create_type=False,
)
connect_account_status = postgresql.ENUM(
    "not_created",
    "onboarding",
    "restricted",
    "ready",
    name="connect_account_status",
    create_type=False,
)
booking_status = postgresql.ENUM(
    "reserved",
    "confirmed",
    "cancelled",
    "completed",
    "disputed",
    "coach_no_show",
    "learner_no_show",
    "refunded",
    "expired",
    name="booking_status",
    create_type=False,
)
payment_status = postgresql.ENUM(
    "requires_payment",
    "processing",
    "paid",
    "failed",
    "partially_refunded",
    "refunded",
    "disputed",
    name="payment_status",
    create_type=False,
)
refund_status = postgresql.ENUM(
    "pending",
    "succeeded",
    "failed",
    "cancelled",
    name="refund_status",
    create_type=False,
)
transfer_status = postgresql.ENUM(
    "pending",
    "succeeded",
    "failed",
    "reversed",
    "partially_reversed",
    name="transfer_status",
    create_type=False,
)
attendance_confirmation = postgresql.ENUM(
    "pending",
    "attended",
    "no_show",
    name="attendance_confirmation",
    create_type=False,
)
attendance_status = postgresql.ENUM(
    "pending",
    "verified",
    "disputed",
    "coach_no_show",
    "learner_no_show",
    name="attendance_status",
    create_type=False,
)
ledger_entry_type = postgresql.ENUM(
    "learner_payment",
    "coach_liability",
    "platform_commission",
    "refund",
    "coach_transfer",
    "processing_fee",
    "reversal",
    "adjustment",
    name="ledger_entry_type",
    create_type=False,
)
ledger_account = postgresql.ENUM(
    "cash",
    "coach_liability",
    "platform_commission",
    "refund_liability",
    "processing_fees",
    "adjustments",
    name="ledger_account",
    create_type=False,
)
ledger_direction = postgresql.ENUM(
    "debit",
    "credit",
    name="ledger_direction",
    create_type=False,
)
webhook_event_status = postgresql.ENUM(
    "pending",
    "processing",
    "processed",
    "retry",
    "failed",
    name="webhook_event_status",
    create_type=False,
)
settlement_operation_type = postgresql.ENUM(
    "create_refund",
    "create_transfer",
    "reverse_transfer",
    "reconcile_payment",
    "finalize_group",
    name="settlement_operation_type",
    create_type=False,
)
settlement_operation_status = postgresql.ENUM(
    "pending",
    "processing",
    "succeeded",
    "retry",
    "failed",
    "requires_reconciliation",
    name="settlement_operation_status",
    create_type=False,
)
payout_status = postgresql.ENUM(
    "pending",
    "in_transit",
    "paid",
    "failed",
    "cancelled",
    name="payout_status",
    create_type=False,
)


def upgrade() -> None:
    bind = op.get_bind()
    coach_status.create(bind, checkfirst=True)
    connect_account_status.create(bind, checkfirst=True)
    booking_status.create(bind, checkfirst=True)
    payment_status.create(bind, checkfirst=True)
    refund_status.create(bind, checkfirst=True)
    transfer_status.create(bind, checkfirst=True)
    attendance_confirmation.create(bind, checkfirst=True)
    attendance_status.create(bind, checkfirst=True)
    ledger_entry_type.create(bind, checkfirst=True)
    ledger_account.create(bind, checkfirst=True)
    ledger_direction.create(bind, checkfirst=True)
    webhook_event_status.create(bind, checkfirst=True)
    settlement_operation_type.create(bind, checkfirst=True)
    settlement_operation_status.create(bind, checkfirst=True)
    payout_status.create(bind, checkfirst=True)

    op.add_column(
        "users",
        sa.Column(
            "coach_status",
            coach_status,
            server_default=sa.text("'not_applied'"),
            nullable=False,
        ),
    )
    op.add_column(
        "users",
        sa.Column(
            "is_admin",
            sa.Boolean(),
            server_default=sa.text("false"),
            nullable=False,
        ),
    )
    op.add_column(
        "users", sa.Column("stripe_customer_id", sa.String(255), nullable=True)
    )
    op.add_column(
        "users", sa.Column("stripe_account_id", sa.String(255), nullable=True)
    )
    op.add_column(
        "users",
        sa.Column(
            "connect_account_status",
            connect_account_status,
            server_default=sa.text("'not_created'"),
            nullable=False,
        ),
    )
    op.add_column(
        "users",
        sa.Column(
            "coach_no_show_incidents",
            sa.Integer(),
            server_default="0",
            nullable=False,
        ),
    )
    op.create_index("ix_users_coach_status", "users", ["coach_status"])
    op.create_unique_constraint(
        "uq_users_stripe_customer_id", "users", ["stripe_customer_id"]
    )
    op.create_unique_constraint(
        "uq_users_stripe_account_id", "users", ["stripe_account_id"]
    )

    op.execute("ALTER TYPE lesson_type RENAME VALUE 'individual' TO 'private'")
    op.execute("ALTER TYPE lesson_state ADD VALUE IF NOT EXISTS 'pending_minimum'")

    op.drop_constraint(
        op.f("ck_lessons_lesson_type_capacity"), "lessons", type_="check"
    )
    op.add_column("lessons", sa.Column("title", sa.String(200), nullable=True))
    op.add_column(
        "lessons",
        sa.Column("description", sa.Text(), server_default="", nullable=False),
    )
    op.add_column("lessons", sa.Column("min_participants", sa.Integer(), nullable=True))
    op.add_column("lessons", sa.Column("max_participants", sa.Integer(), nullable=True))
    op.add_column(
        "lessons",
        sa.Column("booking_cutoff_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.add_column(
        "lessons",
        sa.Column("group_finalization_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.add_column(
        "lessons",
        sa.Column("group_finalized_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.execute(
        """
        UPDATE lessons
        SET
            title = COALESCE(title, 'Untitled lesson'),
            min_participants = CASE
                WHEN lesson_type = 'private' THEN 1
                ELSE 2
            END,
            max_participants = CASE
                WHEN lesson_type = 'private' THEN 1
                ELSE COALESCE(seat_capacity, 2)
            END,
            booking_cutoff_at = COALESCE(booking_cutoff_at, starts_at),
            group_finalization_at = CASE
                WHEN lesson_type = 'group'
                THEN starts_at - INTERVAL '6 hours'
                ELSE NULL
            END
        """
    )
    op.alter_column("lessons", "title", nullable=False)
    op.alter_column("lessons", "min_participants", nullable=False)
    op.alter_column("lessons", "max_participants", nullable=False)
    op.alter_column("lessons", "booking_cutoff_at", nullable=False)
    op.drop_column("lessons", "seat_capacity")
    op.create_check_constraint(
        "lesson_type_capacity",
        "lessons",
        "(lesson_type = 'group' AND min_participants = 2 "
        "AND max_participants >= 2 AND group_finalization_at IS NOT NULL) OR "
        "(lesson_type = 'private' AND min_participants = 1 "
        "AND max_participants = 1 AND group_finalization_at IS NULL)",
    )
    op.create_check_constraint(
        "lesson_booking_cutoff_before_start",
        "lessons",
        "booking_cutoff_at <= starts_at",
    )
    op.create_check_constraint(
        "lesson_group_finalization_before_start",
        "lessons",
        "group_finalization_at IS NULL OR group_finalization_at <= starts_at",
    )

    op.create_table(
        "bookings",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("lesson_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("learner_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "status",
            booking_status,
            server_default=sa.text("'reserved'"),
            nullable=False,
        ),
        sa.Column(
            "payment_status",
            payment_status,
            server_default=sa.text("'requires_payment'"),
            nullable=False,
        ),
        sa.Column("price_amount", sa.BigInteger(), nullable=False),
        sa.Column("currency", sa.String(3), nullable=False),
        sa.Column("commission_basis_points", sa.Integer(), nullable=False),
        sa.Column("platform_fee_amount", sa.BigInteger(), nullable=False),
        sa.Column("coach_earnings_amount", sa.BigInteger(), nullable=False),
        sa.Column("commission_policy_version", sa.String(50), nullable=False),
        sa.Column("cancellation_policy_version", sa.String(50), nullable=False),
        sa.Column("reservation_expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("confirmed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("cancelled_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("settlement_eligible_at", sa.DateTime(timezone=True), nullable=True),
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
        sa.CheckConstraint("price_amount > 0", name="booking_price_positive"),
        sa.CheckConstraint(
            "commission_basis_points BETWEEN 0 AND 10000",
            name="booking_commission_basis_points",
        ),
        sa.CheckConstraint(
            "platform_fee_amount >= 0 AND coach_earnings_amount >= 0",
            name="booking_allocations_nonnegative",
        ),
        sa.CheckConstraint(
            "price_amount = platform_fee_amount + coach_earnings_amount",
            name="booking_allocation_balanced",
        ),
        sa.CheckConstraint(
            "currency = lower(currency) AND char_length(currency) = 3",
            name="booking_currency_iso_code",
        ),
        sa.ForeignKeyConstraint(
            ["lesson_id"],
            ["lessons.id"],
            name=op.f("fk_bookings_lesson_id_lessons"),
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["learner_id"],
            ["users.id"],
            name=op.f("fk_bookings_learner_id_users"),
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_bookings")),
    )
    op.create_index("ix_bookings_lesson_status", "bookings", ["lesson_id", "status"])
    op.create_index(
        "ix_bookings_learner_created_at",
        "bookings",
        ["learner_id", "created_at"],
    )
    op.create_index(
        "uq_bookings_active_lesson_learner",
        "bookings",
        ["lesson_id", "learner_id"],
        unique=True,
        postgresql_where=sa.text(
            "status IN ('reserved', 'confirmed', 'completed', 'disputed', "
            "'coach_no_show', 'learner_no_show')"
        ),
    )

    op.create_table(
        "payments",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("booking_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("stripe_payment_intent_id", sa.String(255), nullable=False),
        sa.Column("stripe_charge_id", sa.String(255), nullable=True),
        sa.Column("amount", sa.BigInteger(), nullable=False),
        sa.Column("currency", sa.String(3), nullable=False),
        sa.Column("status", payment_status, nullable=False),
        sa.Column("paid_at", sa.DateTime(timezone=True), nullable=True),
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
        sa.CheckConstraint("amount > 0", name="payment_amount_positive"),
        sa.CheckConstraint(
            "currency = lower(currency) AND char_length(currency) = 3",
            name="payment_currency_iso_code",
        ),
        sa.ForeignKeyConstraint(
            ["booking_id"],
            ["bookings.id"],
            name=op.f("fk_payments_booking_id_bookings"),
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_payments")),
        sa.UniqueConstraint(
            "stripe_payment_intent_id", name="uq_payments_stripe_payment_intent_id"
        ),
        sa.UniqueConstraint("stripe_charge_id", name="uq_payments_stripe_charge_id"),
        sa.UniqueConstraint("booking_id", name="uq_payments_booking_id"),
    )
    op.create_index(
        "ix_payments_booking_created_at",
        "payments",
        ["booking_id", "created_at"],
    )

    op.create_table(
        "refunds",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("booking_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("payment_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("stripe_refund_id", sa.String(255), nullable=True),
        sa.Column("amount", sa.BigInteger(), nullable=False),
        sa.Column("reason", sa.String(100), nullable=False),
        sa.Column(
            "status",
            refund_status,
            server_default=sa.text("'pending'"),
            nullable=False,
        ),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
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
        sa.CheckConstraint("amount > 0", name="refund_amount_positive"),
        sa.ForeignKeyConstraint(
            ["booking_id"],
            ["bookings.id"],
            name=op.f("fk_refunds_booking_id_bookings"),
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["payment_id"],
            ["payments.id"],
            name=op.f("fk_refunds_payment_id_payments"),
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_refunds")),
        sa.UniqueConstraint("stripe_refund_id", name="uq_refunds_stripe_refund_id"),
    )
    op.create_index(
        "ix_refunds_booking_created_at", "refunds", ["booking_id", "created_at"]
    )

    op.create_table(
        "coach_transfers",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("booking_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("coach_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("stripe_transfer_id", sa.String(255), nullable=True),
        sa.Column("amount", sa.BigInteger(), nullable=False),
        sa.Column("currency", sa.String(3), nullable=False),
        sa.Column(
            "status",
            transfer_status,
            server_default=sa.text("'pending'"),
            nullable=False,
        ),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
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
        sa.CheckConstraint("amount > 0", name="coach_transfer_amount_positive"),
        sa.ForeignKeyConstraint(
            ["booking_id"],
            ["bookings.id"],
            name=op.f("fk_coach_transfers_booking_id_bookings"),
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["coach_id"],
            ["users.id"],
            name=op.f("fk_coach_transfers_coach_id_users"),
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_coach_transfers")),
        sa.UniqueConstraint("booking_id", name="uq_coach_transfers_booking_id"),
        sa.UniqueConstraint(
            "stripe_transfer_id", name="uq_coach_transfers_stripe_transfer_id"
        ),
    )
    op.create_index(
        "ix_coach_transfers_coach_created_at",
        "coach_transfers",
        ["coach_id", "created_at"],
    )

    op.create_table(
        "attendance",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("booking_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "coach_confirmation",
            attendance_confirmation,
            server_default=sa.text("'pending'"),
            nullable=False,
        ),
        sa.Column(
            "learner_confirmation",
            attendance_confirmation,
            server_default=sa.text("'pending'"),
            nullable=False,
        ),
        sa.Column(
            "status",
            attendance_status,
            server_default=sa.text("'pending'"),
            nullable=False,
        ),
        sa.Column("coach_confirmed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("learner_confirmed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("verified_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("evidence", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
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
            ["booking_id"],
            ["bookings.id"],
            name=op.f("fk_attendance_booking_id_bookings"),
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_attendance")),
        sa.UniqueConstraint("booking_id", name="uq_attendance_booking_id"),
    )

    op.create_table(
        "payment_ledger",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("transaction_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("booking_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("entry_type", ledger_entry_type, nullable=False),
        sa.Column("account", ledger_account, nullable=False),
        sa.Column("direction", ledger_direction, nullable=False),
        sa.Column("amount", sa.BigInteger(), nullable=False),
        sa.Column("currency", sa.String(3), nullable=False),
        sa.Column("external_reference", sa.String(255), nullable=True),
        sa.Column("description", sa.String(500), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint("amount > 0", name="ledger_amount_positive"),
        sa.ForeignKeyConstraint(
            ["booking_id"],
            ["bookings.id"],
            name=op.f("fk_payment_ledger_booking_id_bookings"),
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_payment_ledger")),
    )
    op.create_index(
        "ix_payment_ledger_booking_created_at",
        "payment_ledger",
        ["booking_id", "created_at"],
    )
    op.create_index(
        "ix_payment_ledger_transaction_id", "payment_ledger", ["transaction_id"]
    )

    op.create_table(
        "stripe_webhook_events",
        sa.Column("stripe_event_id", sa.String(255), nullable=False),
        sa.Column("event_type", sa.String(255), nullable=False),
        sa.Column("stripe_object_id", sa.String(255), nullable=True),
        sa.Column("stripe_account_id", sa.String(255), nullable=True),
        sa.Column(
            "status",
            webhook_event_status,
            server_default=sa.text("'pending'"),
            nullable=False,
        ),
        sa.Column(
            "received_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column("processed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("attempt_count", sa.Integer(), server_default="0", nullable=False),
        sa.Column("error_message", sa.Text(), nullable=True),
        sa.PrimaryKeyConstraint(
            "stripe_event_id", name=op.f("pk_stripe_webhook_events")
        ),
    )
    op.create_index(
        "ix_webhook_events_status_received",
        "stripe_webhook_events",
        ["status", "received_at"],
    )

    op.create_table(
        "settlement_operations",
        sa.Column("operation_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("booking_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("operation_type", settlement_operation_type, nullable=False),
        sa.Column("idempotency_key", sa.String(255), nullable=False),
        sa.Column("stripe_object_id", sa.String(255), nullable=True),
        sa.Column("amount", sa.BigInteger(), nullable=True),
        sa.Column("context", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column(
            "status",
            settlement_operation_status,
            server_default=sa.text("'pending'"),
            nullable=False,
        ),
        sa.Column("attempt_count", sa.Integer(), server_default="0", nullable=False),
        sa.Column("next_attempt_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("last_error", sa.Text(), nullable=True),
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
            ["booking_id"],
            ["bookings.id"],
            name=op.f("fk_settlement_operations_booking_id_bookings"),
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("operation_id", name=op.f("pk_settlement_operations")),
        sa.UniqueConstraint(
            "idempotency_key", name="uq_settlement_operations_idempotency_key"
        ),
        sa.UniqueConstraint(
            "booking_id",
            "operation_type",
            name="uq_settlement_operation_booking_type",
        ),
    )
    op.create_index(
        "ix_settlement_operations_status_next_attempt",
        "settlement_operations",
        ["status", "next_attempt_at"],
    )

    op.create_table(
        "coach_payouts",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("coach_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("stripe_payout_id", sa.String(255), nullable=False),
        sa.Column("amount", sa.BigInteger(), nullable=False),
        sa.Column("currency", sa.String(3), nullable=False),
        sa.Column("status", payout_status, nullable=False),
        sa.Column("arrival_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("failure_code", sa.String(255), nullable=True),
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
        sa.CheckConstraint("amount > 0", name="coach_payout_amount_positive"),
        sa.ForeignKeyConstraint(
            ["coach_id"],
            ["users.id"],
            name=op.f("fk_coach_payouts_coach_id_users"),
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_coach_payouts")),
        sa.UniqueConstraint(
            "stripe_payout_id", name="uq_coach_payouts_stripe_payout_id"
        ),
    )
    op.create_index(
        "ix_coach_payouts_coach_created_at",
        "coach_payouts",
        ["coach_id", "created_at"],
    )

    op.create_table(
        "dispute_resolutions",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("booking_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("decided_by", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("decision", sa.String(100), nullable=False),
        sa.Column("evidence", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("rationale", sa.Text(), nullable=False),
        sa.Column("decided_at", sa.DateTime(timezone=True), nullable=False),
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
            ["booking_id"],
            ["bookings.id"],
            name=op.f("fk_dispute_resolutions_booking_id_bookings"),
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["decided_by"],
            ["users.id"],
            name=op.f("fk_dispute_resolutions_decided_by_users"),
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_dispute_resolutions")),
    )
    op.create_index(
        "ix_dispute_resolutions_booking", "dispute_resolutions", ["booking_id"]
    )

    op.create_table(
        "audit_logs",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("actor_user_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("action", sa.String(255), nullable=False),
        sa.Column("resource_type", sa.String(100), nullable=False),
        sa.Column("resource_id", sa.String(255), nullable=False),
        sa.Column("details", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["actor_user_id"],
            ["users.id"],
            name=op.f("fk_audit_logs_actor_user_id_users"),
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_audit_logs")),
    )
    op.create_index(
        "ix_audit_logs_resource",
        "audit_logs",
        ["resource_type", "resource_id"],
    )

    op.create_table(
        "notification_outbox",
        sa.Column("id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("event_type", sa.String(100), nullable=False),
        sa.Column("payload", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("delivered", sa.Boolean(), server_default="false", nullable=False),
        sa.Column("delivered_at", sa.DateTime(timezone=True), nullable=True),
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
            ["user_id"],
            ["users.id"],
            name=op.f("fk_notification_outbox_user_id_users"),
            ondelete="RESTRICT",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_notification_outbox")),
    )
    op.create_index(
        "ix_notification_outbox_pending",
        "notification_outbox",
        ["delivered", "created_at"],
    )


def downgrade() -> None:
    op.drop_index("ix_notification_outbox_pending", table_name="notification_outbox")
    op.drop_table("notification_outbox")
    op.drop_index("ix_audit_logs_resource", table_name="audit_logs")
    op.drop_table("audit_logs")
    op.drop_index("ix_dispute_resolutions_booking", table_name="dispute_resolutions")
    op.drop_table("dispute_resolutions")
    op.drop_index("ix_coach_payouts_coach_created_at", table_name="coach_payouts")
    op.drop_table("coach_payouts")
    op.drop_index(
        "ix_settlement_operations_status_next_attempt",
        table_name="settlement_operations",
    )
    op.drop_table("settlement_operations")
    op.drop_index(
        "ix_webhook_events_status_received", table_name="stripe_webhook_events"
    )
    op.drop_table("stripe_webhook_events")
    op.drop_index("ix_payment_ledger_transaction_id", table_name="payment_ledger")
    op.drop_index("ix_payment_ledger_booking_created_at", table_name="payment_ledger")
    op.drop_table("payment_ledger")
    op.drop_table("attendance")
    op.drop_index("ix_coach_transfers_coach_created_at", table_name="coach_transfers")
    op.drop_table("coach_transfers")
    op.drop_index("ix_refunds_booking_created_at", table_name="refunds")
    op.drop_table("refunds")
    op.drop_index("ix_payments_booking_created_at", table_name="payments")
    op.drop_table("payments")
    op.drop_index("uq_bookings_active_lesson_learner", table_name="bookings")
    op.drop_index("ix_bookings_learner_created_at", table_name="bookings")
    op.drop_index("ix_bookings_lesson_status", table_name="bookings")
    op.drop_table("bookings")

    op.drop_constraint(
        "lesson_group_finalization_before_start", "lessons", type_="check"
    )
    op.drop_constraint(
        "lesson_booking_cutoff_before_start", "lessons", type_="check"
    )
    op.drop_constraint("lesson_type_capacity", "lessons", type_="check")
    op.add_column("lessons", sa.Column("seat_capacity", sa.Integer(), nullable=True))
    op.execute(
        """
        UPDATE lessons
        SET seat_capacity = CASE
            WHEN lesson_type = 'group' THEN max_participants
            ELSE NULL
        END
        """
    )
    op.drop_column("lessons", "group_finalized_at")
    op.drop_column("lessons", "group_finalization_at")
    op.drop_column("lessons", "booking_cutoff_at")
    op.drop_column("lessons", "max_participants")
    op.drop_column("lessons", "min_participants")
    op.drop_column("lessons", "description")
    op.drop_column("lessons", "title")
    op.create_check_constraint(
        "lesson_type_capacity",
        "lessons",
        "(lesson_type = 'group' AND seat_capacity > 0) OR "
        "(lesson_type = 'private' AND seat_capacity IS NULL)",
    )
    op.execute("ALTER TYPE lesson_type RENAME VALUE 'private' TO 'individual'")

    op.drop_constraint("uq_users_stripe_account_id", "users", type_="unique")
    op.drop_constraint("uq_users_stripe_customer_id", "users", type_="unique")
    op.drop_index("ix_users_coach_status", table_name="users")
    op.drop_column("users", "coach_no_show_incidents")
    op.drop_column("users", "connect_account_status")
    op.drop_column("users", "stripe_account_id")
    op.drop_column("users", "stripe_customer_id")
    op.drop_column("users", "is_admin")
    op.drop_column("users", "coach_status")

    bind = op.get_bind()
    payout_status.drop(bind, checkfirst=True)
    settlement_operation_status.drop(bind, checkfirst=True)
    settlement_operation_type.drop(bind, checkfirst=True)
    webhook_event_status.drop(bind, checkfirst=True)
    ledger_direction.drop(bind, checkfirst=True)
    ledger_account.drop(bind, checkfirst=True)
    ledger_entry_type.drop(bind, checkfirst=True)
    attendance_status.drop(bind, checkfirst=True)
    attendance_confirmation.drop(bind, checkfirst=True)
    transfer_status.drop(bind, checkfirst=True)
    refund_status.drop(bind, checkfirst=True)
    payment_status.drop(bind, checkfirst=True)
    booking_status.drop(bind, checkfirst=True)
    connect_account_status.drop(bind, checkfirst=True)
    coach_status.drop(bind, checkfirst=True)
