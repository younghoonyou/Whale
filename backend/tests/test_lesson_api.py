from datetime import UTC, datetime, timedelta
from uuid import uuid4

from httpx import AsyncClient

from app.core.auth import get_current_user
from app.core.sessions import create_session
from app.domains.lessons.dependencies import get_lesson_service
from app.domains.lessons.models import Lesson, LessonState, LessonType
from app.domains.lessons.schemas import LessonListResponse, LessonSummary
from app.domains.users.models import User, UserRole


class FakeLessonService:
    def __init__(self, lessons: list[LessonSummary]) -> None:
        self.lessons = lessons

    async def list_lessons(self, user: User, **kwargs: object) -> LessonListResponse:
        del user
        limit = int(kwargs["limit"])
        return LessonListResponse(
            items=self.lessons[:limit],
            next_cursor="next" if len(self.lessons) > limit else None,
            has_more=len(self.lessons) > limit,
            limit=limit,
        )

    async def get_lesson(self, lesson_id: object) -> Lesson:
        del lesson_id
        now = datetime.now(UTC)
        return Lesson(
            id=uuid4(),
            coach_id=uuid4(),
            lesson_type=LessonType.PRIVATE,
            title="Serve clinic",
            description="",
            location="Burnaby",
            price_amount_minor=4500,
            currency="CAD",
            min_participants=1,
            max_participants=1,
            starts_at=now + timedelta(days=1),
            ends_at=now + timedelta(days=1, hours=1),
            booking_cutoff_at=now + timedelta(hours=12),
            state=LessonState.SCHEDULED,
        )


def _user(*, role: UserRole) -> User:
    return User(
        id=uuid4(),
        email=f"{role.value}@example.com",
        first_name="Test",
        last_name="User",
        role=role,
    )


async def _authenticate(test_app, user: User) -> str:
    async def override_user() -> User:
        return user

    test_app.dependency_overrides[get_current_user] = override_user
    return await create_session(
        test_app.state.redis,
        test_app.state.settings,
        user_id=user.id,
    )


async def test_lesson_list_requires_authentication(client: AsyncClient) -> None:
    response = await client.get("/api/v1/lessons")
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "AUTHENTICATION_REQUIRED"


async def test_learner_can_list_booked_lessons_with_pagination(
    test_app,
    client: AsyncClient,
) -> None:
    now = datetime.now(UTC)
    items = [
        LessonSummary(
            id=uuid4(),
            coach_id=uuid4(),
            lesson_type=LessonType.PRIVATE,
            title=f"Lesson {index}",
            description="",
            location="Burnaby",
            price_amount_minor=4500,
            currency="CAD",
            min_participants=1,
            max_participants=1,
            starts_at=now + timedelta(days=index),
            ends_at=now + timedelta(days=index, hours=1),
            booking_cutoff_at=now + timedelta(hours=12),
            group_finalization_at=None,
            group_finalized_at=None,
            state=LessonState.SCHEDULED,
            created_at=now,
            updated_at=now,
        )
        for index in range(3)
    ]
    test_app.dependency_overrides[get_lesson_service] = lambda: FakeLessonService(items)
    token = await _authenticate(test_app, _user(role=UserRole.LEARNER))

    response = await client.get(
        "/api/v1/lessons",
        params={"scope": "booked", "limit": 2},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    body = response.json()
    assert body["has_more"] is True
    assert body["next_cursor"] == "next"
    assert len(body["items"]) == 2


async def test_learner_cannot_list_created_lessons(
    test_app,
    client: AsyncClient,
) -> None:
    token = await _authenticate(test_app, _user(role=UserRole.LEARNER))

    response = await client.get(
        "/api/v1/lessons",
        params={"scope": "created"},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403
    assert response.json()["error"]["code"] == "INSUFFICIENT_ROLE"


async def test_coach_can_use_learner_lesson_list(
    test_app,
    client: AsyncClient,
) -> None:
    test_app.dependency_overrides[get_lesson_service] = lambda: FakeLessonService([])
    token = await _authenticate(test_app, _user(role=UserRole.COACH))

    response = await client.get(
        "/api/v1/lessons",
        params={"scope": "booked"},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert response.json()["items"] == []
    assert response.json()["has_more"] is False
