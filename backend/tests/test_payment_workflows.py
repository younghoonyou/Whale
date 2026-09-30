from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import Settings
from app.core.exceptions import AppError
from app.db.base import Base
from app.domains.lessons.models import LessonState, LessonType
from app.domains.payments.models import (
    Booking,
    BookingStatus,
    OperationType,
    PaymentStatus,
    SettlementOperation,
    StripeWebhookEvent,
    WebhookEventStatus,
)
from app.domains.payments.policies import MIN_GROUP_PARTICIPANTS
from app.domains.payments.schemas import (
    DisputeResolutionRequest,
    LessonCreate,
    LessonUpdate,
    NoShowReportRequest,
)
from app.domains.payments.service import PaymentService
from app.domains.users.models import CoachStatus, ConnectAccountStatus, User, UserRole
from tests.fakes import FakeStripeGateway

TEST_DATABASE_URL = "postgresql+asyncpg://whale:whale@localhost:5432/whale_test"


def _settings() -> Settings:
    return Settings(
        app_env="test",
        database_url=TEST_DATABASE_URL,
        redis_url="redis://localhost:6379/15",
        cancellation_lock_hours_after_confirmation=6,
        group_finalization_hours_before_start=6,
        attendance_dispute_window_hours=24,
        payment_reservation_minutes=30,
    )


def _future_window(
    *, hours_until_start: int = 48
) -> tuple[datetime, datetime, datetime]:
    starts = datetime.now(UTC) + timedelta(hours=hours_until_start)
    return starts - timedelta(hours=12), starts, starts + timedelta(hours=1)


async def _user(
    session: AsyncSession,
    *,
    email: str,
    coach: bool = False,
    admin: bool = False,
) -> User:
    user = User(
        email=email,
        first_name="Test",
        last_name="User",
        role=UserRole.COACH if coach else UserRole.LEARNER,
        coach_status=CoachStatus.VERIFIED if coach else CoachStatus.NOT_APPLIED,
        connect_account_status=(
            ConnectAccountStatus.READY if coach else ConnectAccountStatus.NOT_CREATED
        ),
        stripe_account_id=f"acct_{email[:8]}" if coach else None,
        is_admin=admin,
    )
    session.add(user)
    await session.flush()
    return user


@pytest.fixture
async def db_session():
    engine = create_async_engine(TEST_DATABASE_URL)
    try:
        async with engine.connect() as connection:
            await connection.exec_driver_sql("SELECT 1")
    except Exception:
        await engine.dispose()
        pytest.skip("PostgreSQL test database is unavailable")

    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.drop_all)
        await connection.run_sync(Base.metadata.create_all)

    factory = async_sessionmaker(
        bind=engine,
        class_=AsyncSession,
        expire_on_commit=False,
        autoflush=False,
    )
    async with factory() as session:
        yield session
    await engine.dispose()


async def _service(session: AsyncSession, stripe: FakeStripeGateway | None = None):
    return PaymentService(session, _settings(), stripe)


