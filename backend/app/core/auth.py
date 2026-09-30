from typing import Annotated

from fastapi import Depends, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.dependencies import AppSettings, DatabaseSession
from app.core.exceptions import AppError
from app.core.sessions import load_session
from app.domains.users.models import User
from app.redis.dependencies import RedisClient

bearer_scheme = HTTPBearer(auto_error=False)


def _unauthorized() -> AppError:
    return AppError(
        code="AUTHENTICATION_REQUIRED",
        message="A valid session is required.",
        status_code=status.HTTP_401_UNAUTHORIZED,
    )


async def get_current_user(
    request: Request,
    credentials: Annotated[
        HTTPAuthorizationCredentials | None,
        Depends(bearer_scheme),
    ],
    redis: RedisClient,
    session: DatabaseSession,
    settings: AppSettings,
) -> User:
    user_id = getattr(request.state, "session_user_id", None)
    if user_id is None:
        if credentials is None or credentials.scheme.casefold() != "bearer":
            raise _unauthorized()
        session_data = await load_session(redis, settings, credentials.credentials)
        if session_data is None:
            raise _unauthorized()
        user_id = session_data["user_id"]

    user = await session.get(User, user_id)
    if user is None or not user.is_active:
        raise _unauthorized()
    # Authentication is read-only; close its implicit transaction so domain
    # services can define their own explicit transaction boundaries.
    await session.commit()
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


async def require_admin(user: CurrentUser) -> User:
    if not user.is_admin:
        raise AppError(
            code="ADMIN_REQUIRED",
            message="Administrator access is required.",
            status_code=status.HTTP_403_FORBIDDEN,
        )
    return user


AdminUser = Annotated[User, Depends(require_admin)]
