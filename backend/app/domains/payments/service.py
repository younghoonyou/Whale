from __future__ import annotations

from datetime import UTC, datetime, timedelta
from uuid import UUID, uuid4

from fastapi import status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings
from app.core.exceptions import AppError
from app.domains.lessons.models import (
    Lesson,
    LessonParticipant,
    LessonState,
    LessonType,
)
from app.domains.payments.models import (
    Attendance,
    AttendanceConfirmation,
    AttendanceStatus,
    AuditLog,
    Booking,
    BookingStatus,
    CoachPayout,
    CoachTransfer,
    DisputeResolution,
    LedgerAccount,
    LedgerDirection,
    LedgerEntryType,
    NotificationOutbox,
    OperationStatus,
    OperationType,
    Payment,
    PaymentLedger,
    PaymentStatus,
    PayoutStatus,
    Refund,
    RefundStatus,
    SettlementOperation,
    StripeWebhookEvent,
    TransferStatus,
    WebhookEventStatus,
)
from app.domains.payments.policies import (
    CANCELLATION_POLICY_VERSION,
    MIN_GROUP_PARTICIPANTS,
    calculate_cancellation,
    calculate_commission,
    cancellation_is_available,
)
from app.domains.payments.repository import PaymentRepository
from app.domains.payments.schemas import (
    AttendanceRead,
    BookingRead,
    CancellationRead,
    ConnectAccountRead,
    DisputeResolutionRequest,
    LessonCreate,
    LessonUpdate,
    NoShowReportRequest,
    ParticipantRead,
    PaymentIntentRead,
    PaymentRead,
)
from app.domains.payments.stripe_gateway import StripeGateway
from app.domains.users.models import CoachStatus, ConnectAccountStatus, User


def utc_now() -> datetime:
    return datetime.now(UTC)


def _not_found(resource: str) -> AppError:
    return AppError(
        code="RESOURCE_NOT_FOUND",
        message=f"The requested {resource} was not found.",
        status_code=status.HTTP_404_NOT_FOUND,
    )


def _forbidden(message: str = "You cannot access this resource.") -> AppError:
    return AppError(
        code="FORBIDDEN",
        message=message,
        status_code=status.HTTP_403_FORBIDDEN,
    )