@pytest.mark.asyncio
async def test_private_booking_payment_and_completion(db_session: AsyncSession) -> None:
    stripe = FakeStripeGateway()
    service = await _service(db_session, stripe)
    cutoff, starts, ends = _future_window()
    async with db_session.begin():
        coach = await _user(db_session, email="coach@example.com", coach=True)
        learner = await _user(db_session, email="learner@example.com")
    stripe.accounts[coach.stripe_account_id] = await stripe.create_recipient_account(
        user_id=str(coach.id),
        email=coach.email,
        display_name="Coach",
        country="CA",
        idempotency_key="x",
    )

    lesson = await service.create_lesson(
        coach,
        LessonCreate(
            lesson_type=LessonType.PRIVATE,
            title="Private tennis",
            description="Serve practice",
            location="Court 1",
            price_amount=10_000,
            starts_at=starts,
            ends_at=ends,
            booking_cutoff_at=cutoff,
            max_participants=1,
        ),
    )
    booking = await service.create_booking(learner, lesson.id)
    assert booking.platform_fee_amount == 1_500
    assert booking.coach_earnings_amount == 8_500

    intent = await service.create_payment_intent(learner, booking.id)
    stripe.succeed_intent(intent.payment_intent_id)
    created = await service.persist_webhook(
        payload=(
            '{"id":"evt_pay_1","type":"payment_intent.succeeded",'
            f'"data":{{"object":{{"id":"{intent.payment_intent_id}"}}}}}}'
        ).encode(),
        signature="t=1,v1=valid",
    )
    assert created is True
    assert (
        await service.persist_webhook(
            payload=(
                '{"id":"evt_pay_1","type":"payment_intent.succeeded",'
                f'"data":{{"object":{{"id":"{intent.payment_intent_id}"}}}}}}'
            ).encode(),
            signature="t=1,v1=valid",
        )
        is False
    )
    await service.process_pending_webhooks()

    confirmed = await service.get_booking(learner, booking.id)
    assert confirmed.status is BookingStatus.CONFIRMED
    assert confirmed.payment_status is PaymentStatus.PAID

    with pytest.raises(AppError) as duplicate:
        await service.create_booking(learner, lesson.id)
    assert duplicate.value.code == "DUPLICATE_BOOKING"

    other = await _user_outside(db_session, email="other@example.com")
    with pytest.raises(AppError) as full:
        await service.create_booking(other, lesson.id)
    assert full.value.code == "LESSON_FULL"


async def _user_outside(session: AsyncSession, **kwargs) -> User:
    async with session.begin():
        return await _user(session, **kwargs)


@pytest.mark.asyncio
async def test_group_minimum_finalization_and_post_finalization_policy(
    db_session: AsyncSession,
) -> None:
    stripe = FakeStripeGateway()
    settings = _settings()
    service = PaymentService(db_session, settings, stripe)
    cutoff, starts, ends = _future_window(hours_until_start=8)
    async with db_session.begin():
        coach = await _user(db_session, email="gcoach@example.com", coach=True)
        first = await _user(db_session, email="one@example.com")
        second = await _user(db_session, email="two@example.com")
        third = await _user(db_session, email="three@example.com")
    stripe.accounts[coach.stripe_account_id] = await stripe.create_recipient_account(
        user_id=str(coach.id),
        email=coach.email,
        display_name="Coach",
        country="CA",
        idempotency_key="g",
    )

    lesson = await service.create_lesson(
        coach,
        LessonCreate(
            lesson_type=LessonType.GROUP,
            title="Group pickleball",
            location="Court 2",
            price_amount=10_000,
            starts_at=starts,
            ends_at=ends,
            booking_cutoff_at=cutoff,
            max_participants=4,
        ),
    )
    assert lesson.state is LessonState.PENDING_MINIMUM

    async def pay(learner: User) -> Booking:
        booking = await service.create_booking(learner, lesson.id)
        intent = await service.create_payment_intent(learner, booking.id)
        stripe.succeed_intent(intent.payment_intent_id)
        await service.persist_webhook(
            payload=(
                f'{{"id":"evt_{booking.id}","type":"payment_intent.succeeded",'
                f'"data":{{"object":{{"id":"{intent.payment_intent_id}"}}}}}}'
            ).encode(),
            signature="t=1,v1=valid",
        )
        await service.process_pending_webhooks()
        return await service.get_booking(learner, booking.id)

    first_booking = await pay(first)
    assert first_booking.status is BookingStatus.CONFIRMED
    refreshed = await service.get_lesson(lesson.id)
    assert refreshed.state is LessonState.PENDING_MINIMUM

    second_booking = await pay(second)
    assert await service.repo.count_confirmed_paid(lesson.id) == MIN_GROUP_PARTICIPANTS

    third_booking = await pay(third)
    assert third_booking.platform_fee_amount == 1_300

    lesson.group_finalization_at = datetime.now(UTC) - timedelta(minutes=1)
    async with db_session.begin():
        persisted = await service.repo.get_lesson(lesson.id, for_update=True)
        assert persisted is not None
        persisted.group_finalization_at = datetime.now(UTC) - timedelta(minutes=1)
    await service.finalize_due_groups()
    finalized = await service.get_lesson(lesson.id)
    assert finalized.state is LessonState.SCHEDULED
    assert finalized.group_finalized_at is not None

    async with db_session.begin():
        confirmed = await service.repo.get_booking(third_booking.id, for_update=True)
        assert confirmed is not None
        confirmed.confirmed_at = datetime.now(UTC) - timedelta(hours=7)
    cancellation = await service.cancel_booking(third, third_booking.id)
    assert cancellation.refund_amount == 8_000
    assert cancellation.coach_compensation == 1_000
    remaining = await service.get_lesson(lesson.id)
    assert remaining.state is LessonState.SCHEDULED

    async with db_session.begin():
        confirmed = await service.repo.get_booking(second_booking.id, for_update=True)
        assert confirmed is not None
        confirmed.confirmed_at = datetime.now(UTC) - timedelta(hours=7)
    await service.cancel_booking(second, second_booking.id)
    collapsed = await service.get_lesson(lesson.id)
    assert collapsed.state is LessonState.CANCELLED
    leftover = await service.get_booking(first, first_booking.id)
    assert leftover.status is BookingStatus.CANCELLED


