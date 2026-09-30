from typing import Annotated

from fastapi import Depends, Request

from app.core.dependencies import AppSettings, DatabaseSession
from app.domains.auth.identity import IdentityProvider, create_identity_provider
from app.domains.auth.service import AuthService
from app.redis.dependencies import RedisClient


def get_identity_provider(request: Request, settings: AppSettings) -> IdentityProvider:
    cached = getattr(request.app.state, "identity_provider", None)
    if cached is not None:
        return cached
    provider = create_identity_provider(settings)
    request.app.state.identity_provider = provider
    return provider


def get_auth_service(
    session: DatabaseSession,
    redis: RedisClient,
    settings: AppSettings,
    identity: Annotated[IdentityProvider, Depends(get_identity_provider)],
) -> AuthService:
    return AuthService(session, redis, settings, identity)


AuthServiceDependency = Annotated[AuthService, Depends(get_auth_service)]
