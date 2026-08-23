from collections.abc import AsyncIterator

from httpx import AsyncClient

from app.db.session import get_db_session
from app.redis.dependencies import get_redis_client


class HealthyDatabase:
    async def execute(self, _statement: object) -> object:
        return object()


class HealthyRedis:
    async def ping(self) -> bool:
        return True


class UnavailableRedis:
    async def ping(self) -> bool:
        raise ConnectionError("Redis unavailable")


async def test_liveness_includes_request_id(client: AsyncClient) -> None:
    response = await client.get(
        "/livez",
        headers={"X-Request-ID": "mobile-request-123"},
    )

    assert response.status_code == 200
    assert response.json() == {"status": "live"}
    assert response.headers["X-Request-ID"] == "mobile-request-123"


async def test_readiness_checks_postgres_and_redis(
    test_app,
    client: AsyncClient,
) -> None:
    async def override_database() -> AsyncIterator[HealthyDatabase]:
        yield HealthyDatabase()

    test_app.dependency_overrides[get_db_session] = override_database
    test_app.dependency_overrides[get_redis_client] = lambda: HealthyRedis()

    response = await client.get("/readyz")

    assert response.status_code == 200
    assert response.json() == {
        "status": "ready",
        "postgres": "ok",
        "redis": "ok",
    }


async def test_readiness_hides_dependency_errors(
    test_app,
    client: AsyncClient,
) -> None:
    async def override_database() -> AsyncIterator[HealthyDatabase]:
        yield HealthyDatabase()

    test_app.dependency_overrides[get_db_session] = override_database
    test_app.dependency_overrides[get_redis_client] = lambda: UnavailableRedis()

    response = await client.get("/readyz")

    assert response.status_code == 503
    assert response.json()["error"]["code"] == "SERVICE_UNAVAILABLE"
    assert response.json()["error"]["details"] == {
        "postgres": "ok",
        "redis": "unavailable",
    }
    assert "Redis unavailable" not in response.text
