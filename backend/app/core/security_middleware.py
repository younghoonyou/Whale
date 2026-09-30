from __future__ import annotations

import time

from fastapi import Request, status
from redis.asyncio import Redis
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.responses import JSONResponse, Response

from app.core.config import Settings
from app.core.exceptions import AppError, error_payload
from app.core.sessions import load_session
from app.utils.logger import bind_user_id, get_client_ip, get_logger, reset_user_id

logger = get_logger("whale.security")


def _api_prefix(settings: Settings) -> str:
    return settings.api_v1_prefix.rstrip("/")


def _is_api_path(settings: Settings, path: str) -> bool:
    prefix = _api_prefix(settings)
    return path == prefix or path.startswith(f"{prefix}/")


def _is_public_path(settings: Settings, method: str, path: str) -> bool:
    prefix = _api_prefix(settings)
    if path in {"/livez", "/readyz", "/docs", "/redoc", "/openapi.json"}:
        return True
    if path.startswith("/webhooks/") or path.endswith("/webhooks/stripe"):
        return True
    if method == "GET" and path in {prefix, f"{prefix}/"}:
        return True
    if method == "POST" and path in {
        f"{prefix}/auth/login",
        f"{prefix}/auth/social",
    }:
        return True
    return False


def _is_auth_path(settings: Settings, path: str) -> bool:
    return path.startswith(f"{_api_prefix(settings)}/auth/")


def _extract_bearer_token(request: Request) -> str | None:
    header = request.headers.get("Authorization", "")
    scheme, _, credential = header.partition(" ")
    if scheme.casefold() != "bearer" or not credential.strip():
        return None
    return credential.strip()


class AuthenticationMiddleware(BaseHTTPMiddleware):
    """Hydrate the opaque session principal onto the request."""

    async def dispatch(
        self,
        request: Request,
        call_next: RequestResponseEndpoint,
    ) -> Response:
        settings: Settings = request.app.state.settings
        request.state.session_token = None
        request.state.session_user_id = None
        token = _extract_bearer_token(request)
        user_token = bind_user_id(None)
        if token is None:
            try:
                return await call_next(request)
            finally:
                reset_user_id(user_token)

        redis: Redis = request.app.state.redis
        try:
            session = await load_session(redis, settings, token)
        except AppError as exc:
            return JSONResponse(
                status_code=exc.status_code,
                content=error_payload(
                    request,
                    code=exc.code,
                    message=exc.message,
                ),
            )
        if session is not None:
            request.state.session_token = token
            request.state.session_user_id = session["user_id"]
            reset_user_id(user_token)
            user_token = bind_user_id(str(session["user_id"]))
        try:
            return await call_next(request)
        finally:
            reset_user_id(user_token)


class AuthorizationMiddleware(BaseHTTPMiddleware):
    """Require a valid session on non-public /api/v1 routes."""

    async def dispatch(
        self,
        request: Request,
        call_next: RequestResponseEndpoint,
    ) -> Response:
        settings: Settings = request.app.state.settings
        if not _is_api_path(settings, request.url.path):
            return await call_next(request)
        if _is_public_path(settings, request.method, request.url.path):
            return await call_next(request)
        if getattr(request.state, "session_user_id", None) is None:
            return JSONResponse(
                status_code=status.HTTP_401_UNAUTHORIZED,
                content=error_payload(
                    request,
                    code="AUTHENTICATION_REQUIRED",
                    message="A valid session is required.",
                ),
            )
        return await call_next(request)


class RateLimitMiddleware(BaseHTTPMiddleware):
    """Fixed-window rate limiting backed by Redis TTLs."""

    async def dispatch(
        self,
        request: Request,
        call_next: RequestResponseEndpoint,
    ) -> Response:
        settings: Settings = request.app.state.settings
        path = request.url.path
        if not _is_api_path(settings, path) or path.endswith("/webhooks/stripe"):
            return await call_next(request)

        redis: Redis = request.app.state.redis
        auth_limited = _is_auth_path(settings, path) and request.method == "POST"
        limit = (
            settings.auth_rate_limit_requests
            if auth_limited
            else settings.rate_limit_requests
        )
        window = (
            settings.auth_rate_limit_window_seconds
            if auth_limited
            else settings.rate_limit_window_seconds
        )
        identity = _rate_limit_identity(request, auth_limited=auth_limited)
        bucket = "auth" if auth_limited else "api"
        key = (
            f"{settings.rate_limit_key_prefix}{bucket}:{identity}:"
            f"{int(time.time()) // window}"
        )
        try:
            count = int(await redis.incr(key))
            if count == 1:
                await redis.expire(key, window)
            ttl = int(await redis.ttl(key))
        except Exception:
            logger.warning("Rate limit store unavailable", extra={"endpoint": path})
            return JSONResponse(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                content=error_payload(
                    request,
                    code="RATE_LIMIT_UNAVAILABLE",
                    message="Rate limiting is temporarily unavailable.",
                ),
            )
        remaining = max(limit - count, 0)
        if count > limit:
            retry_after = max(ttl, 1)
            response = JSONResponse(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                content=error_payload(
                    request,
                    code="RATE_LIMIT_EXCEEDED",
                    message="Too many requests. Please try again later.",
                    details={"retryAfter": retry_after},
                ),
            )
            response.headers["Retry-After"] = str(retry_after)
            response.headers["X-RateLimit-Limit"] = str(limit)
            response.headers["X-RateLimit-Remaining"] = "0"
            return response

        response = await call_next(request)
        response.headers["X-RateLimit-Limit"] = str(limit)
        response.headers["X-RateLimit-Remaining"] = str(remaining)
        return response


def _rate_limit_identity(request: Request, *, auth_limited: bool) -> str:
    user_id = getattr(request.state, "session_user_id", None)
    if user_id is not None and not auth_limited:
        return f"user:{user_id}"
    return f"ip:{get_client_ip(request)}"
