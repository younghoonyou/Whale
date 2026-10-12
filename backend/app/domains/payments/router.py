from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Header, Query, Request, Response, status
from stripe import SignatureVerificationError

from app.core.auth import AdminUser
from app.core.exceptions import AppError
from app.core.roles import CoachUser, LearnerUser
from app.domains.payments.dependencies import PaymentServiceDependency
from app.domains.payments.schemas import (
    AttendanceConfirmRequest,
    AttendanceRead,
    BookingListResponse,
    BookingRead,
    CancellationRead,
    ConnectAccountRead,
    DisputeResolutionRequest,
    LessonCreate,
    LessonRead,
    LessonUpdate,
    NoShowReportRequest,
    OnboardingLinkRead,
    ParticipantRead,
    PaymentIntentRead,
    PaymentRead,
    ReceiptRead,
    RescheduleRequest,
)
from app.domains.users.models import CoachStatus, User

router = APIRouter()


# ---------------------------------------------------------------------------
# Booking list (learner)
# ---------------------------------------------------------------------------


@router.get(
    "/bookings",
    response_model=list[BookingRead],
    tags=["bookings"],
)
async def list_bookings(
    user: LearnerUser,
    service: PaymentServiceDependency,
    status_filter: str | None = None,
    limit: Annotated[int, Query(ge=1, le=50)] = 20,
    cursor: str | None = None,
) -> list[BookingRead]:
    return await service.list_bookings(user, status_filter=status_filter, limit=limit, cursor=cursor)


def _require_coach(user: User) -> None:
    if user.coach_status not in (CoachStatus.UNDER_REVIEW, CoachStatus.VERIFIED):
        raise AppError(
            code="COACH_REQUIRED",
            message="A coach profile is required for this action.",
            status_code=status.HTTP_403_FORBIDDEN,
        )


@router.post(
    "/payments/connect/accounts",
    response_model=ConnectAccountRead,
    tags=["payments"],
)
async def create_connect_account(
    user: CoachUser,
    service: PaymentServiceDependency,
) -> ConnectAccountRead:
    _require_coach(user)
    return await service.create_connect_account(user)


@router.post(
    "/payments/connect/onboarding-link",
    response_model=OnboardingLinkRead,
    tags=["payments"],
)
async def create_onboarding_link(
    user: CoachUser,
    service: PaymentServiceDependency,
) -> OnboardingLinkRead:
    _require_coach(user)
    return OnboardingLinkRead(url=await service.create_onboarding_link(user))


@router.get(
    "/payments/connect/status",
    response_model=ConnectAccountRead,
    tags=["payments"],
)
async def get_connect_status(
    user: CoachUser,
    service: PaymentServiceDependency,
) -> ConnectAccountRead:
    _require_coach(user)
    return await service.get_connect_status(user)


@router.post(
    "/lessons",
    response_model=LessonRead,
    status_code=status.HTTP_201_CREATED,
    tags=["lessons"],
)
async def create_lesson(
    payload: LessonCreate,
    user: CoachUser,
    service: PaymentServiceDependency,
) -> LessonRead:
    lesson = await service.create_lesson(user, payload)
    return LessonRead.model_validate(lesson)


@router.patch("/lessons/{lesson_id}", response_model=LessonRead, tags=["lessons"])
async def update_lesson(
    lesson_id: UUID,
    payload: LessonUpdate,
    user: CoachUser,
    service: PaymentServiceDependency,
) -> LessonRead:
    lesson = await service.update_lesson(user, lesson_id, payload)
    return LessonRead.model_validate(lesson)


@router.post(
    "/lessons/{lesson_id}/cancel",
    status_code=status.HTTP_204_NO_CONTENT,
    tags=["lessons"],
)
async def cancel_lesson(
    lesson_id: UUID,
    user: CoachUser,
    service: PaymentServiceDependency,
) -> Response:
    await service.cancel_lesson(user, lesson_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/lessons/{lesson_id}/bookings",
    response_model=BookingRead,
    status_code=status.HTTP_201_CREATED,
    tags=["bookings"],
)
async def create_booking(
    lesson_id: UUID,
    user: LearnerUser,
    service: PaymentServiceDependency,
) -> BookingRead:
    booking = await service.create_booking(user, lesson_id)
    return BookingRead.model_validate(booking)


@router.get(
    "/lessons/{lesson_id}/participants",
    response_model=list[ParticipantRead],
    tags=["bookings"],
)
async def list_participants(
    lesson_id: UUID,
    user: LearnerUser,
    service: PaymentServiceDependency,
) -> list[ParticipantRead]:
    return await service.list_participants(user, lesson_id)