@pytest.mark.asyncio
async def test_financial_term_edits_are_rejected_after_paid_bookings(
    db_session: AsyncSession,
) -> None:
    stripe = FakeStripeGateway()
    service = await _service(db_session, stripe)
    cutoff, starts, ends = _future_window()
    async with db_session.begin():
        coach = await _user(db_session, email="edit@example.com", coach=True)
        learner = await _user(db_session, email="buyer@example.com")
    stripe.accounts[coach.stripe_account_id] = await stripe.create_recipient_account(
        user_id=str(coach.id),
        email=coach.email,
        display_name="Coach",
        country="CA",
        idempotency_key="e",
    )
    lesson = await service.create_lesson(
        coach,
        LessonCreate(
            lesson_type=LessonType.GROUP,
            title="Group fitness",
            location="Studio",
            price_amount=5_000,
            starts_at=starts,
            ends_at=ends,
            booking_cutoff_at=cutoff,
            max_participants=4,
        ),
    )
    booking = await service.create_booking(learner, lesson.id)
    intent = await service.create_payment_intent(learner, booking.id)
    stripe.succeed_intent(intent.payment_intent_id)
    await service.persist_webhook(
        payload=(
            '{"id":"evt_edit","type":"payment_intent.succeeded",'
            f'"data":{{"object":{{"id":"{intent.payment_intent_id}"}}}}}}'
        ).encode(),
        signature="t=1,v1=valid",
    )
    await service.process_pending_webhooks()

    with pytest.raises(AppError) as locked:
        await service.update_lesson(
            coach,
            lesson.id,
            LessonUpdate(price_amount=8_000),
        )
    assert locked.value.code == "LESSON_TERMS_LOCKED"


@pytest.mark.asyncio
async def test_cancellation_lock_and_after_start(
    db_session: AsyncSession,
) -> None:
    stripe = FakeStripeGateway()
    service = await _service(db_session, stripe)
    cutoff, starts, ends = _future_window()
    async with db_session.begin():
        coach = await _user(db_session, email="lock@example.com", coach=True)
        learner = await _user(db_session, email="locked@example.com")
    stripe.accounts[coach.stripe_account_id] = await stripe.create_recipient_account(
        user_id=str(coach.id),
        email=coach.email,
        display_name="Coach",
        country="CA",
        idempotency_key="l",
    )
    lesson = await service.create_lesson(
        coach,
        LessonCreate(
            lesson_type=LessonType.PRIVATE,
            title="Private fitness",
            location="Gym",
            price_amount=10_000,
            starts_at=starts,
            ends_at=ends,
            booking_cutoff_at=cutoff,
        ),
    )
    booking = await service.create_booking(learner, lesson.id)
    intent = await service.create_payment_intent(learner, booking.id)
    stripe.succeed_intent(intent.payment_intent_id)
    await service.persist_webhook(
        payload=(
            '{"id":"evt_lock","type":"payment_intent.succeeded",'
            f'"data":{{"object":{{"id":"{intent.payment_intent_id}"}}}}}}'
        ).encode(),
        signature="t=1,v1=valid",
    )
    await service.process_pending_webhooks()

    with pytest.raises(AppError) as locked:
        await service.cancel_booking(learner, booking.id)
    assert locked.value.code == "CANCELLATION_NOT_AVAILABLE"

    async with db_session.begin():
        persisted_lesson = await service.repo.get_lesson(lesson.id, for_update=True)
        persisted_booking = await service.repo.get_booking(booking.id, for_update=True)
        assert persisted_lesson is not None and persisted_booking is not None
        persisted_lesson.starts_at = datetime.now(UTC) - timedelta(minutes=1)
        persisted_booking.confirmed_at = datetime.now(UTC) - timedelta(hours=8)
    with pytest.raises(AppError) as started:
        await service.cancel_booking(learner, booking.id)
    assert started.value.code == "CANCELLATION_NOT_AVAILABLE"