class PaymentService:
    def __init__(
        self,
        session: AsyncSession,
        settings: Settings,
        stripe_gateway: StripeGateway | None = None,
    ) -> None:
        self.session = session
        self.settings = settings
        self.stripe = stripe_gateway
        self.repo = PaymentRepository(session)

    def _require_stripe(self) -> StripeGateway:
        if self.stripe is None:
            raise AppError(
                code="PAYMENTS_UNAVAILABLE",
                message="Payments are temporarily unavailable.",
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        return self.stripe

    async def create_lesson(self, coach: User, data: LessonCreate) -> Lesson:
        if coach.coach_status is not CoachStatus.VERIFIED:
            raise _forbidden("Only verified coaches can publish lessons.")

        min_participants = (
            1 if data.lesson_type is LessonType.PRIVATE else MIN_GROUP_PARTICIPANTS
        )
        group_finalization_at = (
            data.starts_at
            - timedelta(hours=self.settings.group_finalization_hours_before_start)
            if data.lesson_type is LessonType.GROUP
            else None
        )
        if group_finalization_at is not None and group_finalization_at <= utc_now():
            raise AppError(
                code="INVALID_GROUP_FINALIZATION",
                message="Group lessons must be created before the finalization cutoff.",
            )

        lesson = Lesson(
            coach_id=coach.id,
            lesson_type=data.lesson_type,
            title=data.title.strip(),
            description=data.description.strip(),
            location=data.location.strip(),
            price_amount_minor=data.price_amount,
            currency=data.currency.upper(),
            min_participants=min_participants,
            max_participants=data.max_participants,
            starts_at=data.starts_at,
            ends_at=data.ends_at,
            booking_cutoff_at=data.booking_cutoff_at,
            group_finalization_at=group_finalization_at,
            state=(
                LessonState.SCHEDULED
                if data.lesson_type is LessonType.PRIVATE
                else LessonState.PENDING_MINIMUM
            ),
        )
        async with self.session.begin():
            self.repo.add(lesson)
            await self.repo.flush()
        return lesson

    async def get_lesson(self, lesson_id: UUID) -> Lesson:
        lesson = await self.repo.get_lesson(lesson_id)
        if lesson is None:
            raise _not_found("lesson")
        return lesson

    async def create_booking(self, learner: User, lesson_id: UUID) -> Booking:
        now = utc_now()
        try:
            async with self.session.begin():
                lesson = await self.repo.get_lesson(lesson_id, for_update=True)
                if lesson is None:
                    raise _not_found("lesson")
                if lesson.coach_id == learner.id:
                    raise AppError(
                        code="COACH_CANNOT_BOOK_OWN_LESSON",
                        message="A coach cannot book their own lesson.",
                    )
                if lesson.state in (LessonState.CANCELLED, LessonState.COMPLETED):
                    raise AppError(
                        code="LESSON_NOT_BOOKABLE",
                        message="This lesson is not available for booking.",
                        status_code=status.HTTP_409_CONFLICT,
                    )
                if now >= lesson.booking_cutoff_at:
                    raise AppError(
                        code="BOOKING_CLOSED",
                        message="The booking cutoff has passed.",
                        status_code=status.HTTP_409_CONFLICT,
                    )

                coach = await self.session.get(User, lesson.coach_id)
                if (
                    coach is None
                    or coach.coach_status is not CoachStatus.VERIFIED
                    or coach.connect_account_status is not ConnectAccountStatus.READY
                ):
                    raise AppError(
                        code="COACH_NOT_PAYMENT_READY",
                        message="This coach cannot currently receive bookings.",
                        status_code=status.HTTP_409_CONFLICT,
                    )

                occupied = await self.repo.count_reserved_capacity(
                    lesson.id,
                    now=now,
                )
                if occupied >= lesson.max_participants:
                    raise AppError(
                        code="LESSON_FULL",
                        message="No seats remain for this lesson.",
                        status_code=status.HTTP_409_CONFLICT,
                    )

                commission = calculate_commission(
                    lesson.price_amount_minor,
                    lesson.lesson_type,
                    currency=lesson.currency.lower(),
                )
                booking = Booking(
                    lesson_id=lesson.id,
                    learner_id=learner.id,
                    price_amount=commission.gross_amount,
                    currency=commission.currency,
                    commission_basis_points=commission.commission_basis_points,
                    platform_fee_amount=commission.platform_fee,
                    coach_earnings_amount=commission.coach_earnings,
                    commission_policy_version=commission.policy_version,
                    cancellation_policy_version=CANCELLATION_POLICY_VERSION,
                    reservation_expires_at=min(
                        lesson.booking_cutoff_at,
                        now
                        + timedelta(minutes=self.settings.payment_reservation_minutes),
                    ),
                )
                self.repo.add(booking)
                await self.repo.flush()
        except IntegrityError as exc:
            raise AppError(
                code="DUPLICATE_BOOKING",
                message="You already have an active booking for this lesson.",
                status_code=status.HTTP_409_CONFLICT,
            ) from exc
        return booking

    async def get_booking(self, actor: User, booking_id: UUID) -> Booking:
        booking = await self.repo.get_booking(booking_id)
        if booking is None:
            raise _not_found("booking")
        lesson = await self.repo.get_lesson(booking.lesson_id)
        if (
            booking.learner_id != actor.id
            and (lesson is None or lesson.coach_id != actor.id)
            and not actor.is_admin
        ):
            raise _forbidden()
        return booking

    async def list_participants(
        self,
        actor: User,
        lesson_id: UUID,
    ) -> list[ParticipantRead]:
        lesson = await self.repo.get_lesson(lesson_id)
        if lesson is None:
            raise _not_found("lesson")
        if lesson.coach_id != actor.id and not actor.is_admin:
            raise _forbidden()
        bookings = await self.repo.list_participants(lesson_id)
        return [
            ParticipantRead(
                booking_id=booking.id,
                learner_id=booking.learner_id,
                status=booking.status,
                confirmed_at=booking.confirmed_at,
            )
            for booking in bookings
        ]

    async def create_connect_account(self, coach: User) -> ConnectAccountRead:
        if coach.coach_status not in (
            CoachStatus.UNDER_REVIEW,
            CoachStatus.VERIFIED,
        ):
            raise _forbidden("A coach application is required before onboarding.")
        gateway = self._require_stripe()
        if coach.stripe_account_id:
            return await self.get_connect_status(coach)

        account = await gateway.create_recipient_account(
            user_id=str(coach.id),
            email=coach.email,
            display_name=f"{coach.first_name} {coach.last_name}",
            country=self.settings.stripe_connect_country,
            idempotency_key=f"connect-account:{coach.id}",
        )
        async with self.session.begin():
            persisted = await self.session.scalar(
                select(User).where(User.id == coach.id).with_for_update()
            )
            if persisted is None:
                raise _not_found("user")
            if persisted.stripe_account_id is None:
                persisted.stripe_account_id = account.id
                persisted.connect_account_status = ConnectAccountStatus.ONBOARDING
        return self._connect_response(account)

    async def create_onboarding_link(self, coach: User) -> str:
        if not coach.stripe_account_id:
            raise AppError(
                code="CONNECT_ACCOUNT_REQUIRED",
                message="Create a connected account before requesting onboarding.",
                status_code=status.HTTP_409_CONFLICT,
            )
        return await self._require_stripe().create_account_link(
            account_id=coach.stripe_account_id,
            refresh_url=self.settings.stripe_connect_refresh_url,
            return_url=self.settings.stripe_connect_return_url,
        )

    @staticmethod
    def _connect_response(account: object) -> ConnectAccountRead:
        raw = getattr(account, "raw", None) or {}
        capability = (
            raw.get("configuration", {})
            .get("recipient", {})
            .get("capabilities", {})
            .get("stripe_balance", {})
            .get("stripe_transfers", {})
        )
        transfers_active = capability.get("status") == "active"
        requirements = raw.get("requirements") or {}
        due = requirements.get("currently_due") or requirements.get("entries") or []
        due_strings = [
            str(item.get("reference") if isinstance(item, dict) else item)
            for item in due
        ]
        return ConnectAccountRead(
            account_id=str(account.id),
            status=(
                ConnectAccountStatus.READY
                if transfers_active
                else ConnectAccountStatus.RESTRICTED
            ),
            transfers_active=transfers_active,
            requirements_due=due_strings,
        )

    async def get_connect_status(self, coach: User) -> ConnectAccountRead:
        if not coach.stripe_account_id:
            raise AppError(
                code="CONNECT_ACCOUNT_REQUIRED",
                message="No connected account exists.",
                status_code=status.HTTP_404_NOT_FOUND,
            )
        account = await self._require_stripe().retrieve_account(coach.stripe_account_id)
        response = self._connect_response(account)
        async with self.session.begin():
            persisted = await self.session.get(User, coach.id)
            if persisted is not None:
                persisted.connect_account_status = response.status
        return response

    async def _ensure_customer(self, learner: User) -> str:
        if learner.stripe_customer_id:
            return learner.stripe_customer_id
        customer = await self._require_stripe().create_customer(
            user_id=str(learner.id),
            email=learner.email,
            name=f"{learner.first_name} {learner.last_name}",
            idempotency_key=f"customer:{learner.id}",
        )
        async with self.session.begin():
            persisted = await self.session.scalar(
                select(User).where(User.id == learner.id).with_for_update()
            )
            if persisted is None:
                raise _not_found("user")
            if persisted.stripe_customer_id is None:
                persisted.stripe_customer_id = customer.id
            return persisted.stripe_customer_id

    async def create_payment_intent(
        self,
        learner: User,
        booking_id: UUID,
    ) -> PaymentIntentRead:
        async with self.session.begin():
            booking = await self.repo.get_booking(booking_id, for_update=True)
            if booking is None:
                raise _not_found("booking")
            if booking.learner_id != learner.id:
                raise _forbidden()
            if booking.status is not BookingStatus.RESERVED:
                raise AppError(
                    code="BOOKING_NOT_AWAITING_PAYMENT",
                    message="This booking is not awaiting payment.",
                    status_code=status.HTTP_409_CONFLICT,
                )
            if utc_now() >= booking.reservation_expires_at:
                booking.status = BookingStatus.EXPIRED
                raise AppError(
                    code="BOOKING_RESERVATION_EXPIRED",
                    message="The payment reservation has expired.",
                    status_code=status.HTTP_409_CONFLICT,
                )
            existing = await self.repo.get_payment_for_booking(booking.id)
            booking_snapshot = (
                booking.id,
                booking.lesson_id,
                booking.price_amount,
                booking.currency,
            )

        if existing is not None:
            payment_intent = await self._require_stripe().retrieve_payment_intent(
                existing.stripe_payment_intent_id
            )
            if not payment_intent.client_secret:
                raise AppError(
                    code="PAYMENT_INTENT_UNAVAILABLE",
                    message="The payment intent cannot be completed.",
                    status_code=status.HTTP_409_CONFLICT,
                )
            return PaymentIntentRead(
                booking_id=booking_id,
                payment_intent_id=payment_intent.id,
                client_secret=payment_intent.client_secret,
                amount=existing.amount,
                currency=existing.currency,
                status=existing.status,
            )

        customer_id = await self._ensure_customer(learner)
        intent = await self._require_stripe().create_payment_intent(
            booking_id=str(booking_snapshot[0]),
            lesson_id=str(booking_snapshot[1]),
            customer_id=customer_id,
            amount=booking_snapshot[2],
            currency=booking_snapshot[3],
            idempotency_key=f"payment-intent:{booking_id}",
        )
        if not intent.client_secret:
            raise AppError(
                code="PAYMENT_INTENT_UNAVAILABLE",
                message="Stripe did not return a client secret.",
                status_code=status.HTTP_502_BAD_GATEWAY,
            )

        payment = Payment(
            booking_id=booking_id,
            stripe_payment_intent_id=intent.id,
            amount=booking_snapshot[2],
            currency=booking_snapshot[3],
            status=PaymentStatus.REQUIRES_PAYMENT,
        )
        try:
            async with self.session.begin():
                self.repo.add(payment)
                await self.repo.flush()
        except IntegrityError:
            await self.session.rollback()
            existing = await self.repo.get_payment_for_booking(booking_id)
            if existing is None:
                raise
            payment = existing
        return PaymentIntentRead(
            booking_id=booking_id,
            payment_intent_id=intent.id,
            client_secret=intent.client_secret,
            amount=payment.amount,
            currency=payment.currency,
            status=payment.status,
        )

    async def get_payment(self, actor: User, booking_id: UUID) -> PaymentRead:
        await self.get_booking(actor, booking_id)
        payment = await self.repo.get_payment_for_booking(booking_id)
        if payment is None:
            raise _not_found("payment")
        return PaymentRead(
            booking_id=booking_id,
            payment_intent_id=payment.stripe_payment_intent_id,
            charge_id=payment.stripe_charge_id,
            amount=payment.amount,
            currency=payment.currency,
            status=payment.status,
            paid_at=payment.paid_at,
        )

    def _ledger_lines(
        self,
        *,
        booking: Booking,
        entry_type: LedgerEntryType,
        lines: list[tuple[LedgerAccount, LedgerDirection, int]],
        external_reference: str | None,
        description: str,
    ) -> list[PaymentLedger]:
        debits = sum(
            amount
            for _, direction, amount in lines
            if direction is LedgerDirection.DEBIT
        )
        credits = sum(
            amount
            for _, direction, amount in lines
            if direction is LedgerDirection.CREDIT
        )
        if debits != credits:
            raise RuntimeError("Ledger transaction is not balanced")
        transaction_id = uuid4()
        return [
            PaymentLedger(
                transaction_id=transaction_id,
                booking_id=booking.id,
                entry_type=entry_type,
                account=account,
                direction=direction,
                amount=amount,
                currency=booking.currency,
                external_reference=external_reference,
                description=description,
            )
            for account, direction, amount in lines
            if amount > 0
        ]

    def _enqueue_refund(
        self,
        *,
        booking: Booking,
        payment: Payment,
        amount: int,
        reason: str,
    ) -> Refund:
        refund = Refund(
            id=uuid4(),
            booking_id=booking.id,
            payment_id=payment.id,
            amount=amount,
            reason=reason,
            status=RefundStatus.PENDING,
        )
        operation = SettlementOperation(
            booking_id=booking.id,
            operation_type=OperationType.CREATE_REFUND,
            idempotency_key=f"refund:{booking.id}:{reason}",
            amount=amount,
            context={"refund_id": str(refund.id), "reason": reason},
        )
        self.repo.add_all([refund, operation])
        return refund

    def _enqueue_transfer(
        self,
        *,
        booking: Booking,
        coach_id: UUID,
        amount: int,
        reason: str,
    ) -> CoachTransfer:
        transfer = CoachTransfer(
            id=uuid4(),
            booking_id=booking.id,
            coach_id=coach_id,
            amount=amount,
            currency=booking.currency,
            status=TransferStatus.PENDING,
        )
        operation = SettlementOperation(
            booking_id=booking.id,
            operation_type=OperationType.CREATE_TRANSFER,
            idempotency_key=f"transfer:{booking.id}:{reason}",
            amount=amount,
            context={"transfer_id": str(transfer.id), "reason": reason},
        )
        self.repo.add_all([transfer, operation])
        return transfer

    def _record_cancellation_allocation(
        self,
        *,
        booking: Booking,
        refund_amount: int,
        coach_amount: int,
        platform_amount: int,
        reason: str,
    ) -> None:
        self.repo.add_all(
            self._ledger_lines(
                booking=booking,
                entry_type=LedgerEntryType.ADJUSTMENT,
                external_reference=None,
                description=reason,
                lines=[
                    (
                        LedgerAccount.COACH_LIABILITY,
                        LedgerDirection.DEBIT,
                        booking.coach_earnings_amount,
                    ),
                    (
                        LedgerAccount.PLATFORM_COMMISSION,
                        LedgerDirection.DEBIT,
                        booking.platform_fee_amount,
                    ),
                    (
                        LedgerAccount.REFUND_LIABILITY,
                        LedgerDirection.CREDIT,
                        refund_amount,
                    ),
                    (
                        LedgerAccount.COACH_LIABILITY,
                        LedgerDirection.CREDIT,
                        coach_amount,
                    ),
                    (
                        LedgerAccount.PLATFORM_COMMISSION,
                        LedgerDirection.CREDIT,
                        platform_amount,
                    ),
                ],
            )
        )

    async def cancel_booking(
        self,
        learner: User,
        booking_id: UUID,
    ) -> CancellationRead:
        now = utc_now()
        async with self.session.begin():
            booking = await self.repo.get_booking(booking_id, for_update=True)
            if booking is None:
                raise _not_found("booking")
            if booking.learner_id != learner.id:
                raise _forbidden()
            if (
                booking.status is not BookingStatus.CONFIRMED
                or booking.payment_status is not PaymentStatus.PAID
                or booking.confirmed_at is None
            ):
                raise AppError(
                    code="BOOKING_NOT_CANCELLABLE",
                    message="Only paid, confirmed bookings can be cancelled.",
                    status_code=status.HTTP_409_CONFLICT,
                )
            lesson = await self.repo.get_lesson(booking.lesson_id, for_update=True)
            if lesson is None:
                raise _not_found("lesson")
            if not cancellation_is_available(
                confirmed_at=booking.confirmed_at,
                lesson_starts_at=lesson.starts_at,
                now=now,
                lock_hours_after_confirmation=(
                    self.settings.cancellation_lock_hours_after_confirmation
                ),
            ):
                raise AppError(
                    code="CANCELLATION_NOT_AVAILABLE",
                    message=(
                        "Cancellation is unavailable during the configured "
                        "post-confirmation lock or after the lesson starts."
                    ),
                    status_code=status.HTTP_409_CONFLICT,
                )
            payment = await self.repo.get_payment_for_booking(booking.id)
            if payment is None:
                raise AppError(
                    code="PAYMENT_RECORD_MISSING",
                    message="The booking payment could not be reconciled.",
                    status_code=status.HTTP_409_CONFLICT,
                )
            allocation = calculate_cancellation(
                booking.price_amount,
                booking.cancellation_policy_version,
                currency=booking.currency,
            )
            booking.status = BookingStatus.CANCELLED
            booking.cancelled_at = now
            self._record_cancellation_allocation(
                booking=booking,
                refund_amount=allocation.learner_refund,
                coach_amount=allocation.coach_compensation,
                platform_amount=allocation.platform_commission,
                reason="learner_cancellation",
            )
            self._enqueue_refund(
                booking=booking,
                payment=payment,
                amount=allocation.learner_refund,
                reason="learner_cancellation",
            )
            if allocation.coach_compensation:
                self._enqueue_transfer(
                    booking=booking,
                    coach_id=lesson.coach_id,
                    amount=allocation.coach_compensation,
                    reason="cancellation_compensation",
                )

            if (
                lesson.lesson_type is LessonType.GROUP
                and lesson.group_finalized_at is not None
            ):
                remaining = await self.repo.list_confirmed_paid(
                    lesson.id,
                    for_update=True,
                )
                if len(remaining) < MIN_GROUP_PARTICIPANTS:
                    await self._cancel_remaining_group(
                        lesson=lesson,
                        bookings=remaining,
                        reason="post_finalization_below_minimum",
                        now=now,
                    )
        return CancellationRead(
            booking_id=booking.id,
            status=booking.status,
            refund_amount=allocation.learner_refund,
            coach_compensation=allocation.coach_compensation,
            platform_commission=allocation.platform_commission,
            operation_status=OperationStatus.PENDING.value,
        )

    async def _cancel_remaining_group(
        self,
        *,
        lesson: Lesson,
        bookings: list[Booking],
        reason: str,
        now: datetime,
    ) -> None:
        lesson.state = LessonState.CANCELLED
        for remaining in bookings:
            payment = await self.repo.get_payment_for_booking(remaining.id)
            if payment is None:
                raise RuntimeError("Confirmed booking has no payment record")
            remaining.status = BookingStatus.CANCELLED
            remaining.cancelled_at = now
            self._record_cancellation_allocation(
                booking=remaining,
                refund_amount=remaining.price_amount,
                coach_amount=0,
                platform_amount=0,
                reason=reason,
            )
            self._enqueue_refund(
                booking=remaining,
                payment=payment,
                amount=remaining.price_amount,
                reason=reason,
            )
            self.repo.add(
                NotificationOutbox(
                    user_id=remaining.learner_id,
                    event_type="group_lesson_cancelled",
                    payload={
                        "lesson_id": str(lesson.id),
                        "booking_id": str(remaining.id),
                    },
                )
            )
        self.repo.add(
            NotificationOutbox(
                user_id=lesson.coach_id,
                event_type="group_lesson_cancelled",
                payload={"lesson_id": str(lesson.id)},
            )
        )

    async def cancel_lesson(self, coach: User, lesson_id: UUID) -> None:
        now = utc_now()
        async with self.session.begin():
            lesson = await self.repo.get_lesson(lesson_id, for_update=True)
            if lesson is None:
                raise _not_found("lesson")
            if lesson.coach_id != coach.id and not coach.is_admin:
                raise _forbidden()
            if now >= lesson.starts_at:
                raise AppError(
                    code="LESSON_ALREADY_STARTED",
                    message="A started lesson requires administrator resolution.",
                    status_code=status.HTTP_409_CONFLICT,
                )
            bookings = await self.repo.list_confirmed_paid(
                lesson.id,
                for_update=True,
            )
            reserved = await self.session.scalars(
                select(Booking)
                .where(
                    Booking.lesson_id == lesson.id,
                    Booking.status == BookingStatus.RESERVED,
                )
                .with_for_update()
            )
            for booking in reserved:
                booking.status = BookingStatus.EXPIRED
            await self._cancel_remaining_group(
                lesson=lesson,
                bookings=bookings,
                reason="coach_cancellation",
                now=now,
            )

    async def confirm_attendance(
        self,
        actor: User,
        booking_id: UUID,
    ) -> AttendanceRead:
        now = utc_now()
        async with self.session.begin():
            booking = await self.repo.get_booking(booking_id, for_update=True)
            if booking is None:
                raise _not_found("booking")
            lesson = await self.repo.get_lesson(booking.lesson_id)
            if lesson is None:
                raise _not_found("lesson")
            is_learner = booking.learner_id == actor.id
            is_coach = lesson.coach_id == actor.id
            if not is_learner and not is_coach:
                raise _forbidden()
            if now < lesson.ends_at:
                raise AppError(
                    code="ATTENDANCE_TOO_EARLY",
                    message="Attendance can be confirmed after the lesson ends.",
                    status_code=status.HTTP_409_CONFLICT,
                )
            if booking.status not in (
                BookingStatus.CONFIRMED,
                BookingStatus.DISPUTED,
            ):
                raise AppError(
                    code="ATTENDANCE_NOT_AVAILABLE",
                    message="Attendance cannot be confirmed for this booking.",
                    status_code=status.HTTP_409_CONFLICT,
                )
            attendance = await self.repo.get_attendance(
                booking.id,
                for_update=True,
            )
            if attendance is None:
                attendance = Attendance(booking_id=booking.id)
                self.repo.add(attendance)
            if is_learner:
                attendance.learner_confirmation = AttendanceConfirmation.ATTENDED
                attendance.learner_confirmed_at = now
            else:
                attendance.coach_confirmation = AttendanceConfirmation.ATTENDED
                attendance.coach_confirmed_at = now
            if (
                booking.status is BookingStatus.CONFIRMED
                and attendance.learner_confirmation is AttendanceConfirmation.ATTENDED
                and attendance.coach_confirmation is AttendanceConfirmation.ATTENDED
            ):
                attendance.status = AttendanceStatus.VERIFIED
                attendance.verified_at = now
                booking.status = BookingStatus.COMPLETED
                booking.completed_at = now
                booking.settlement_eligible_at = now + timedelta(
                    hours=self.settings.attendance_dispute_window_hours
                )
            await self.repo.flush()
        return AttendanceRead.model_validate(attendance)

    async def report_no_show(
        self,
        actor: User,
        booking_id: UUID,
        report: NoShowReportRequest,
    ) -> AttendanceRead:
        now = utc_now()
        async with self.session.begin():
            booking = await self.repo.get_booking(booking_id, for_update=True)
            if booking is None:
                raise _not_found("booking")
            lesson = await self.repo.get_lesson(booking.lesson_id)
            if lesson is None:
                raise _not_found("lesson")
            is_learner = booking.learner_id == actor.id
            is_coach = lesson.coach_id == actor.id
            if not is_learner and not is_coach:
                raise _forbidden()
            if now < lesson.starts_at:
                raise AppError(
                    code="NO_SHOW_REPORT_TOO_EARLY",
                    message="A no-show cannot be reported before the lesson starts.",
                    status_code=status.HTTP_409_CONFLICT,
                )
            if booking.status not in (
                BookingStatus.CONFIRMED,
                BookingStatus.DISPUTED,
            ):
                raise AppError(
                    code="NO_SHOW_REPORT_NOT_AVAILABLE",
                    message="A no-show can only be reported for a confirmed booking.",
                    status_code=status.HTTP_409_CONFLICT,
                )
            attendance = await self.repo.get_attendance(
                booking.id,
                for_update=True,
            )
            if attendance is None:
                attendance = Attendance(booking_id=booking.id)
                self.repo.add(attendance)
            if is_learner:
                attendance.coach_confirmation = AttendanceConfirmation.NO_SHOW
                attendance.coach_confirmed_at = now
            else:
                attendance.learner_confirmation = AttendanceConfirmation.NO_SHOW
                attendance.learner_confirmed_at = now
            attendance.status = AttendanceStatus.DISPUTED
            attendance.evidence = report.evidence
            booking.status = BookingStatus.DISPUTED
            self.repo.add(
                AuditLog(
                    actor_user_id=actor.id,
                    action="attendance.no_show_reported",
                    resource_type="booking",
                    resource_id=str(booking.id),
                    details={"reported_party": "coach" if is_learner else "learner"},
                )
            )
            await self.repo.flush()
        return AttendanceRead.model_validate(attendance)

    async def resolve_dispute(
        self,
        admin: User,
        booking_id: UUID,
        resolution: DisputeResolutionRequest,
    ) -> BookingRead:
        now = utc_now()
        async with self.session.begin():
            booking = await self.repo.get_booking(booking_id, for_update=True)
            if booking is None:
                raise _not_found("booking")
            if booking.status is not BookingStatus.DISPUTED:
                raise AppError(
                    code="BOOKING_NOT_DISPUTED",
                    message="This booking is not disputed.",
                    status_code=status.HTTP_409_CONFLICT,
                )
            lesson = await self.repo.get_lesson(booking.lesson_id)
            payment = await self.repo.get_payment_for_booking(booking.id)
            attendance = await self.repo.get_attendance(
                booking.id,
                for_update=True,
            )
            if lesson is None or payment is None or attendance is None:
                raise AppError(
                    code="DISPUTE_RECORDS_INCOMPLETE",
                    message="The dispute cannot be resolved automatically.",
                    status_code=status.HTTP_409_CONFLICT,
                )

            if resolution.decision == "completed":
                attendance.status = AttendanceStatus.VERIFIED
                attendance.verified_at = now
                booking.status = BookingStatus.COMPLETED
                booking.completed_at = now
                booking.settlement_eligible_at = now
            elif resolution.decision in ("full_refund", "coach_no_show"):
                booking.status = (
                    BookingStatus.COACH_NO_SHOW
                    if resolution.decision == "coach_no_show"
                    else BookingStatus.REFUNDED
                )
                attendance.status = (
                    AttendanceStatus.COACH_NO_SHOW
                    if resolution.decision == "coach_no_show"
                    else AttendanceStatus.DISPUTED
                )
                self._record_cancellation_allocation(
                    booking=booking,
                    refund_amount=booking.price_amount,
                    coach_amount=0,
                    platform_amount=0,
                    reason=resolution.decision,
                )
                self._enqueue_refund(
                    booking=booking,
                    payment=payment,
                    amount=booking.price_amount,
                    reason=resolution.decision,
                )
                if resolution.decision == "coach_no_show":
                    coach = await self.session.get(User, lesson.coach_id)
                    if coach is not None:
                        coach.coach_no_show_incidents += 1
            else:
                booking.status = BookingStatus.LEARNER_NO_SHOW
                attendance.status = AttendanceStatus.LEARNER_NO_SHOW
                # Financial settlement is intentionally blocked until a policy exists.

            self.repo.add_all(
                [
                    DisputeResolution(
                        booking_id=booking.id,
                        decided_by=admin.id,
                        decision=resolution.decision,
                        evidence=resolution.evidence,
                        rationale=resolution.rationale,
                        decided_at=now,
                    ),
                    AuditLog(
                        actor_user_id=admin.id,
                        action="booking.dispute_resolved",
                        resource_type="booking",
                        resource_id=str(booking.id),
                        details={"decision": resolution.decision},
                    ),
                ]
            )
            await self.repo.flush()
        return BookingRead.model_validate(booking)

    async def persist_webhook(
        self,
        *,
        payload: bytes,
        signature: str,
    ) -> bool:
        event = self._require_stripe().verify_webhook(payload, signature)
        event_id = str(event["id"])
        event_type = str(event["type"])
        data_object = (event.get("data") or {}).get("object") or {}
        object_id = data_object.get("id")
        connected_account_id = event.get("account") or event.get("context")
        webhook_event = StripeWebhookEvent(
            stripe_event_id=event_id,
            event_type=event_type,
            stripe_object_id=str(object_id) if object_id else None,
            stripe_account_id=(
                str(connected_account_id) if connected_account_id else None
            ),
            status=WebhookEventStatus.PENDING,
        )
        try:
            async with self.session.begin():
                self.repo.add(webhook_event)
                await self.repo.flush()
        except IntegrityError:
            await self.session.rollback()
            return False
        return True

    async def update_lesson(
        self,
        coach: User,
        lesson_id: UUID,
        data: LessonUpdate,
    ) -> Lesson:
        async with self.session.begin():
            lesson = await self.repo.get_lesson(lesson_id, for_update=True)
            if lesson is None:
                raise _not_found("lesson")
            if lesson.coach_id != coach.id and not coach.is_admin:
                raise _forbidden()
            confirmed = await self.repo.count_confirmed_paid(lesson.id)
            financial_change = any(
                value is not None
                for value in (
                    data.price_amount,
                    data.currency,
                    data.lesson_type,
                    data.max_participants,
                    data.starts_at,
                    data.ends_at,
                    data.booking_cutoff_at,
                )
            )
            if confirmed and financial_change:
                raise AppError(
                    code="LESSON_TERMS_LOCKED",
                    message=(
                        "Lesson type and financial terms cannot change after "
                        "confirmed paid bookings exist."
                    ),
                    status_code=status.HTTP_409_CONFLICT,
                )
            if data.title is not None:
                lesson.title = data.title.strip()
            if data.description is not None:
                lesson.description = data.description.strip()
            if data.location is not None:
                lesson.location = data.location.strip()
            if data.price_amount is not None:
                lesson.price_amount_minor = data.price_amount
            if data.currency is not None:
                lesson.currency = data.currency.upper()
            if data.lesson_type is not None:
                lesson.lesson_type = data.lesson_type
                lesson.min_participants = (
                    1
                    if data.lesson_type is LessonType.PRIVATE
                    else MIN_GROUP_PARTICIPANTS
                )
            if data.max_participants is not None:
                lesson.max_participants = data.max_participants
            if data.starts_at is not None:
                lesson.starts_at = data.starts_at
            if data.ends_at is not None:
                lesson.ends_at = data.ends_at
            if data.booking_cutoff_at is not None:
                lesson.booking_cutoff_at = data.booking_cutoff_at
        return lesson

    def _processing_fee_amount(self, charge: object) -> int:
        raw = getattr(charge, "raw", None) or {}
        balance = raw.get("balance_transaction")
        if isinstance(balance, dict):
            fee = balance.get("fee")
            if isinstance(fee, int) and fee > 0:
                return fee
        return 0

    async def _record_successful_payment(
        self,
        *,
        booking: Booking,
        payment: Payment,
        charge_id: str | None,
        paid_at: datetime,
        processing_fee: int,
    ) -> None:
        if (
            booking.status is BookingStatus.CONFIRMED
            and payment.status is PaymentStatus.PAID
        ):
            return
        if payment.amount != booking.price_amount:
            raise AppError(
                code="PAYMENT_AMOUNT_MISMATCH",
                message="Stripe payment amount does not match the booking snapshot.",
                status_code=status.HTTP_409_CONFLICT,
            )
        payment.status = PaymentStatus.PAID
        payment.stripe_charge_id = charge_id
        payment.paid_at = paid_at
        booking.status = BookingStatus.CONFIRMED
        booking.payment_status = PaymentStatus.PAID
        booking.confirmed_at = paid_at
        if not await self.repo.ledger_exists(
            external_reference=payment.stripe_payment_intent_id,
            entry_type=LedgerEntryType.LEARNER_PAYMENT,
        ):
            self.repo.add_all(
                self._ledger_lines(
                    booking=booking,
                    entry_type=LedgerEntryType.LEARNER_PAYMENT,
                    external_reference=payment.stripe_payment_intent_id,
                    description="learner_payment",
                    lines=[
                        (
                            LedgerAccount.CASH,
                            LedgerDirection.DEBIT,
                            booking.price_amount,
                        ),
                        (
                            LedgerAccount.COACH_LIABILITY,
                            LedgerDirection.CREDIT,
                            booking.coach_earnings_amount,
                        ),
                        (
                            LedgerAccount.PLATFORM_COMMISSION,
                            LedgerDirection.CREDIT,
                            booking.platform_fee_amount,
                        ),
                    ],
                )
            )
        if processing_fee and not await self.repo.ledger_exists(
            external_reference=f"fee:{payment.stripe_payment_intent_id}",
            entry_type=LedgerEntryType.PROCESSING_FEE,
        ):
            self.repo.add_all(
                self._ledger_lines(
                    booking=booking,
                    entry_type=LedgerEntryType.PROCESSING_FEE,
                    external_reference=f"fee:{payment.stripe_payment_intent_id}",
                    description="stripe_processing_fee",
                    lines=[
                        (
                            LedgerAccount.PROCESSING_FEES,
                            LedgerDirection.DEBIT,
                            processing_fee,
                        ),
                        (
                            LedgerAccount.CASH,
                            LedgerDirection.CREDIT,
                            processing_fee,
                        ),
                    ],
                )
            )
        existing_participant = await self.session.get(
            LessonParticipant,
            {"lesson_id": booking.lesson_id, "user_id": booking.learner_id},
        )
        if existing_participant is None:
            self.repo.add(
                LessonParticipant(
                    lesson_id=booking.lesson_id,
                    user_id=booking.learner_id,
                )
            )
        self.repo.add(
            NotificationOutbox(
                user_id=booking.learner_id,
                event_type="booking_confirmed",
                payload={
                    "booking_id": str(booking.id),
                    "lesson_id": str(booking.lesson_id),
                },
            )
        )

    async def expire_reservations(self) -> int:
        now = utc_now()
        expired = 0
        async with self.session.begin():
            bookings = await self.repo.list_expired_reservations(
                now=now,
                limit=self.settings.worker_batch_size,
            )
            for booking in bookings:
                payment = await self.repo.get_payment_for_booking(booking.id)
                if payment is not None and payment.status is PaymentStatus.PROCESSING:
                    continue
                booking.status = BookingStatus.EXPIRED
                expired += 1
        return expired

    async def finalize_due_groups(self) -> int:
        now = utc_now()
        finalized = 0
        async with self.session.begin():
            lessons = await self.repo.list_due_group_finalizations(
                now=now,
                limit=self.settings.worker_batch_size,
            )
            for lesson in lessons:
                confirmed = await self.repo.list_confirmed_paid(
                    lesson.id,
                    for_update=True,
                )
                if len(confirmed) >= MIN_GROUP_PARTICIPANTS:
                    lesson.state = LessonState.SCHEDULED
                    lesson.group_finalized_at = now
                    self.repo.add(
                        NotificationOutbox(
                            user_id=lesson.coach_id,
                            event_type="group_lesson_finalized",
                            payload={
                                "lesson_id": str(lesson.id),
                                "participant_count": len(confirmed),
                            },
                        )
                    )
                else:
                    await self._cancel_remaining_group(
                        lesson=lesson,
                        bookings=confirmed,
                        reason="group_finalization_below_minimum",
                        now=now,
                    )
                    lesson.group_finalized_at = now
                finalized += 1
        return finalized

    async def enqueue_eligible_settlements(self) -> int:
        now = utc_now()
        enqueued = 0
        async with self.session.begin():
            bookings = await self.repo.list_settlement_ready(
                now=now,
                limit=self.settings.worker_batch_size,
            )
            for booking in bookings:
                lesson = await self.repo.get_lesson(booking.lesson_id)
                if lesson is None:
                    continue
                if booking.coach_earnings_amount <= 0:
                    continue
                self._enqueue_transfer(
                    booking=booking,
                    coach_id=lesson.coach_id,
                    amount=booking.coach_earnings_amount,
                    reason="completion",
                )
                enqueued += 1
        return enqueued

    async def _handle_payment_intent_event(
        self,
        event: StripeWebhookEvent,
        *,
        expected_status: str,
    ) -> None:
        gateway = self._require_stripe()
        intent = await gateway.retrieve_payment_intent(event.stripe_object_id or "")
        processing_fee = 0
        if expected_status == "succeeded" and intent.latest_charge:
            charge = await gateway.retrieve_charge(intent.latest_charge)
            processing_fee = self._processing_fee_amount(charge)
        async with self.session.begin():
            payment = await self.repo.get_payment_by_intent(
                intent.id,
                for_update=True,
            )
            if payment is None:
                raise AppError(
                    code="PAYMENT_RECORD_MISSING",
                    message="Webhook payment intent is not yet persisted.",
                    status_code=status.HTTP_409_CONFLICT,
                )
            booking = await self.repo.get_booking(payment.booking_id, for_update=True)
            if booking is None:
                raise _not_found("booking")
            if intent.status != expected_status:
                return
            if expected_status == "processing":
                payment.status = PaymentStatus.PROCESSING
                return
            if expected_status != "succeeded":
                return
            if intent.amount != booking.price_amount:
                self.repo.add(
                    AuditLog(
                        actor_user_id=None,
                        action="payment.amount_mismatch",
                        resource_type="booking",
                        resource_id=str(booking.id),
                        details={
                            "expected": booking.price_amount,
                            "actual": intent.amount,
                        },
                    )
                )
                raise AppError(
                    code="PAYMENT_AMOUNT_MISMATCH",
                    message=(
                        "Stripe payment amount does not match the booking snapshot."
                    ),
                    status_code=status.HTTP_409_CONFLICT,
                )
            await self._record_successful_payment(
                booking=booking,
                payment=payment,
                charge_id=intent.latest_charge,
                paid_at=utc_now(),
                processing_fee=processing_fee,
            )

    async def _handle_payment_failed(self, event: StripeWebhookEvent) -> None:
        gateway = self._require_stripe()
        intent = await gateway.retrieve_payment_intent(event.stripe_object_id or "")
        async with self.session.begin():
            payment = await self.repo.get_payment_by_intent(
                intent.id,
                for_update=True,
            )
            if payment is None:
                raise AppError(
                    code="PAYMENT_RECORD_MISSING",
                    message="Webhook payment intent is not yet persisted.",
                    status_code=status.HTTP_409_CONFLICT,
                )
            booking = await self.repo.get_booking(payment.booking_id, for_update=True)
            if booking is None:
                raise _not_found("booking")
            payment.status = PaymentStatus.FAILED
            if booking.status is BookingStatus.RESERVED:
                booking.status = BookingStatus.EXPIRED

    async def _sync_refund_object(self, refund_id: str) -> None:
        refund_object = await self._require_stripe().retrieve_refund(refund_id)
        async with self.session.begin():
            refund = await self.repo.get_refund_by_stripe_id(refund_object.id)
            if refund is None:
                raise AppError(
                    code="REFUND_RECORD_MISSING",
                    message="Webhook refund is not yet persisted.",
                    status_code=status.HTTP_409_CONFLICT,
                )
            booking = await self.repo.get_booking(refund.booking_id, for_update=True)
            payment = await self.repo.get_payment_for_booking(refund.booking_id)
            if booking is None or payment is None:
                raise _not_found("booking")
            stripe_status = refund_object.status
            if stripe_status == "succeeded":
                refund.status = RefundStatus.SUCCEEDED
                refund.completed_at = utc_now()
                payment.status = (
                    PaymentStatus.REFUNDED
                    if refund.amount >= payment.amount
                    else PaymentStatus.PARTIALLY_REFUNDED
                )
                if refund.amount >= payment.amount:
                    booking.payment_status = PaymentStatus.REFUNDED
                if not await self.repo.ledger_exists(
                    external_reference=refund_object.id,
                    entry_type=LedgerEntryType.REFUND,
                ):
                    self.repo.add_all(
                        self._ledger_lines(
                            booking=booking,
                            entry_type=LedgerEntryType.REFUND,
                            external_reference=refund_object.id,
                            description=refund.reason,
                            lines=[
                                (
                                    LedgerAccount.REFUND_LIABILITY,
                                    LedgerDirection.DEBIT,
                                    refund.amount,
                                ),
                                (
                                    LedgerAccount.CASH,
                                    LedgerDirection.CREDIT,
                                    refund.amount,
                                ),
                            ],
                        )
                    )
            elif stripe_status == "failed":
                refund.status = RefundStatus.FAILED
            elif stripe_status == "canceled":
                refund.status = RefundStatus.CANCELLED
            else:
                refund.status = RefundStatus.PENDING

    async def _sync_transfer_object(self, transfer_id: str, *, reversed_: bool) -> None:
        transfer_object = await self._require_stripe().retrieve_transfer(transfer_id)
        async with self.session.begin():
            transfer = await self.repo.get_transfer_by_stripe_id(transfer_object.id)
            if transfer is None:
                raise AppError(
                    code="TRANSFER_RECORD_MISSING",
                    message="Webhook transfer is not yet persisted.",
                    status_code=status.HTTP_409_CONFLICT,
                )
            booking = await self.repo.get_booking(transfer.booking_id, for_update=True)
            if booking is None:
                raise _not_found("booking")
            if reversed_:
                transfer.status = TransferStatus.REVERSED
                if not await self.repo.ledger_exists(
                    external_reference=f"reversal:{transfer_object.id}",
                    entry_type=LedgerEntryType.REVERSAL,
                ):
                    self.repo.add_all(
                        self._ledger_lines(
                            booking=booking,
                            entry_type=LedgerEntryType.REVERSAL,
                            external_reference=f"reversal:{transfer_object.id}",
                            description="transfer_reversed",
                            lines=[
                                (
                                    LedgerAccount.CASH,
                                    LedgerDirection.DEBIT,
                                    transfer.amount,
                                ),
                                (
                                    LedgerAccount.COACH_LIABILITY,
                                    LedgerDirection.CREDIT,
                                    transfer.amount,
                                ),
                            ],
                        )
                    )
                return
            transfer.status = TransferStatus.SUCCEEDED
            transfer.completed_at = utc_now()
            if not await self.repo.ledger_exists(
                external_reference=transfer_object.id,
                entry_type=LedgerEntryType.COACH_TRANSFER,
            ):
                self.repo.add_all(
                    self._ledger_lines(
                        booking=booking,
                        entry_type=LedgerEntryType.COACH_TRANSFER,
                        external_reference=transfer_object.id,
                        description="coach_transfer",
                        lines=[
                            (
                                LedgerAccount.COACH_LIABILITY,
                                LedgerDirection.DEBIT,
                                transfer.amount,
                            ),
                            (
                                LedgerAccount.CASH,
                                LedgerDirection.CREDIT,
                                transfer.amount,
                            ),
                        ],
                    )
                )

    async def _handle_account_updated(self, event: StripeWebhookEvent) -> None:
        account_id = event.stripe_account_id or event.stripe_object_id
        if not account_id:
            return
        account = await self._require_stripe().retrieve_account(account_id)
        response = self._connect_response(account)
        async with self.session.begin():
            user = await self.repo.get_user_by_stripe_account(account_id)
            if user is None:
                return
            user.connect_account_status = response.status

    async def _handle_payout_event(self, event: StripeWebhookEvent) -> None:
        payout_id = event.stripe_object_id
        account_id = event.stripe_account_id
        if not payout_id or not account_id:
            return
        payout = await self._require_stripe().retrieve_payout(
            payout_id,
            connected_account_id=account_id,
        )
        status_map = {
            "pending": PayoutStatus.PENDING,
            "in_transit": PayoutStatus.IN_TRANSIT,
            "paid": PayoutStatus.PAID,
            "failed": PayoutStatus.FAILED,
            "canceled": PayoutStatus.CANCELLED,
        }
        mapped = status_map.get(payout.status, PayoutStatus.PENDING)
        raw = payout.raw or {}
        arrival = raw.get("arrival_date")
        arrival_at = (
            datetime.fromtimestamp(arrival, tz=UTC)
            if isinstance(arrival, int)
            else None
        )
        async with self.session.begin():
            coach = await self.repo.get_user_by_stripe_account(account_id)
            if coach is None:
                return
            existing = await self.repo.get_payout_by_stripe_id(payout.id)
            if existing is None:
                self.repo.add(
                    CoachPayout(
                        coach_id=coach.id,
                        stripe_payout_id=payout.id,
                        amount=payout.amount or 0,
                        currency=(payout.currency or "cad").lower(),
                        status=mapped,
                        arrival_at=arrival_at,
                        failure_code=raw.get("failure_code"),
                    )
                )
                return
            existing.status = mapped
            existing.arrival_at = arrival_at
            existing.failure_code = raw.get("failure_code")

    async def _handle_charge_dispute(self, event: StripeWebhookEvent) -> None:
        dispute = await self._require_stripe().retrieve_dispute(
            event.stripe_object_id or ""
        )
        raw = dispute.raw or {}
        charge_id = raw.get("charge")
        if isinstance(charge_id, dict):
            charge_id = charge_id.get("id")
        if not charge_id:
            return
        async with self.session.begin():
            payment = await self.repo.get_payment_by_charge(
                str(charge_id), for_update=True
            )
            if payment is None:
                raise AppError(
                    code="PAYMENT_RECORD_MISSING",
                    message="Webhook charge is not yet persisted.",
                    status_code=status.HTTP_409_CONFLICT,
                )
            booking = await self.repo.get_booking(payment.booking_id, for_update=True)
            if booking is None:
                raise _not_found("booking")
            if event.event_type == "charge.dispute.created":
                booking.status = BookingStatus.DISPUTED
                payment.status = PaymentStatus.DISPUTED
                transfer = await self.repo.get_transfer_for_booking(booking.id)
                if (
                    transfer is not None
                    and transfer.status is TransferStatus.SUCCEEDED
                    and transfer.stripe_transfer_id
                ):
                    self.repo.add(
                        SettlementOperation(
                            booking_id=booking.id,
                            operation_type=OperationType.REVERSE_TRANSFER,
                            idempotency_key=f"reverse:{booking.id}:{transfer.stripe_transfer_id}",
                            amount=transfer.amount,
                            stripe_object_id=transfer.stripe_transfer_id,
                            context={"reason": "chargeback"},
                        )
                    )
                return
            dispute_status = raw.get("status")
            if dispute_status in {"lost", "warning_closed"}:
                if booking.payment_status is not PaymentStatus.REFUNDED:
                    self._record_cancellation_allocation(
                        booking=booking,
                        refund_amount=booking.price_amount,
                        coach_amount=0,
                        platform_amount=0,
                        reason="chargeback",
                    )
                    self._enqueue_refund(
                        booking=booking,
                        payment=payment,
                        amount=booking.price_amount,
                        reason="chargeback",
                    )
                booking.status = BookingStatus.REFUNDED

    async def process_webhook_event(self, event: StripeWebhookEvent) -> None:
        handlers = {
            "payment_intent.succeeded": lambda: self._handle_payment_intent_event(
                event,
                expected_status="succeeded",
            ),
            "payment_intent.processing": lambda: self._handle_payment_intent_event(
                event,
                expected_status="processing",
            ),
            "payment_intent.payment_failed": lambda: self._handle_payment_failed(event),
            "refund.created": lambda: self._sync_refund_object(
                event.stripe_object_id or ""
            ),
            "refund.updated": lambda: self._sync_refund_object(
                event.stripe_object_id or ""
            ),
            "refund.failed": lambda: self._sync_refund_object(
                event.stripe_object_id or ""
            ),
            "charge.refunded": lambda: self._handle_charge_refunded(event),
            "transfer.created": lambda: self._sync_transfer_object(
                event.stripe_object_id or "",
                reversed_=False,
            ),
            "transfer.reversed": lambda: self._sync_transfer_object(
                event.stripe_object_id or "",
                reversed_=True,
            ),
            "account.updated": lambda: self._handle_account_updated(event),
            "payout.paid": lambda: self._handle_payout_event(event),
            "payout.failed": lambda: self._handle_payout_event(event),
            "charge.dispute.created": lambda: self._handle_charge_dispute(event),
            "charge.dispute.closed": lambda: self._handle_charge_dispute(event),
        }
        handler = handlers.get(event.event_type)
        if handler is None:
            return
        await handler()

    async def _handle_charge_refunded(self, event: StripeWebhookEvent) -> None:
        charge = await self._require_stripe().retrieve_charge(
            event.stripe_object_id or ""
        )
        raw = charge.raw or {}
        refunds = ((raw.get("refunds") or {}).get("data")) or []
        for refund in refunds:
            refund_id = refund.get("id") if isinstance(refund, dict) else None
            if refund_id:
                await self._sync_refund_object(str(refund_id))

    async def process_pending_webhooks(self) -> int:
        processed = 0
        async with self.session.begin():
            events = await self.repo.claim_webhook_events(
                limit=self.settings.worker_batch_size,
            )
            event_ids = [event.stripe_event_id for event in events]
            for event in events:
                event.status = WebhookEventStatus.PROCESSING
                event.attempt_count += 1
        for event_id in event_ids:
            async with self.session.begin():
                event = await self.session.get(StripeWebhookEvent, event_id)
                if event is None:
                    continue
            try:
                await self.process_webhook_event(event)
            except AppError as exc:
                async with self.session.begin():
                    persisted = await self.session.get(StripeWebhookEvent, event_id)
                    if persisted is None:
                        continue
                    persisted.status = WebhookEventStatus.RETRY
                    persisted.error_message = exc.message
                continue
            except Exception as exc:  # noqa: BLE001
                async with self.session.begin():
                    persisted = await self.session.get(StripeWebhookEvent, event_id)
                    if persisted is None:
                        continue
                    persisted.status = WebhookEventStatus.RETRY
                    persisted.error_message = str(exc)
                continue
            async with self.session.begin():
                persisted = await self.session.get(StripeWebhookEvent, event_id)
                if persisted is None:
                    continue
                persisted.status = WebhookEventStatus.PROCESSED
                persisted.processed_at = utc_now()
                persisted.error_message = None
            processed += 1
        return processed

    def _retry_delay(self, attempt_count: int) -> timedelta:
        seconds = min(300, 2 ** max(attempt_count, 1))
        return timedelta(seconds=seconds)

    async def _execute_settlement_operation(
        self,
        operation_id: UUID,
    ) -> None:
        gateway = self._require_stripe()
        async with self.session.begin():
            operation = await self.repo.get_operation(operation_id, for_update=True)
            if operation is None:
                return
            booking = await self.repo.get_booking(operation.booking_id, for_update=True)
            payment = await self.repo.get_payment_for_booking(operation.booking_id)
            lesson = await self.repo.get_lesson(booking.lesson_id) if booking else None
            coach = await self.session.get(User, lesson.coach_id) if lesson else None
            context = operation.context or {}
            snapshot = {
                "type": operation.operation_type,
                "amount": operation.amount,
                "idempotency_key": operation.idempotency_key,
                "stripe_object_id": operation.stripe_object_id,
                "booking_id": str(operation.booking_id),
                "payment_intent_id": (
                    payment.stripe_payment_intent_id if payment else None
                ),
                "charge_id": payment.stripe_charge_id if payment else None,
                "currency": booking.currency if booking else None,
                "destination": coach.stripe_account_id if coach else None,
                "refund_id": context.get("refund_id"),
                "transfer_id": context.get("transfer_id"),
                "reason": context.get("reason"),
                "connect_ready": (
                    coach.connect_account_status is ConnectAccountStatus.READY
                    if coach
                    else False
                ),
                "payment_status": payment.status if payment else None,
            }
            if booking is None or payment is None:
                operation.status = OperationStatus.FAILED
                operation.last_error = "Booking or payment is missing."
                return

        try:
            if snapshot["type"] is OperationType.CREATE_REFUND:
                if snapshot["stripe_object_id"]:
                    result = await gateway.retrieve_refund(
                        str(snapshot["stripe_object_id"])
                    )
                else:
                    result = await gateway.create_refund(
                        payment_intent_id=str(snapshot["payment_intent_id"]),
                        amount=int(snapshot["amount"] or 0),
                        reason=str(snapshot["reason"] or "requested_by_customer"),
                        booking_id=snapshot["booking_id"],
                        idempotency_key=snapshot["idempotency_key"],
                    )
                async with self.session.begin():
                    operation = await self.repo.get_operation(
                        operation_id,
                        for_update=True,
                    )
                    refund = (
                        await self.repo.get_refund(UUID(str(snapshot["refund_id"])))
                        if snapshot["refund_id"]
                        else None
                    )
                    if operation is None or refund is None:
                        return
                    operation.stripe_object_id = result.id
                    operation.status = OperationStatus.SUCCEEDED
                    refund.stripe_refund_id = result.id
                    if result.status == "succeeded":
                        refund.status = RefundStatus.SUCCEEDED
                        refund.completed_at = utc_now()
                    return
            if snapshot["type"] is OperationType.CREATE_TRANSFER:
                if snapshot["payment_status"] is not PaymentStatus.PAID:
                    raise AppError(
                        code="PAYMENT_NOT_SETTLED",
                        message="Transfers require a paid charge.",
                    )
                if not snapshot["connect_ready"] or not snapshot["destination"]:
                    raise AppError(
                        code="COACH_NOT_PAYMENT_READY",
                        message="Coach connected account is not ready for transfers.",
                    )
                charge_id = snapshot["charge_id"]
                if not charge_id:
                    intent = await gateway.retrieve_payment_intent(
                        str(snapshot["payment_intent_id"])
                    )
                    charge_id = intent.latest_charge
                if not charge_id:
                    raise AppError(
                        code="CHARGE_NOT_AVAILABLE",
                        message="The source charge is not available for transfer.",
                    )
                if snapshot["stripe_object_id"]:
                    result = await gateway.retrieve_transfer(
                        str(snapshot["stripe_object_id"])
                    )
                else:
                    result = await gateway.create_transfer(
                        booking_id=snapshot["booking_id"],
                        destination_account_id=str(snapshot["destination"]),
                        source_charge_id=str(charge_id),
                        amount=int(snapshot["amount"] or 0),
                        currency=str(snapshot["currency"]),
                        idempotency_key=snapshot["idempotency_key"],
                    )
                async with self.session.begin():
                    operation = await self.repo.get_operation(
                        operation_id,
                        for_update=True,
                    )
                    transfer = await self.repo.get_transfer_for_booking(
                        UUID(snapshot["booking_id"])
                    )
                    booking = await self.repo.get_booking(UUID(snapshot["booking_id"]))
                    payment = await self.repo.get_payment_for_booking(
                        UUID(snapshot["booking_id"])
                    )
                    if operation is None or transfer is None or booking is None:
                        return
                    if payment is not None and payment.stripe_charge_id is None:
                        payment.stripe_charge_id = str(charge_id)
                    operation.stripe_object_id = result.id
                    operation.status = OperationStatus.SUCCEEDED
                    transfer.stripe_transfer_id = result.id
                    if result.status in {"paid", "pending", ""}:
                        transfer.status = TransferStatus.SUCCEEDED
                        transfer.completed_at = utc_now()
                    return
            if snapshot["type"] is OperationType.REVERSE_TRANSFER:
                transfer_id = snapshot["stripe_object_id"]
                if not transfer_id:
                    raise AppError(
                        code="TRANSFER_RECORD_MISSING",
                        message="No transfer exists to reverse.",
                    )
                result = await gateway.reverse_transfer(
                    transfer_id=str(transfer_id),
                    amount=int(snapshot["amount"] or 0),
                    booking_id=snapshot["booking_id"],
                    idempotency_key=snapshot["idempotency_key"],
                )
                async with self.session.begin():
                    operation = await self.repo.get_operation(
                        operation_id,
                        for_update=True,
                    )
                    transfer = await self.repo.get_transfer_for_booking(
                        UUID(snapshot["booking_id"])
                    )
                    if operation is None or transfer is None:
                        return
                    operation.status = OperationStatus.SUCCEEDED
                    operation.stripe_object_id = result.id
                    transfer.status = TransferStatus.REVERSED
                    return
        except AppError as exc:
            async with self.session.begin():
                operation = await self.repo.get_operation(operation_id, for_update=True)
                if operation is None:
                    return
                operation.status = OperationStatus.RETRY
                operation.last_error = exc.message
                operation.next_attempt_at = utc_now() + self._retry_delay(
                    operation.attempt_count
                )
            return
        except Exception as exc:  # noqa: BLE001
            message = str(exc)
            retryable = any(
                token in message.lower()
                for token in (
                    "timeout",
                    "connection",
                    "rate limit",
                    "insufficient available",
                    "insufficient funds",
                )
            )
            async with self.session.begin():
                operation = await self.repo.get_operation(operation_id, for_update=True)
                if operation is None:
                    return
                operation.last_error = message
                operation.next_attempt_at = utc_now() + self._retry_delay(
                    operation.attempt_count
                )
                operation.status = (
                    OperationStatus.REQUIRES_RECONCILIATION
                    if "timeout" in message.lower()
                    else OperationStatus.RETRY
                    if retryable
                    else OperationStatus.FAILED
                )

    async def process_settlement_operations(self) -> int:
        processed = 0
        async with self.session.begin():
            operations = await self.repo.claim_operations(
                now=utc_now(),
                limit=self.settings.worker_batch_size,
            )
            operation_ids = [operation.operation_id for operation in operations]
            for operation in operations:
                operation.status = OperationStatus.PROCESSING
                operation.attempt_count += 1
        for operation_id in operation_ids:
            await self._execute_settlement_operation(operation_id)
            processed += 1
        return processed

    async def run_worker_cycle(self) -> dict[str, int]:
        expired = await self.expire_reservations()
        webhooks = await self.process_pending_webhooks()
        finalized = await self.finalize_due_groups()
        try:
            enqueued = await self.enqueue_eligible_settlements()
        except IntegrityError:
            await self.session.rollback()
            enqueued = 0
        settlements = await self.process_settlement_operations()
        return {
            "expired_reservations": expired,
            "webhooks": webhooks,
            "group_finalizations": finalized,
            "settlements_enqueued": enqueued,
            "settlement_operations": settlements,
        }

    # ------------------------------------------------------------------
    # Booking list (learner)
    # ------------------------------------------------------------------

    async def list_bookings(
        self,
        user: "User",
        status_filter: str | None = None,
        limit: int = 20,
        cursor: str | None = None,
    ) -> list["Booking"]:
        import base64  # noqa: PLC0415

        stmt = (
            select(Booking)
            .where(Booking.learner_id == user.id)
            .order_by(Booking.created_at.desc())
        )
        if status_filter:
            try:
                stmt = stmt.where(Booking.status == BookingStatus(status_filter))
            except ValueError:
                pass
        if cursor:
            try:
                raw = base64.b64decode(cursor.encode()).decode()
                stmt = stmt.where(Booking.created_at < datetime.fromisoformat(raw))
            except Exception:
                pass
        stmt = stmt.limit(limit)
        result = await self.session.execute(stmt)
        return list(result.scalars().all())

    # ------------------------------------------------------------------
    # Reschedule (learner moves booking to a different lesson slot)
    # ------------------------------------------------------------------

    async def reschedule_booking(
        self,
        user: "User",
        booking_id: UUID,
        payload: "RescheduleRequest",
    ) -> "Booking":
        from app.domains.payments.schemas import RescheduleRequest  # noqa: PLC0415

        booking = await self.get_booking(user, booking_id)
        if booking.status not in (BookingStatus.RESERVED, BookingStatus.CONFIRMED):
            raise AppError(
                code="BOOKING_NOT_RESCHEDULABLE",
                message="This booking cannot be rescheduled in its current state.",
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            )
        new_lesson = await self.session.get(Lesson, payload.new_lesson_id)
        if new_lesson is None:
            raise AppError(
                code="RESOURCE_NOT_FOUND",
                message="The requested lesson was not found.",
                status_code=status.HTTP_404_NOT_FOUND,
            )
        async with self.session.begin():
            booking.lesson_id = new_lesson.id
            await self.session.flush()
        return booking

    # ------------------------------------------------------------------
    # Receipt
    # ------------------------------------------------------------------

    async def get_receipt(self, user: "User", booking_id: UUID) -> dict:
        from app.domains.payments.schemas import ReceiptRead  # noqa: PLC0415

        booking = await self.get_booking(user, booking_id)
        lesson = await self.session.get(Lesson, booking.lesson_id)
        payment_result = await self.session.execute(
            select(Payment).where(Payment.booking_id == booking_id)
        )
        payment = payment_result.scalar_one_or_none()
        return ReceiptRead(
            booking_id=booking.id,
            lesson_id=booking.lesson_id,
            learner_id=booking.learner_id,
            price_amount=booking.price_amount,
            platform_fee_amount=booking.platform_fee_amount,
            coach_earnings_amount=booking.coach_earnings_amount,
            currency=booking.currency,
            status=booking.payment_status.value,
            paid_at=payment.paid_at if payment else None,
            lesson_title=lesson.title if lesson else None,
            lesson_starts_at=lesson.starts_at if lesson else None,
            lesson_location=lesson.location if lesson else None,
        )