@router.get("/bookings/{booking_id}", response_model=BookingRead, tags=["bookings"])
async def get_booking(
    booking_id: UUID,
    user: LearnerUser,
    service: PaymentServiceDependency,
) -> BookingRead:
    booking = await service.get_booking(user, booking_id)
    return BookingRead.model_validate(booking)


@router.post(
    "/bookings/{booking_id}/payment-intent",
    response_model=PaymentIntentRead,
    tags=["payments"],
)
async def create_payment_intent(
    booking_id: UUID,
    user: LearnerUser,
    service: PaymentServiceDependency,
) -> PaymentIntentRead:
    return await service.create_payment_intent(user, booking_id)


@router.get(
    "/bookings/{booking_id}/payment",
    response_model=PaymentRead,
    tags=["payments"],
)
async def get_payment(
    booking_id: UUID,
    user: LearnerUser,
    service: PaymentServiceDependency,
) -> PaymentRead:
    return await service.get_payment(user, booking_id)


@router.post(
    "/bookings/{booking_id}/cancel",
    response_model=CancellationRead,
    tags=["bookings"],
)
async def cancel_booking(
    booking_id: UUID,
    user: LearnerUser,
    service: PaymentServiceDependency,
) -> CancellationRead:
    return await service.cancel_booking(user, booking_id)


@router.post(
    "/bookings/{booking_id}/attendance/confirm",
    response_model=AttendanceRead,
    tags=["attendance"],
)
async def confirm_attendance(
    booking_id: UUID,
    payload: AttendanceConfirmRequest,
    user: LearnerUser,
    service: PaymentServiceDependency,
) -> AttendanceRead:
    del payload
    return await service.confirm_attendance(user, booking_id)


@router.post(
    "/bookings/{booking_id}/attendance/report-no-show",
    response_model=AttendanceRead,
    tags=["attendance"],
)
async def report_no_show(
    booking_id: UUID,
    payload: NoShowReportRequest,
    user: LearnerUser,
    service: PaymentServiceDependency,
) -> AttendanceRead:
    return await service.report_no_show(user, booking_id, payload)


@router.post(
    "/admin/bookings/{booking_id}/resolve-dispute",
    response_model=BookingRead,
    tags=["admin"],
)
async def resolve_dispute(
    booking_id: UUID,
    payload: DisputeResolutionRequest,
    admin: AdminUser,
    service: PaymentServiceDependency,
) -> BookingRead:
    return await service.resolve_dispute(admin, booking_id, payload)


@router.post("/webhooks/stripe", tags=["webhooks"])
async def stripe_webhook(
    request: Request,
    service: PaymentServiceDependency,
    stripe_signature: Annotated[str | None, Header(alias="Stripe-Signature")] = None,
) -> dict[str, str]:
    if stripe_signature is None:
        raise AppError(
            code="STRIPE_SIGNATURE_REQUIRED",
            message="Stripe-Signature is required.",
            status_code=status.HTTP_400_BAD_REQUEST,
        )
    payload = await request.body()
    try:
        created = await service.persist_webhook(
            payload=payload,
            signature=stripe_signature,
        )
    except SignatureVerificationError as exc:
        raise AppError(
            code="INVALID_STRIPE_SIGNATURE",
            message="The Stripe webhook signature is invalid.",
            status_code=status.HTTP_400_BAD_REQUEST,
        ) from exc
    except RuntimeError as exc:
        raise AppError(
            code="PAYMENTS_UNAVAILABLE",
            message="Payments are temporarily unavailable.",
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        ) from exc
    return {"status": "accepted" if created else "duplicate"}


# ---------------------------------------------------------------------------
# Reschedule booking (learner)
# ---------------------------------------------------------------------------


@router.patch(
    "/bookings/{booking_id}/reschedule",
    response_model=BookingRead,
    tags=["bookings"],
)
async def reschedule_booking(
    booking_id: UUID,
    payload: RescheduleRequest,
    user: LearnerUser,
    service: PaymentServiceDependency,
) -> BookingRead:
    return await service.reschedule_booking(user, booking_id, payload)


# ---------------------------------------------------------------------------
# Receipt
# ---------------------------------------------------------------------------


@router.get(
    "/bookings/{booking_id}/receipt",
    response_model=ReceiptRead,
    tags=["payments"],
)
async def get_receipt(
    booking_id: UUID,
    user: LearnerUser,
    service: PaymentServiceDependency,
) -> ReceiptRead:
    return await service.get_receipt(user, booking_id)
