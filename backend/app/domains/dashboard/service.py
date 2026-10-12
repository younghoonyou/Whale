"""Coach dashboard service."""

from __future__ import annotations

from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import select

from app.domains.dashboard.schemas import (
    CoachDashboardResponse,
    EarningsHistoryResponse,
    EarningsKPI,
    PayoutRecord,
    ScheduleItem,
    ScheduleResponse,
    UpcomingLessonSummary,
)
from app.domains.lessons.models import Lesson, LessonState
from app.domains.payments.models import Booking, BookingStatus, CoachPayout, Payment
from app.domains.users.models import User


class CoachDashboardService:
    def __init__(self, payment_service, coach_service) -> None:  # type: ignore[no-untyped-def]
        self._payment = payment_service
        self._coach = coach_service

    async def get_dashboard(self, user: User) -> CoachDashboardResponse:
        session = self._payment.session
        now = datetime.now(UTC)

        # Upcoming lessons in next 7 days
        stmt = (
            select(Lesson)
            .where(
                Lesson.coach_id == user.id,
                Lesson.starts_at >= now,
                Lesson.state.in_(
                    [LessonState.PENDING_CONFIRMATION, LessonState.SCHEDULED]
                ),
            )
            .order_by(Lesson.starts_at.asc())
            .limit(10)
        )
        result = await session.execute(stmt)
        lessons = list(result.scalars().all())

        upcoming: list[UpcomingLessonSummary] = []
        for lesson in lessons:
            bookings_result = await session.execute(
                select(Booking).where(
                    Booking.lesson_id == lesson.id,
                    Booking.status.in_([BookingStatus.CONFIRMED, BookingStatus.RESERVED]),
                )
            )
            bookings = list(bookings_result.scalars().all())
            # Use first confirmed booking for booking_id reference
            booking_id = bookings[0].id if bookings else lesson.id
            upcoming.append(
                UpcomingLessonSummary(
                    lesson_id=lesson.id,
                    booking_id=booking_id,
                    title=lesson.title,
                    starts_at=lesson.starts_at,
                    ends_at=lesson.ends_at,
                    location=lesson.location,
                    learner_count=len(bookings),
                )
            )

        # Earnings KPI from payments
        completed_result = await session.execute(
            select(Booking).where(
                Booking.status == BookingStatus.COMPLETED,
            ).join(Lesson, Lesson.id == Booking.lesson_id).where(
                Lesson.coach_id == user.id
            )
        )
        completed = list(completed_result.scalars().all())
        total_earned = sum(b.coach_earnings_amount for b in completed)

        pending_result = await session.execute(
            select(Booking).where(
                Booking.status.in_([BookingStatus.CONFIRMED, BookingStatus.RESERVED]),
            ).join(Lesson, Lesson.id == Booking.lesson_id).where(
                Lesson.coach_id == user.id
            )
        )
        pending = list(pending_result.scalars().all())
        pending_earnings = sum(b.coach_earnings_amount for b in pending)

        kpi = EarningsKPI(
            total_earned_minor=total_earned,
            currency="CAD",
            completed_sessions=len(completed),
            pending_sessions=len(pending),
            pending_payout_minor=pending_earnings,
        )

        return CoachDashboardResponse(upcoming_lessons=upcoming, earnings_kpi=kpi)

    async def get_schedule(
        self, user: User, limit: int = 20, cursor: str | None = None
    ) -> ScheduleResponse:
        import base64  # noqa: PLC0415

        session = self._payment.session
        stmt = (
            select(Lesson)
            .where(Lesson.coach_id == user.id)
            .order_by(Lesson.starts_at.desc())
        )
        if cursor:
            try:
                raw = base64.b64decode(cursor.encode()).decode()
                stmt = stmt.where(Lesson.starts_at < datetime.fromisoformat(raw))
            except Exception:
                pass
        stmt = stmt.limit(limit + 1)
        result = await session.execute(stmt)
        lessons = list(result.scalars().all())

        next_cursor: str | None = None
        if len(lessons) > limit:
            lessons = lessons[:limit]
            last = lessons[-1]
            raw = last.starts_at.isoformat()
            next_cursor = base64.b64encode(raw.encode()).decode()

        items = [
            ScheduleItem(
                lesson_id=l.id,
                title=l.title,
                lesson_type=l.lesson_type.value,
                state=l.state.value,
                starts_at=l.starts_at,
                ends_at=l.ends_at,
                location=l.location,
                price_amount_minor=l.price_amount_minor,
                currency=l.currency,
                min_participants=l.min_participants,
                max_participants=l.max_participants,
            )
            for l in lessons
        ]
        return ScheduleResponse(items=items, next_cursor=next_cursor)

    async def get_earnings(
        self, user: User, limit: int = 20, cursor: str | None = None
    ) -> EarningsHistoryResponse:
        import base64  # noqa: PLC0415

        session = self._payment.session
        stmt = (
            select(CoachPayout)
            .where(CoachPayout.coach_id == user.id)
            .order_by(CoachPayout.created_at.desc())
        )
        if cursor:
            try:
                raw = base64.b64decode(cursor.encode()).decode()
                stmt = stmt.where(
                    CoachPayout.created_at < datetime.fromisoformat(raw)
                )
            except Exception:
                pass
        stmt = stmt.limit(limit + 1)
        result = await session.execute(stmt)
        payouts = list(result.scalars().all())

        next_cursor: str | None = None
        if len(payouts) > limit:
            payouts = payouts[:limit]
            last = payouts[-1]
            raw = last.created_at.isoformat()
            next_cursor = base64.b64encode(raw.encode()).decode()

        total = sum(p.amount for p in payouts if hasattr(p, "amount"))

        records = [
            PayoutRecord(
                payout_id=p.id,
                amount_minor=getattr(p, "amount", 0),
                currency="CAD",
                status=p.status.value,
                created_at=p.created_at,
            )
            for p in payouts
        ]
        return EarningsHistoryResponse(
            payouts=records,
            total_earned_minor=total,
            currency="CAD",
            next_cursor=next_cursor,
        )
