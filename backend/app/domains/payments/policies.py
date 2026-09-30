from dataclasses import dataclass
from datetime import datetime, timedelta

from app.domains.lessons.models import LessonType

MIN_GROUP_PARTICIPANTS = 2
COMMISSION_POLICY_VERSION = "2026-09-19"
CANCELLATION_POLICY_VERSION = "2026-09-19-confirmation-plus-6h"

PRIVATE_COMMISSION_BASIS_POINTS = 1500
GROUP_COMMISSION_BASIS_POINTS = 1300
CANCELLATION_REFUND_BASIS_POINTS = 8000
CANCELLATION_COACH_BASIS_POINTS = 1000


@dataclass(frozen=True, slots=True)
class CommissionBreakdown:
    gross_amount: int
    platform_fee: int
    coach_earnings: int
    currency: str
    commission_basis_points: int
    policy_version: str


@dataclass(frozen=True, slots=True)
class CancellationBreakdown:
    gross_amount: int
    learner_refund: int
    coach_compensation: int
    platform_commission: int
    currency: str
    policy_version: str


def round_basis_points(amount: int, basis_points: int) -> int:
    if amount < 0:
        raise ValueError("amount must be nonnegative")
    if not 0 <= basis_points <= 10_000:
        raise ValueError("basis_points must be between 0 and 10000")
    return (amount * basis_points + 5_000) // 10_000


def calculate_commission(
    amount_cents: int,
    lesson_type: LessonType,
    policy_version: str = COMMISSION_POLICY_VERSION,
    *,
    currency: str = "cad",
) -> CommissionBreakdown:
    if amount_cents <= 0:
        raise ValueError("amount_cents must be positive")
    if policy_version != COMMISSION_POLICY_VERSION:
        raise ValueError(f"Unsupported commission policy: {policy_version}")

    commission_basis_points = {
        LessonType.PRIVATE: PRIVATE_COMMISSION_BASIS_POINTS,
        LessonType.GROUP: GROUP_COMMISSION_BASIS_POINTS,
    }[lesson_type]
    platform_fee = round_basis_points(amount_cents, commission_basis_points)
    coach_earnings = amount_cents - platform_fee
    return CommissionBreakdown(
        gross_amount=amount_cents,
        platform_fee=platform_fee,
        coach_earnings=coach_earnings,
        currency=currency.lower(),
        commission_basis_points=commission_basis_points,
        policy_version=policy_version,
    )


def calculate_cancellation(
    amount_cents: int,
    policy_version: str = CANCELLATION_POLICY_VERSION,
    *,
    currency: str = "cad",
) -> CancellationBreakdown:
    if amount_cents <= 0:
        raise ValueError("amount_cents must be positive")
    if policy_version != CANCELLATION_POLICY_VERSION:
        raise ValueError(f"Unsupported cancellation policy: {policy_version}")

    learner_refund = round_basis_points(
        amount_cents,
        CANCELLATION_REFUND_BASIS_POINTS,
    )
    coach_compensation = round_basis_points(
        amount_cents,
        CANCELLATION_COACH_BASIS_POINTS,
    )
    platform_commission = amount_cents - learner_refund - coach_compensation
    return CancellationBreakdown(
        gross_amount=amount_cents,
        learner_refund=learner_refund,
        coach_compensation=coach_compensation,
        platform_commission=platform_commission,
        currency=currency.lower(),
        policy_version=policy_version,
    )


def cancellation_is_available(
    *,
    confirmed_at: datetime,
    lesson_starts_at: datetime,
    now: datetime,
    lock_hours_after_confirmation: int,
) -> bool:
    """The provisional v1 rule is measured after confirmation, not before start."""
    if now >= lesson_starts_at:
        return False
    return now >= confirmed_at + timedelta(hours=lock_hours_after_confirmation)
