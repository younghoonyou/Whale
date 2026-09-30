from httpx import AsyncClient

from app.redis.dependencies import get_redis_client
from tests.fakes import InMemoryRedis


async def test_auth_endpoint_is_rate_limited(test_app, client: AsyncClient) -> None:
    redis = InMemoryRedis()
    test_app.state.redis = redis
    test_app.dependency_overrides[get_redis_client] = lambda: redis
    test_app.state.settings.auth_rate_limit_requests = 2
    test_app.state.settings.auth_rate_limit_window_seconds = 60

    payload = {"email": "nobody@whale.dev", "password": "wrong"}
    first = await client.post("/api/v1/auth/login", json=payload)
    second = await client.post("/api/v1/auth/login", json=payload)
    third = await client.post("/api/v1/auth/login", json=payload)

    assert first.status_code == 401
    assert second.status_code == 401
    assert third.status_code == 429
    assert third.json()["error"]["code"] == "RATE_LIMIT_EXCEEDED"
    assert third.headers["Retry-After"]
    assert third.headers["X-RateLimit-Remaining"] == "0"


async def test_rate_limit_headers_are_returned_for_api_meta(
    client: AsyncClient,
) -> None:
    response = await client.get("/api/v1")

    assert response.status_code == 200
    assert response.headers["X-RateLimit-Limit"]
    assert "X-RateLimit-Remaining" in response.headers