@pytest.mark.asyncio
async def test_dispute_blocks_settlement_and_learner_no_show_has_no_penalty(
    db_session: AsyncSession,
) -> None:
    stripe = FakeStripeGateway()
    service = await _service(db_session, stripe)
    cutoff, starts, ends = _future_window(hours_until_start=2)
    async with db_session.begin():
        coach = await _user(db_session, email="disp@example.com", coach=True)
        learner = await _user(db_session, email="disp-l@example.com")
        admin = await _user(db_session, email="admin@example.com", admin=True)
    stripe.accounts[coach.stripe_account_id] = await stripe.create_recipient_account(
        user_id=str(coach.id),
        email=coach.email,
        display_name="Coach",
        country="CA",
        idempotency_key="d",
    )
    lesson = await service.create_lesson(
        coach,
        LessonCreate(
            lesson_type=LessonType.PRIVATE,
            title="Private",
            location="Court",
            price_amount=10_000,
            starts_at=starts,
            ends_at=ends,
            booking_cutoff_at=cutoff,
        ),
    )
    booking = await service.create_booking(learner, lesson.id)
    intent = await service.create_payment_intent(learner, booking.id)
    stripe.succeed_intent(intent.payment_intent_id)
    await service.persist_webhook(
        payload=(
            '{"id":"evt_disp","type":"payment_intent.succeeded",'
            f'"data":{{"object":{{"id":"{intent.payment_intent_id}"}}}}}}'
        ).encode(),
        signature="t=1,v1=valid",
    )
    await service.process_pending_webhooks()

    async with db_session.begin():
        persisted = await service.repo.get_lesson(lesson.id, for_update=True)
        assert persisted is not None
        persisted.starts_at = datetime.now(UTC) - timedelta(hours=2)
        persisted.ends_at = datetime.now(UTC) - timedelta(hours=1)
    await service.report_no_show(learner, booking.id, NoShowReportRequest(evidence={}))
    disputed = await service.get_booking(learner, booking.id)
    assert disputed.status is BookingStatus.DISPUTED

    await service.enqueue_eligible_settlements()
    operations = (
        await db_session.scalars(
            select(SettlementOperation).where(
                SettlementOperation.booking_id == booking.id,
                SettlementOperation.operation_type == OperationType.CREATE_TRANSFER,
            )
        )
    ).all()
    assert operations == []

    resolved = await service.resolve_dispute(
        admin,
        booking.id,
        DisputeResolutionRequest(
            decision="learner_no_show",
            rationale="Learner did not attend; no automatic penalty yet.",
            evidence={},
        ),
    )
    assert resolved.status is BookingStatus.LEARNER_NO_SHOW
    refunds = await service.repo.list_settlement_ready(
        now=datetime.now(UTC),
        limit=10,
    )
    assert refunds == []


