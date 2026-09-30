from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import Select, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.domains.lessons.models import Lesson, LessonState
from app.domains.payments.models import Booking, BookingStatus

BOOKED_VISIBLE_STATUSES = (
    BookingStatus.RESERVED,
    BookingStatus.CONFIRMED,
    BookingStatus.COMPLETED,
    BookingStatus.DISPUTED,
    BookingStatus.CANCELLED,
    BookingStatus.COACH_NO_SHOW,
    BookingStatus.LEARNER_NO_SHOW,
    BookingStatus.REFUNDED,
    BookingStatus.EXPIRED,
)


class LessonRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_by_id(self, lesson_id: UUID) -> Lesson | None:
        return await self._session.get(Lesson, lesson_id)

    async def list_created(
        self,
        *,
        coach_id: UUID,
        timeframe: str,
        limit: int,
        cursor_starts_at: datetime | None,
        cursor_id: UUID | None,
    ) -> list[Lesson]:
        statement = select(Lesson).where(Lesson.coach_id == coach_id)
        statement = _apply_timeframe(statement, timeframe)
        statement = _apply_cursor(statement, timeframe, cursor_starts_at, cursor_id)
        statement = _order(statement, timeframe).limit(limit + 1)
        return list(await self._session.scalars(statement))

    async def list_booked(
        self,
        *,
        learner_id: UUID,
        timeframe: str,
        limit: int,
        cursor_starts_at: datetime | None,
        cursor_id: UUID | None,
    ) -> list[Lesson]:
        statement = (
            select(Lesson)
            .join(Booking, Booking.lesson_id == Lesson.id)
            .where(
                Booking.learner_id == learner_id,
                Booking.status.in_(BOOKED_VISIBLE_STATUSES),
            )
            .distinct()
        )
        statement = _apply_timeframe(statement, timeframe)
        statement = _apply_cursor(statement, timeframe, cursor_starts_at, cursor_id)
        statement = _order(statement, timeframe).limit(limit + 1)
        return list(await self._session.scalars(statement))


def _apply_timeframe(
    statement: Select[tuple[Lesson]],
    timeframe: str,
) -> Select[tuple[Lesson]]:
    now = datetime.now(UTC)
    if timeframe == "upcoming":
        return statement.where(
            Lesson.starts_at >= now,
            Lesson.state.notin_((LessonState.CANCELLED, LessonState.COMPLETED)),
        )
    if timeframe == "history":
        return statement.where(
            or_(
                Lesson.starts_at < now,
                Lesson.state.in_((LessonState.CANCELLED, LessonState.COMPLETED)),
            )
        )
    return statement


def _apply_cursor(
    statement: Select[tuple[Lesson]],
    timeframe: str,
    cursor_starts_at: datetime | None,
    cursor_id: UUID | None,
) -> Select[tuple[Lesson]]:
    if cursor_starts_at is None or cursor_id is None:
        return statement
    if timeframe == "history":
        return statement.where(
            (Lesson.starts_at < cursor_starts_at)
            | ((Lesson.starts_at == cursor_starts_at) & (Lesson.id < cursor_id))
        )
    return statement.where(
        (Lesson.starts_at > cursor_starts_at)
        | ((Lesson.starts_at == cursor_starts_at) & (Lesson.id > cursor_id))
    )


def _order(statement: Select[tuple[Lesson]], timeframe: str) -> Select[tuple[Lesson]]:
    if timeframe == "history":
        return statement.order_by(Lesson.starts_at.desc(), Lesson.id.desc())
    return statement.order_by(Lesson.starts_at.asc(), Lesson.id.asc())
