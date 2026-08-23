from types import SimpleNamespace

import pytest
from starlette.requests import Request

from app.db import session as session_module
from app.redis.dependencies import get_redis_client


class FakeSession:
    def __init__(self) -> None:
        self.rolled_back = False
        self.closed = False

    async def rollback(self) -> None:
        self.rolled_back = True


class FakeSessionContext:
    def __init__(self, session: FakeSession) -> None:
        self.session = session

    async def __aenter__(self) -> FakeSession:
        return self.session

    async def __aexit__(self, *_args: object) -> None:
        self.session.closed = True


async def test_database_dependency_rolls_back_and_closes_on_error(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    session = FakeSession()
    monkeypatch.setattr(
        session_module,
        "session_factory",
        lambda: FakeSessionContext(session),
    )
    dependency = session_module.get_db_session()
    assert await anext(dependency) is session

    with pytest.raises(RuntimeError):
        await dependency.athrow(RuntimeError("test failure"))

    assert session.rolled_back is True
    assert session.closed is True


def test_redis_dependency_reuses_application_client() -> None:
    redis = object()
    app = SimpleNamespace(state=SimpleNamespace(redis=redis))
    request = Request({"type": "http", "app": app})

    assert get_redis_client(request) is redis
