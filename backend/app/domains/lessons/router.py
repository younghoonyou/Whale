from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Query

from app.core.roles import LearnerUser
from app.domains.lessons.dependencies import LessonServiceDependency
from app.domains.lessons.schemas import (
    LessonListResponse,
    LessonListScope,
    LessonSummary,
    LessonTimeframe,
)

router = APIRouter(prefix="/lessons", tags=["lessons"])


@router.get("", response_model=LessonListResponse)
async def list_lessons(
    user: LearnerUser,
    service: LessonServiceDependency,
    scope: LessonListScope = "booked",
    timeframe: LessonTimeframe = "upcoming",
    limit: Annotated[int, Query(ge=1, le=50)] = 20,
    cursor: str | None = None,
) -> LessonListResponse:
    return await service.list_lessons(
        user,
        scope=scope,
        timeframe=timeframe,
        limit=limit,
        cursor=cursor,
    )


@router.get("/{lesson_id}", response_model=LessonSummary)
async def get_lesson(
    lesson_id: UUID,
    user: LearnerUser,
    service: LessonServiceDependency,
) -> LessonSummary:
    del user
    lesson = await service.get_lesson(lesson_id)
    return LessonSummary.model_validate(lesson)
