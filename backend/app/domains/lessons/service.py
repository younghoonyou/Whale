from base64 import urlsafe_b64decode, urlsafe_b64encode
from datetime import datetime
from uuid import UUID

from fastapi import status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AppError
from app.core.roles import resolve_allowed_roles
from app.domains.lessons.models import Lesson
from app.domains.lessons.repository import LessonRepository
from app.domains.lessons.schemas import (
    LessonListResponse,
    LessonListScope,
    LessonSummary,
    LessonTimeframe,
)
from app.domains.users.models import User, UserRole


class LessonService:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session
        self._lessons = LessonRepository(session)

    async def get_lesson(self, lesson_id: UUID) -> Lesson:
        lesson = await self._lessons.get_by_id(lesson_id)
        if lesson is None:
            raise AppError(
                code="RESOURCE_NOT_FOUND",
                message="The requested lesson was not found.",
                status_code=status.HTTP_404_NOT_FOUND,
            )
        return lesson

    async def list_lessons(
        self,
        user: User,
        *,
        scope: LessonListScope,
        timeframe: LessonTimeframe,
        limit: int,
        cursor: str | None,
    ) -> LessonListResponse:
        if scope == "created" and user.role not in resolve_allowed_roles(
            UserRole.COACH
        ):
            raise AppError(
                code="INSUFFICIENT_ROLE",
                message="You do not have permission to perform this action.",
                status_code=status.HTTP_403_FORBIDDEN,
            )
        cursor_starts_at, cursor_id = decode_lesson_cursor(cursor)
        if scope == "created":
            rows = await self._lessons.list_created(
                coach_id=user.id,
                timeframe=timeframe,
                limit=limit,
                cursor_starts_at=cursor_starts_at,
                cursor_id=cursor_id,
            )
        else:
            rows = await self._lessons.list_booked(
                learner_id=user.id,
                timeframe=timeframe,
                limit=limit,
                cursor_starts_at=cursor_starts_at,
                cursor_id=cursor_id,
            )
        has_more = len(rows) > limit
        items = rows[:limit]
        next_cursor = None
        if has_more and items:
            next_cursor = encode_lesson_cursor(items[-1].starts_at, items[-1].id)
        return LessonListResponse(
            items=[LessonSummary.model_validate(item) for item in items],
            next_cursor=next_cursor,
            has_more=has_more,
            limit=limit,
        )


def encode_lesson_cursor(starts_at: datetime, lesson_id: UUID) -> str:
    raw = f"{starts_at.isoformat()}\n{lesson_id}"
    return urlsafe_b64encode(raw.encode()).decode()


def decode_lesson_cursor(cursor: str | None) -> tuple[datetime | None, UUID | None]:
    if cursor is None or cursor == "":
        return None, None
    try:
        padded = cursor + "=" * (-len(cursor) % 4)
        decoded = urlsafe_b64decode(padded.encode()).decode()
        timestamp, lesson_id = decoded.split("\n", 1)
        return datetime.fromisoformat(timestamp), UUID(lesson_id)
    except (ValueError, UnicodeDecodeError) as exc:
        raise AppError(
            code="INVALID_CURSOR",
            message="The pagination cursor is invalid.",
            status_code=status.HTTP_400_BAD_REQUEST,
        ) from exc
