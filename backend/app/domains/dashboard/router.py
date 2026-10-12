"""Coach dashboard – coach-only endpoints.

Routes:
  GET  /coach/dashboard          – upcoming lessons summary + earnings KPIs
  GET  /coach/schedule           – paginated list of coach's own lessons
  GET  /coach/earnings           – payout history + balance
  PATCH /coach/profile           – update bio / pricing (see coaches/router.py)
  PUT   /coach/availability      – set weekly slots   (see coaches/router.py)
"""

from __future__ import annotations

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Query

from app.core.roles import CoachUser
from app.domains.coaches.dependencies import CoachServiceDependency
from app.domains.coaches.schemas import AvailabilityResponse, CoachProfilePublic
from app.domains.dashboard.schemas import (
    CoachDashboardResponse,
    EarningsHistoryResponse,
    ScheduleResponse,
)
from app.domains.dashboard.service import CoachDashboardService
from app.domains.payments.dependencies import PaymentServiceDependency

router = APIRouter(prefix="/coach", tags=["dashboard"])


def _dashboard_service(
    payment_service: PaymentServiceDependency,
    coach_service: CoachServiceDependency,
) -> CoachDashboardService:
    return CoachDashboardService(payment_service, coach_service)


@router.get("/dashboard", response_model=CoachDashboardResponse)
async def get_dashboard(
    user: CoachUser,
    payment_service: PaymentServiceDependency,
    coach_service: CoachServiceDependency,
) -> CoachDashboardResponse:
    svc = _dashboard_service(payment_service, coach_service)
    return await svc.get_dashboard(user)


@router.get("/schedule", response_model=ScheduleResponse)
async def get_schedule(
    user: CoachUser,
    payment_service: PaymentServiceDependency,
    coach_service: CoachServiceDependency,
    limit: Annotated[int, Query(ge=1, le=50)] = 20,
    cursor: str | None = None,
) -> ScheduleResponse:
    svc = _dashboard_service(payment_service, coach_service)
    return await svc.get_schedule(user, limit=limit, cursor=cursor)


@router.get("/earnings", response_model=EarningsHistoryResponse)
async def get_earnings(
    user: CoachUser,
    payment_service: PaymentServiceDependency,
    coach_service: CoachServiceDependency,
    limit: Annotated[int, Query(ge=1, le=50)] = 20,
    cursor: str | None = None,
) -> EarningsHistoryResponse:
    svc = _dashboard_service(payment_service, coach_service)
    return await svc.get_earnings(user, limit=limit, cursor=cursor)
