from collections.abc import AsyncIterator

import pytest
from httpx import ASGITransport, AsyncClient

from app.core.config import Settings
from app.main import create_app


@pytest.fixture
def test_app():
    return create_app(
        Settings(
            app_env="test",
            database_url="postgresql+asyncpg://whale:whale@localhost:5432/whale_test",
            redis_url="redis://localhost:6379/15",
        )
    )


@pytest.fixture
async def client(test_app) -> AsyncIterator[AsyncClient]:
    transport = ASGITransport(app=test_app)
    async with AsyncClient(
        transport=transport,
        base_url="http://test",
    ) as async_client:
        yield async_client
