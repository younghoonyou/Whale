from datetime import datetime
from uuid import UUID

from sqlalchemy import Select, exists, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.domains.lessons.models import Lesson, LessonState, LessonType
from app.domains.payments.models import (
    Attendance,
    Booking,
    BookingStatus,
    CoachPayout,
    CoachTransfer,
    LedgerEntryType,
    OperationStatus,
    Payment,
    PaymentLedger,
    PaymentStatus,
    Refund,
    SettlementOperation,
    StripeWebhookEvent,
    WebhookEventStatus,
)
from app.domains.users.models import User


class PaymentRepository:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def get_lesson(
        self,
        lesson_id: UUID,
        *,
        for_update: bool = False,
    ) -> Lesson | None:
        statement: Select[tuple[Lesson]] = select(Lesson).where(Lesson.id == lesson_id)
        if for_update:
            statement = statement.with_for_update()
        return await self.session.scalar(statement)

    async def get_booking(
        self,
        booking_id: UUID,
        *,
        for_update: bool = False,
    ) -> Booking | None:
        statement: Select[tuple[Booking]] = select(Booking).where(
            Booking.id == booking_id
        )
        if for_update:
            statement = statement.with_for_update()
        return await self.session.scalar(statement)

    async def get_payment_for_booking(self, booking_id: UUID) -> Payment | None:
        return await self.session.scalar(
            select(Payment)
            .where(Payment.booking_id == booking_id)
            .order_by(Payment.created_at.desc())
            .limit(1)
        )

    async def get_payment_by_intent(
        self,
        payment_intent_id: str,
        *,
        for_update: bool = False,
    ) -> Payment | None:
        statement: Select[tuple[Payment]] = select(Payment).where(
            Payment.stripe_payment_intent_id == payment_intent_id
        )
        if for_update:
            statement = statement.with_for_update()
        return await self.session.scalar(statement)

    async def get_attendance(
        self,
        booking_id: UUID,
        *,
        for_update: bool = False,
    ) -> Attendance | None:
        statement: Select[tuple[Attendance]] = select(Attendance).where(
            Attendance.booking_id == booking_id
        )
        if for_update:
            statement = statement.with_for_update()
        return await self.session.scalar(statement)

    async def count_reserved_capacity(
        self,
        lesson_id: UUID,
        *,
        now: datetime,
    ) -> int:
        active_reservation = or_(
            Booking.status.in_(
                (
                    BookingStatus.CONFIRMED,
                    BookingStatus.COMPLETED,
                    BookingStatus.DISPUTED,
                    BookingStatus.COACH_NO_SHOW,
                    BookingStatus.LEARNER_NO_SHOW,
                )
            ),
            (
                (Booking.status == BookingStatus.RESERVED)
                & (Booking.reservation_expires_at > now)
            ),
        )
        value = await self.session.scalar(
            select(func.count(Booking.id)).where(
                Booking.lesson_id == lesson_id,
                active_reservation,
            )
        )
        return int(value or 0)

    async def count_confirmed_paid(self, lesson_id: UUID) -> int:
        value = await self.session.scalar(
            select(func.count(Booking.id)).where(
                Booking.lesson_id == lesson_id,
                Booking.status == BookingStatus.CONFIRMED,
                Booking.payment_status == PaymentStatus.PAID,
            )
        )
        return int(value or 0)

    async def list_confirmed_paid(
        self,
        lesson_id: UUID,
        *,
        for_update: bool = False,
    ) -> list[Booking]:
        statement: Select[tuple[Booking]] = select(Booking).where(
            Booking.lesson_id == lesson_id,
            Booking.status == BookingStatus.CONFIRMED,
            Booking.payment_status == PaymentStatus.PAID,
        )
        if for_update:
            statement = statement.with_for_update()
        return list((await self.session.scalars(statement)).all())

    async def list_participants(self, lesson_id: UUID) -> list[Booking]:
        return list(
            (
                await self.session.scalars(
                    select(Booking)
                    .where(
                        Booking.lesson_id == lesson_id,
                        Booking.status != BookingStatus.EXPIRED,
                    )
                    .order_by(Booking.created_at)
                )
            ).all()
        )

    async def claim_operations(
        self,
        *,
        now: datetime,
        limit: int,
    ) -> list[SettlementOperation]:
        statement = (
            select(SettlementOperation)
            .where(
                SettlementOperation.status.in_(
                    (OperationStatus.PENDING, OperationStatus.RETRY)
                ),
                or_(
                    SettlementOperation.next_attempt_at.is_(None),
                    SettlementOperation.next_attempt_at <= now,
                ),
            )
            .order_by(SettlementOperation.created_at)
            .limit(limit)
            .with_for_update(skip_locked=True)
        )
        return list((await self.session.scalars(statement)).all())

    async def claim_webhook_events(
        self,
        *,
        limit: int,
    ) -> list[StripeWebhookEvent]:
        statement = (
            select(StripeWebhookEvent)
            .where(
                StripeWebhookEvent.status.in_(
                    (WebhookEventStatus.PENDING, WebhookEventStatus.RETRY)
                )
            )
            .order_by(StripeWebhookEvent.received_at)
            .limit(limit)
            .with_for_update(skip_locked=True)
        )
        return list((await self.session.scalars(statement)).all())

    async def get_payment_by_charge(
        self,
        charge_id: str,
        *,
        for_update: bool = False,
    ) -> Payment | None:
        statement: Select[tuple[Payment]] = select(Payment).where(
            Payment.stripe_charge_id == charge_id
        )
        if for_update:
            statement = statement.with_for_update()
        return await self.session.scalar(statement)

    async def get_refund_by_stripe_id(self, stripe_refund_id: str) -> Refund | None:
        return await self.session.scalar(
            select(Refund).where(Refund.stripe_refund_id == stripe_refund_id)
        )

    async def get_refund(self, refund_id: UUID) -> Refund | None:
        return await self.session.get(Refund, refund_id)

    async def get_transfer_for_booking(self, booking_id: UUID) -> CoachTransfer | None:
        return await self.session.scalar(
            select(CoachTransfer).where(CoachTransfer.booking_id == booking_id)
        )

    async def get_transfer_by_stripe_id(
        self,
        stripe_transfer_id: str,
    ) -> CoachTransfer | None:
        return await self.session.scalar(
            select(CoachTransfer).where(
                CoachTransfer.stripe_transfer_id == stripe_transfer_id
            )
        )

    async def get_payout_by_stripe_id(
        self, stripe_payout_id: str
    ) -> CoachPayout | None:
        return await self.session.scalar(
            select(CoachPayout).where(CoachPayout.stripe_payout_id == stripe_payout_id)
        )

    async def get_user_by_stripe_account(self, account_id: str) -> User | None:
        return await self.session.scalar(
            select(User).where(User.stripe_account_id == account_id)
        )

    async def get_operation(
        self,
        operation_id: UUID,
        *,
        for_update: bool = False,
    ) -> SettlementOperation | None:
        statement: Select[tuple[SettlementOperation]] = select(
            SettlementOperation
        ).where(SettlementOperation.operation_id == operation_id)
        if for_update:
            statement = statement.with_for_update()
        return await self.session.scalar(statement)

    async def ledger_exists(
        self,
        *,
        external_reference: str,
        entry_type: LedgerEntryType,
    ) -> bool:
        value = await self.session.scalar(
            select(
                exists().where(
                    PaymentLedger.external_reference == external_reference,
                    PaymentLedger.entry_type == entry_type,
                )
            )
        )
        return bool(value)

    async def list_expired_reservations(
        self,
        *,
        now: datetime,
        limit: int,
    ) -> list[Booking]:
        statement = (
            select(Booking)
            .where(
                Booking.status == BookingStatus.RESERVED,
                Booking.reservation_expires_at <= now,
            )
            .order_by(Booking.reservation_expires_at)
            .limit(limit)
            .with_for_update(skip_locked=True)
        )
        return list((await self.session.scalars(statement)).all())

    async def list_due_group_finalizations(
        self,
        *,
        now: datetime,
        limit: int,
    ) -> list[Lesson]:
        statement = (
            select(Lesson)
            .where(
                Lesson.lesson_type == LessonType.GROUP,
                Lesson.group_finalized_at.is_(None),
                Lesson.group_finalization_at.is_not(None),
                Lesson.group_finalization_at <= now,
                Lesson.state == LessonState.PENDING_MINIMUM,
            )
            .order_by(Lesson.group_finalization_at)
            .limit(limit)
            .with_for_update(skip_locked=True)
        )
        return list((await self.session.scalars(statement)).all())

    async def list_settlement_ready(
        self,
        *,
        now: datetime,
        limit: int,
    ) -> list[Booking]:
        transfer_exists = exists().where(CoachTransfer.booking_id == Booking.id)
        statement = (
            select(Booking)
            .where(
                Booking.status == BookingStatus.COMPLETED,
                Booking.payment_status == PaymentStatus.PAID,
                Booking.settlement_eligible_at.is_not(None),
                Booking.settlement_eligible_at <= now,
                ~transfer_exists,
            )
            .order_by(Booking.settlement_eligible_at)
            .limit(limit)
            .with_for_update(skip_locked=True)
        )
        return list((await self.session.scalars(statement)).all())

    async def count_confirmed_paid_for_update(self, lesson_id: UUID) -> int:
        bookings = await self.list_confirmed_paid(lesson_id, for_update=True)
        return len(bookings)

    def add(self, instance: object) -> None:
        self.session.add(instance)

    def add_all(self, instances: list[object]) -> None:
        self.session.add_all(instances)

    async def flush(self) -> None:
        await self.session.flush()
