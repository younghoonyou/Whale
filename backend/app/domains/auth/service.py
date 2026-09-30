from fastapi import Request, status
from redis.asyncio import Redis
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings
from app.core.exceptions import AppError
from app.core.sessions import create_session, revoke_session
from app.domains.auth.identity import IdentityProvider, SocialProvider
from app.domains.auth.schemas import AuthSessionRead, SessionUserRead
from app.domains.users.models import User
from app.domains.users.service import UserService


class AuthService:
    def __init__(
        self,
        session: AsyncSession,
        redis: Redis,
        settings: Settings,
        identity: IdentityProvider,
    ) -> None:
        self._users = UserService(session)
        self._redis = redis
        self._settings = settings
        self._identity = identity

    async def login_with_password(self, email: str, password: str) -> AuthSessionRead:
        identity = await self._identity.authenticate_password(email, password)
        user = await self._users.get_or_create_from_identity(
            email=identity.email,
            first_name=identity.first_name,
            last_name=identity.last_name,
            role=identity.role,
        )
        return await self._issue_session(user)

    async def login_with_social(
        self,
        provider: SocialProvider,
        identity_token: str,
    ) -> AuthSessionRead:
        identity = await self._identity.authenticate_social(provider, identity_token)
        user = await self._users.get_or_create_from_identity(
            email=identity.email,
            first_name=identity.first_name,
            last_name=identity.last_name,
            role=identity.role,
        )
        return await self._issue_session(user)

    async def logout(self, request: Request) -> None:
        token = getattr(request.state, "session_token", None)
        if not isinstance(token, str) or not token:
            raise AppError(
                code="AUTHENTICATION_REQUIRED",
                message="A valid session is required.",
                status_code=status.HTTP_401_UNAUTHORIZED,
            )
        await revoke_session(self._redis, self._settings, token)

    async def _issue_session(self, user: User) -> AuthSessionRead:
        if not user.is_active:
            raise AppError(
                code="ACCOUNT_DISABLED",
                message="This account is no longer active.",
                status_code=status.HTTP_403_FORBIDDEN,
            )
        token = await create_session(self._redis, self._settings, user_id=user.id)
        return AuthSessionRead(
            token=token,
            expires_in=self._settings.session_idle_ttl_seconds,
            user=SessionUserRead.model_validate(user),
        )
