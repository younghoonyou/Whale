from uuid import UUID

from fastapi import status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import AppError
from app.domains.users.models import User, UserRole
from app.domains.users.repository import UserRepository
from app.domains.users.schemas import UserCreateData


def normalize_email(email: str) -> str:
    return email.strip().casefold()


class UserService:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session
        self._users = UserRepository(session)

    async def get_user(self, user_id: UUID) -> User:
        user = await self._users.get_by_id(user_id)
        if user is None:
            raise AppError(
                code="RESOURCE_NOT_FOUND",
                message="The requested user was not found.",
                status_code=status.HTTP_404_NOT_FOUND,
            )
        return user

    async def create_user(self, data: UserCreateData) -> User:
        email = normalize_email(str(data.email))
        user = User(
            email=email,
            password_hash=data.password_hash,
            first_name=data.first_name.strip(),
            last_name=data.last_name.strip(),
            role=data.role,
        )
        try:
            async with self._session.begin():
                if await self._users.get_by_email(email):
                    raise AppError(
                        code="EMAIL_ALREADY_EXISTS",
                        message="An account with this email already exists.",
                        status_code=status.HTTP_409_CONFLICT,
                    )
                self._users.add(user)
                await self._users.flush()
        except IntegrityError as exc:
            raise AppError(
                code="EMAIL_ALREADY_EXISTS",
                message="An account with this email already exists.",
                status_code=status.HTTP_409_CONFLICT,
            ) from exc
        return user

    async def get_or_create_from_identity(
        self,
        *,
        email: str,
        first_name: str,
        last_name: str,
        role: UserRole,
    ) -> User:
        normalized = normalize_email(email)
        try:
            async with self._session.begin():
                existing = await self._users.get_by_email(normalized)
                if existing is not None:
                    return existing
                user = User(
                    email=normalized,
                    first_name=first_name.strip(),
                    last_name=last_name.strip(),
                    role=role,
                )
                self._users.add(user)
                await self._users.flush()
                return user
        except IntegrityError as exc:
            user = await self._users.get_by_email(normalized)
            if user is None:
                raise AppError(
                    code="EMAIL_ALREADY_EXISTS",
                    message="An account with this email already exists.",
                    status_code=status.HTTP_409_CONFLICT,
                ) from exc
            return user