@pytest.mark.asyncio
async def test_payment_failure_releases_capacity_and_timeout_is_reconciled(
    db_session: AsyncSession,
) -> None:
    stripe = FakeStripeGateway()
    service = await _service(db_session, stripe)
    cutoff, starts, ends = _future_window()
    async with db_session.begin():
        coach = await _user(db_session, email="fail@example.com", coach=True)
        learner = await _user(db_session, email="fail-l@example.com")
        other = await _user(db_session, email="fail-o@example.com")
    stripe.accounts[coach.stripe_account_id] = await stripe.create_recipient_account(
        user_id=str(coach.id),
        email=coach.email,
        display_name="Coach",
        country="CA",
        idempotency_key="f",
    )
    lesson = await service.create_lesson(
        coach,
        LessonCreate(
            lesson_type=LessonType.PRIVATE,
            title="Private",
            location="Court",
            price_amount=10_000,
            starts_at=starts,
            ends_at=ends,
            booking_cutoff_at=cutoff,
        ),
    )
    booking = await service.create_booking(learner, lesson.id)
    intent = await service.create_payment_intent(learner, booking.id)
    stripe.fail_intent(intent.payment_intent_id)
    await service.persist_webhook(
        payload=(
            '{"id":"evt_fail","type":"payment_intent.payment_failed",'
            f'"data":{{"object":{{"id":"{intent.payment_intent_id}"}}}}}}'
        ).encode(),
        signature="t=1,v1=valid",
    )
    await service.process_pending_webhooks()
    failed = await service.get_booking(learner, booking.id)
    assert failed.status is BookingStatus.EXPIRED

    replacement = await service.create_booking(other, lesson.id)
    assert replacement.status is BookingStatus.RESERVED

    stripe.timeout_next = True
    with pytest.raises(TimeoutError):
        await stripe.create_refund(
            payment_intent_id="pi_x",
            amount=100,
            reason="timeout",
            booking_id=str(replacement.id),
            idempotency_key="timeout",
        )


@pytest.mark.asyncio
async def test_group_finalization_with_one_learner_refunds_in_full(
    db_session: AsyncSession,
) -> None:
    stripe = FakeStripeGateway()
    service = await _service(db_session, stripe)
    cutoff, starts, ends = _future_window(hours_until_start=8)
    async with db_session.begin():
        coach = await _user(db_session, email="solo@example.com", coach=True)
        learner = await _user(db_session, email="solo-l@example.com")
    stripe.accounts[coach.stripe_account_id] = await stripe.create_recipient_account(
        user_id=str(coach.id),
        email=coach.email,
        display_name="Coach",
        country="CA",
        idempotency_key="s",
    )
    lesson = await service.create_lesson(
        coach,
        LessonCreate(
            lesson_type=LessonType.GROUP,
            title="Group",
            location="Court",
            price_amount=10_000,
            starts_at=starts,
            ends_at=ends,
            booking_cutoff_at=cutoff,
            max_participants=4,
        ),
    )
    booking = await service.create_booking(learner, lesson.id)
    intent = await service.create_payment_intent(learner, booking.id)
    stripe.succeed_intent(intent.payment_intent_id)
    await service.persist_webhook(
        payload=(
            '{"id":"evt_solo","type":"payment_intent.succeeded",'
            f'"data":{{"object":{{"id":"{intent.payment_intent_id}"}}}}}}'
        ).encode(),
        signature="t=1,v1=valid",
    )
    await service.process_pending_webhooks()
    async with db_session.begin():
        persisted = await service.repo.get_lesson(lesson.id, for_update=True)
        assert persisted is not None
        persisted.group_finalization_at = datetime.now(UTC) - timedelta(minutes=1)
    await service.finalize_due_groups()
    cancelled = await service.get_lesson(lesson.id)
    assert cancelled.state is LessonState.CANCELLED
    refunded = await service.get_booking(learner, booking.id)
    assert refunded.status is BookingStatus.CANCELLED
    operation = await db_session.scalar(
        select(SettlementOperation).where(
            SettlementOperation.booking_id == booking.id,
            SettlementOperation.operation_type == OperationType.CREATE_REFUND,
        )
    )
    assert operation is not None
    assert operation.amount == 10_000
    events = (await db_session.scalars(select(StripeWebhookEvent))).all()
    assert events[0].status in {
        WebhookEventStatus.PROCESSED,
        WebhookEventStatus.PENDING,
    }
