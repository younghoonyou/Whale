"""Dashboard schemas."""

from __future__ import annotations

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class UpcomingLessonSummary(BaseModel):
    lesson_id: UUID
    booking_id: UUID
    title: str
    starts_at: datetime
    ends_at: datetime
    location: str
    learner_count: int


class EarningsKPI(BaseModel):
    total_earned_minor: int
    currency: str
    completed_sessions: int
    pending_sessions: int
    pending_payout_minor: int


class CoachDashboardResponse(BaseModel):
    upcoming_lessons: list[UpcomingLessonSummary]
    earnings_kpi: EarningsKPI


class ScheduleItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    lesson_id: UUID
    title: str
    lesson_type: str
    state: str
    starts_at: datetime
    ends_at: datetime
    location: str
    price_amount_minor: int
    currency: str
    min_participants: int
    max_participants: int


class ScheduleResponse(BaseModel):
    items: list[ScheduleItem]
    next_cursor: str | None


class PayoutRecord(BaseModel):
    payout_id: UUID
    amount_minor: int
    currency: str
    status: str
    created_at: datetime


class EarningsHistoryResponse(BaseModel):
    payouts: list[PayoutRecord]
    total_earned_minor: int
    currency: str
    next_cursor: str | None
