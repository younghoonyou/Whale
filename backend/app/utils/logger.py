import json
import logging
from contextvars import ContextVar, Token
from datetime import UTC, datetime
from typing import Any

from starlette.requests import Request

from app.core.config import Settings

request_id_context: ContextVar[str | None] = ContextVar("request_id", default=None)
client_ip_context: ContextVar[str | None] = ContextVar("client_ip", default=None)
method_context: ContextVar[str | None] = ContextVar("method", default=None)
endpoint_context: ContextVar[str | None] = ContextVar("endpoint", default=None)

REQUEST_CONTEXT_FIELDS = ("method", "endpoint", "client_ip", "status_code", "duration_ms")
ERROR_CONTEXT_FIELDS = ("error_code", "error_message", "error_details")


class StructuredJsonFormatter(logging.Formatter):
    def __init__(self, *, service: str, environment: str) -> None:
        super().__init__()
        self.service = service
        self.environment = environment

    def format(self, record: logging.LogRecord) -> str:
        payload: dict[str, Any] = {
            "timestamp": datetime.now(UTC).isoformat(),
            "level": record.levelname,
            "service": self.service,
            "environment": self.environment,
            "request_id": request_id_context.get(),
            "client_ip": client_ip_context.get(),
            "method": method_context.get(),
            "endpoint": endpoint_context.get(),
            "message": record.getMessage(),
        }

        for field in (*REQUEST_CONTEXT_FIELDS, *ERROR_CONTEXT_FIELDS):
            value = getattr(record, field, None)
            if value is not None:
                payload[field] = value

        if record.exc_info:
            exc_type, exc_value, _ = record.exc_info
            payload["exception"] = {
                "type": exc_type.__name__ if exc_type else "Exception",
                "message": str(exc_value) if exc_value else "",
            }

        return json.dumps(payload, separators=(",", ":"), default=str)


def configure_logging(settings: Settings) -> None:
    handler = logging.StreamHandler()
    handler.setFormatter(
        StructuredJsonFormatter(
            service=settings.app_name,
            environment=settings.app_env,
        )
    )
    root_logger = logging.getLogger()
    root_logger.handlers.clear()
    root_logger.addHandler(handler)
    root_logger.setLevel(settings.log_level.upper())


def get_client_ip(request: Request) -> str:
    forwarded_for = request.headers.get("X-Forwarded-For")
    if forwarded_for:
        return forwarded_for.split(",")[0].strip()
    if request.client is not None:
        return request.client.host
    return "unknown"


def get_endpoint(request: Request) -> str:
    route = request.scope.get("route")
    return getattr(route, "path", request.url.path)


class RequestContextTokens:
    def __init__(
        self,
        *,
        request_id: Token[str | None],
        client_ip: Token[str | None],
        method: Token[str | None],
        endpoint: Token[str | None],
    ) -> None:
        self.request_id = request_id
        self.client_ip = client_ip
        self.method = method
        self.endpoint = endpoint


def bind_request_context(request: Request, *, request_id: str) -> RequestContextTokens:
    return RequestContextTokens(
        request_id=request_id_context.set(request_id),
        client_ip=client_ip_context.set(get_client_ip(request)),
        method=method_context.set(request.method),
        endpoint=endpoint_context.set(get_endpoint(request)),
    )


def reset_request_context(tokens: RequestContextTokens) -> None:
    request_id_context.reset(tokens.request_id)
    client_ip_context.reset(tokens.client_ip)
    method_context.reset(tokens.method)
    endpoint_context.reset(tokens.endpoint)


def bind_request_id(request_id: str) -> Token[str | None]:
    return request_id_context.set(request_id)


def reset_request_id(token: Token[str | None]) -> None:
    request_id_context.reset(token)


def get_logger(name: str) -> logging.Logger:
    return logging.getLogger(name)


def log_request_completed(
    logger: logging.Logger,
    *,
    status_code: int,
    duration_ms: float,
    message: str = "Request completed",
) -> None:
    logger.info(
        message,
        extra={
            "status_code": status_code,
            "duration_ms": duration_ms,
        },
    )


def log_client_error(
    logger: logging.Logger,
    *,
    message: str,
    code: str,
    status_code: int,
    details: Any = None,
    exc: BaseException | None = None,
) -> None:
    extra: dict[str, Any] = {
        "error_code": code,
        "error_message": message,
        "status_code": status_code,
    }
    if details is not None:
        extra["error_details"] = details

    level = logging.ERROR if status_code >= 500 else logging.WARNING
    if exc is not None and status_code >= 500:
        logger.log(level, message, extra=extra, exc_info=exc)
        return

    logger.log(level, message, extra=extra)
