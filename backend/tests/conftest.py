from collections.abc import AsyncIterator

import pytest
from httpx import ASGITransport, AsyncClient

from app.core.config import Settings
from app.db.session import get_db_session
from app.main import create_app
from app.redis.dependencies import get_redis_client
from tests.fakes import InMemoryRedis


class DummyDatabaseSession:
    async def get(self, *_args: object, **_kwargs: object) -> None:
        return None

    async def commit(self) -> None:
        return None

    async def rollback(self) -> None:
        return None

    async def execute(self, *_args: object, **_kwargs: object) -> None:
        raise RuntimeError("PostgreSQL is not used in this unit test")

    def begin(self) -> "DummyTransaction":
        return DummyTransaction()


class DummyTransaction:
    async def __aenter__(self) -> "DummyTransaction":
        return self

    async def __aexit__(self, *_args: object) -> None:
        return None


@pytest.fixture
def test_app():
    app = create_app(
        Settings(
            app_env="test",
            database_url="postgresql+asyncpg://whale:whale@localhost:5432/whale_test",
            redis_url="redis://localhost:6379/15",
            auth_provider="mock",
            rate_limit_requests=1000,
            auth_rate_limit_requests=1000,
        )
    )
    redis = InMemoryRedis()
    app.state.redis = redis

    async def override_db() -> AsyncIterator[DummyDatabaseSession]:
        yield DummyDatabaseSession()

    app.dependency_overrides[get_redis_client] = lambda: redis
    app.dependency_overrides[get_db_session] = override_db
    return app


@pytest.fixture
async def client(test_app) -> AsyncIterator[AsyncClient]:
    transport = ASGITransport(app=test_app)
    async with AsyncClient(
        transport=transport,
        base_url="http://test",
    ) as async_client:
        yield async_client
