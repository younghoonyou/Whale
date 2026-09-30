from sqlalchemy import CheckConstraint, ForeignKeyConstraint, UniqueConstraint

from app.db import models as registered_models
from app.domains.lessons.models import Lesson, LessonParticipant, LessonState
from app.domains.ratings.models import Rating


def _constraint_names(table, constraint_type: type) -> set[str | None]:
    return {
        constraint.name
        for constraint in table.constraints
        if isinstance(constraint, constraint_type)
    }


def test_lesson_schema_enforces_time_price_capacity_and_state() -> None:
    table = Lesson.__table__

    assert registered_models.Lesson is Lesson
    assert table.c.starts_at.type.timezone is True
    assert table.c.ends_at.type.timezone is True
    assert table.c.state.type.enums == [state.value for state in LessonState]
    assert {
        "ck_lessons_lesson_end_after_start",
        "ck_lessons_lesson_price_nonnegative",
        "ck_lessons_lesson_type_capacity",
        "ck_lessons_lesson_currency_iso_code",
    } <= _constraint_names(table, CheckConstraint)


def test_participants_are_normalized_and_can_have_zero_one_or_many_rows() -> None:
    table = LessonParticipant.__table__

    assert list(table.primary_key.columns.keys()) == ["lesson_id", "user_id"]
    assert table.c.review_skipped_at.nullable is True
    assert table.c.review_skipped_at.type.timezone is True


def test_rating_requires_eligible_participant_and_is_unique_per_lesson() -> None:
    table = Rating.__table__

    assert {
        "ck_ratings_rating_between_one_and_five",
        "ck_ratings_rating_comment_length",
        "ck_ratings_rating_reviewer_not_coach",
    } <= _constraint_names(table, CheckConstraint)
    assert "uq_ratings_lesson_reviewer" in _constraint_names(
        table,
        UniqueConstraint,
    )
    foreign_keys = {
        constraint.name: tuple(constraint.column_keys)
        for constraint in table.constraints
        if isinstance(constraint, ForeignKeyConstraint)
    }
    assert foreign_keys["fk_ratings_lesson_coach_lessons"] == (
        "lesson_id",
        "coach_id",
    )
    assert foreign_keys["fk_ratings_lesson_reviewer_participants"] == (
        "lesson_id",
        "reviewer_id",
    )
