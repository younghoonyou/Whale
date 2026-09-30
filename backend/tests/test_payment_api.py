from uuid import uuid4

from httpx import AsyncClient

from app.core.auth import get_current_user
from app.core.sessions import create_session
from app.domains.users.models import User, UserRole


async def test_booking_requires_authentication(client: AsyncClient) -> None:
    response = await client.post(f"/api/v1/lessons/{uuid4()}/bookings")

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "AUTHENTICATION_REQUIRED"


async def test_admin_dispute_resolution_rejects_non_admin(
    test_app,
    client: AsyncClient,
) -> None:
    learner = User(
        id=uuid4(),
        email="learner@example.com",
        first_name="Lee",
        last_name="Ner",
        role=UserRole.LEARNER,
        is_admin=False,
    )

    async def override_user() -> User:
        return learner

    token = await create_session(
        test_app.state.redis,
        test_app.state.settings,
        user_id=learner.id,
    )
    test_app.dependency_overrides[get_current_user] = override_user
    response = await client.post(
        f"/api/v1/admin/bookings/{uuid4()}/resolve-dispute",
        json={"decision": "completed", "rationale": "ok", "evidence": {}},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403
    assert response.json()["error"]["code"] == "ADMIN_REQUIRED"


async def test_stripe_webhook_requires_signature(client: AsyncClient) -> None:
    response = await client.post("/webhooks/stripe", content=b"{}")

    assert response.status_code == 400
    assert response.json()["error"]["code"] == "STRIPE_SIGNATURE_REQUIRED"


async def test_stripe_webhook_is_unavailable_without_gateway(
    test_app,
    client: AsyncClient,
) -> None:
    test_app.state.stripe_gateway = None

    response = await client.post(
        "/webhooks/stripe",
        content=b"{}",
        headers={"Stripe-Signature": "t=1,v1=valid"},
    )

    assert response.status_code == 503
    assert response.json()["error"]["code"] == "PAYMENTS_UNAVAILABLE"
