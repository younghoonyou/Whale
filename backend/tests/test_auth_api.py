from datetime import UTC, datetime
from hashlib import sha256
from uuid import uuid4

from httpx import AsyncClient

from app.core.auth import get_current_user
from app.core.sessions import create_session
from app.domains.auth.identity import MockIdentityProvider
from app.domains.users.models import CoachStatus, User, UserRole


def _user(**overrides: object) -> User:
    now = datetime.now(UTC)
    values = {
        "id": uuid4(),
        "email": "learner@example.com",
        "first_name": "Alex",
        "last_name": "Learner",
        "role": UserRole.LEARNER,
        "coach_status": CoachStatus.NOT_APPLIED,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    values.update(overrides)
    return User(**values)


class FakeUserService:
    def __init__(self, user: User) -> None:
        self.user = user

    async def get_or_create_from_identity(self, **_kwargs: object) -> User:
        return self.user


async def test_password_login_issues_opaque_session(
    test_app,
    client: AsyncClient,
    monkeypatch,
) -> None:
    settings = test_app.state.settings
    user = _user(
        email=settings.auth_mock_learner_email,
        first_name="Alex",
        last_name="Learner",
        role=UserRole.LEARNER,
    )
    monkeypatch.setattr(
        "app.domains.auth.service.UserService",
        lambda _session: FakeUserService(user),
    )

    response = await client.post(
        "/api/v1/auth/login",
        json={
            "email": settings.auth_mock_learner_email,
            "password": settings.auth_mock_learner_password.get_secret_value(),
        },
    )

    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"
    assert body["user"]["email"] == settings.auth_mock_learner_email
    assert body["user"]["role"] == "learner"
    assert "token" in body
    digest = sha256(body["token"].encode()).hexdigest()
    stored = await test_app.state.redis.get(f"{settings.session_key_prefix}{digest}")
    assert stored is not None


async def test_password_login_rejects_unknown_credentials(client: AsyncClient) -> None:
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": "nobody@whale.dev", "password": "wrong"},
    )

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "INVALID_CREDENTIALS"


async def test_social_login_accepts_mock_google_token(
    test_app,
    client: AsyncClient,
    monkeypatch,
) -> None:
    settings = test_app.state.settings
    user = _user(
        email=settings.auth_mock_learner_email,
        first_name="Alex",
        last_name="Learner",
        role=UserRole.LEARNER,
    )
    monkeypatch.setattr(
        "app.domains.auth.service.UserService",
        lambda _session: FakeUserService(user),
    )

    response = await client.post(
        "/api/v1/auth/social",
        json={
            "provider": "google",
            "identity_token": f"mock:google:{settings.auth_mock_learner_email}",
        },
    )

    assert response.status_code == 200
    assert response.json()["user"]["role"] == "learner"


async def test_logout_revokes_session(test_app, client: AsyncClient) -> None:
    user = _user(
        email="learner@example.com",
        first_name="Lee",
        last_name="Ner",
        role=UserRole.LEARNER,
    )

    async def override_user() -> User:
        return user

    token = await create_session(
        test_app.state.redis,
        test_app.state.settings,
        user_id=user.id,
    )
    test_app.dependency_overrides[get_current_user] = override_user

    response = await client.post(
        "/api/v1/auth/logout",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 204
    digest = sha256(token.encode()).hexdigest()
    assert (
        await test_app.state.redis.get(
            f"{test_app.state.settings.session_key_prefix}{digest}"
        )
        is None
    )


async def test_coach_can_read_session_profile(test_app, client: AsyncClient) -> None:
    user = _user(
        email="coach@example.com",
        first_name="Casey",
        last_name="Coach",
        role=UserRole.COACH,
        coach_status=CoachStatus.VERIFIED,
    )

    async def override_user() -> User:
        return user

    token = await create_session(
        test_app.state.redis,
        test_app.state.settings,
        user_id=user.id,
    )
    test_app.dependency_overrides[get_current_user] = override_user

    response = await client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert response.json()["role"] == "coach"


async def test_mock_provider_maps_apple_token_to_coach(test_app) -> None:
    provider = MockIdentityProvider(test_app.state.settings)
    identity = await provider.authenticate_social(
        "apple",
        f"mock:apple:{test_app.state.settings.auth_mock_coach_email}",
    )
    assert identity.role is UserRole.COACH
    assert identity.provider == "apple"
