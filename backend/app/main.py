from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.api.health import router as health_router
from app.api.v1.router import router as api_v1_router
from app.api.webhooks import router as webhook_router
from app.core.config import Settings, get_settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import configure_logging
from app.core.middleware import RequestContextMiddleware
from app.core.security_middleware import (
    AuthenticationMiddleware,
    AuthorizationMiddleware,
    RateLimitMiddleware,
)
from app.db.session import close_database
from app.domains.auth.identity import create_identity_provider
from app.domains.payments.stripe_gateway import StripeGateway
from app.domains.proximity.router import ws_router
from app.redis.client import close_redis_client, create_redis_client


def create_app(settings: Settings | None = None) -> FastAPI:
    resolved_settings = settings or get_settings()
    configure_logging(resolved_settings)

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        try:
            yield
        finally:
            await close_redis_client(app.state.redis)
            await close_database()

    expose_docs = resolved_settings.app_env != "production"
    app = FastAPI(
        title=resolved_settings.app_name,
        version="0.1.0",
        description=("Backend API for Whale, a local sports coaching marketplace."),
        debug=resolved_settings.debug,
        docs_url="/docs" if expose_docs else None,
        redoc_url="/redoc" if expose_docs else None,
        openapi_url="/openapi.json" if expose_docs else None,
        lifespan=lifespan,
    )
    app.state.settings = resolved_settings
    app.state.redis = create_redis_client(resolved_settings)
    app.state.identity_provider = create_identity_provider(resolved_settings)
    app.state.stripe_gateway = (
        StripeGateway(resolved_settings)
        if resolved_settings.stripe_secret_key is not None
        else None
    )
    app.add_middleware(AuthorizationMiddleware)
    app.add_middleware(RateLimitMiddleware)
    app.add_middleware(AuthenticationMiddleware)
    app.add_middleware(RequestContextMiddleware)
    register_exception_handlers(app)
    app.include_router(health_router)
    app.include_router(webhook_router)
    app.include_router(ws_router)  # WebSocket proximity (no /api/v1 prefix)
    app.include_router(api_v1_router, prefix=resolved_settings.api_v1_prefix)
    return app


app = create_app()
