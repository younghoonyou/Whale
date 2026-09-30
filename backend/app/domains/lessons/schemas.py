from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.domains.lessons.models import LessonState, LessonType

LessonListScope = Literal["booked", "created"]
LessonTimeframe = Literal["upcoming", "history", "all"]


class LessonSummary(BaseModel):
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


class LessonListResponse(BaseModel):
    items: list[LessonSummary]
    next_cursor: str | None = None
    has_more: bool
    limit: int = Field(ge=1, le=50)
