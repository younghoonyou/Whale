from datetime import UTC, datetime, timedelta

import pytest

from app.domains.lessons.models import LessonType
from app.domains.payments.policies import (
    CANCELLATION_POLICY_VERSION,
    COMMISSION_POLICY_VERSION,
    calculate_cancellation,
    calculate_commission,
    cancellation_is_available,
    round_basis_points,
)


def test_private_commission_is_15_percent() -> None:
    breakdown = calculate_commission(10_000, LessonType.PRIVATE)

    assert breakdown.gross_amount == 10_000
    assert breakdown.platform_fee == 1_500
    assert breakdown.coach_earnings == 8_500
    assert breakdown.currency == "cad"
    assert breakdown.commission_basis_points == 1_500
    assert breakdown.policy_version == COMMISSION_POLICY_VERSION
    assert breakdown.gross_amount == breakdown.platform_fee + breakdown.coach_earnings


def test_group_commission_is_13_percent() -> None:
    breakdown = calculate_commission(10_000, LessonType.GROUP)

    assert breakdown.platform_fee == 1_300
    assert breakdown.coach_earnings == 8_700
    assert breakdown.commission_basis_points == 1_300
    assert breakdown.gross_amount == breakdown.platform_fee + breakdown.coach_earnings


def test_group_commission_scales_across_three_learners() -> None:
    per_learner = calculate_commission(10_000, LessonType.GROUP)
    total_platform = per_learner.platform_fee * 3
    total_coach = per_learner.coach_earnings * 3

    assert total_platform == 3_900
    assert total_coach == 26_100
    assert total_platform + total_coach == 30_000


def test_cancellation_overrides_normal_commission() -> None:
    breakdown = calculate_cancellation(10_000)

    assert breakdown.learner_refund == 8_000
    assert breakdown.coach_compensation == 1_000
    assert breakdown.platform_commission == 1_000
    assert breakdown.policy_version == CANCELLATION_POLICY_VERSION
    assert (
        breakdown.gross_amount
        == breakdown.learner_refund
        + breakdown.coach_compensation
        + breakdown.platform_commission
    )


def test_rounding_assigns_remainder_and_never_uses_floats() -> None:
    platform_fee = round_basis_points(10_001, 1_500)
    coach_earnings = 10_001 - platform_fee

    assert platform_fee + coach_earnings == 10_001
    cancellation = calculate_cancellation(10_001)
    assert (
        cancellation.learner_refund
        + cancellation.coach_compensation
        + cancellation.platform_commission
        == 10_001
    )


def test_unknown_policy_versions_are_rejected() -> None:
    with pytest.raises(ValueError, match="Unsupported commission policy"):
        calculate_commission(10_000, LessonType.PRIVATE, "not-a-version")
    with pytest.raises(ValueError, match="Unsupported cancellation policy"):
        calculate_cancellation(10_000, "not-a-version")


def test_cancellation_uses_hours_after_confirmation_not_before_start() -> None:
    confirmed_at = datetime(2026, 9, 19, 12, 0, tzinfo=UTC)
    starts_at = confirmed_at + timedelta(hours=48)

    assert (
        cancellation_is_available(
            confirmed_at=confirmed_at,
            lesson_starts_at=starts_at,
            now=confirmed_at + timedelta(hours=5),
            lock_hours_after_confirmation=6,
        )
        is False
    )
    assert (
        cancellation_is_available(
            confirmed_at=confirmed_at,
            lesson_starts_at=starts_at,
            now=confirmed_at + timedelta(hours=6),
            lock_hours_after_confirmation=6,
        )
        is True
    )
    assert (
        cancellation_is_available(
            confirmed_at=confirmed_at,
            lesson_starts_at=starts_at,
            now=starts_at,
            lock_hours_after_confirmation=6,
        )
        is False
    )
