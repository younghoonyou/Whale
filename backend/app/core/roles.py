from collections.abc import Callable, Coroutine
from typing import Annotated, Any

from fastapi import Depends, status

from app.core.auth import CurrentUser
from app.core.exceptions import AppError
from app.domains.users.models import User, UserRole


def resolve_allowed_roles(*roles: UserRole) -> set[UserRole]:
    """Coaches inherit learner capabilities on a single account."""
    allowed = set(roles)
    if UserRole.LEARNER in allowed:
        allowed.add(UserRole.COACH)
    return allowed


def require_roles(
    *roles: UserRole,
) -> Callable[..., Coroutine[Any, Any, User]]:
    """Role-based access dependency. Coaches may call learner endpoints."""
    if not roles:
        raise ValueError("At least one role is required")
    allowed = resolve_allowed_roles(*roles)

    async def dependency(user: CurrentUser) -> User:
        if user.role not in allowed:
            raise AppError(
                code="INSUFFICIENT_ROLE",
                message="You do not have permission to perform this action.",
                status_code=status.HTTP_403_FORBIDDEN,
            )
        return user

    return dependency


def role_required(*roles: UserRole) -> Any:
    """FastAPI dependency decorator for learner/coach authorization."""
    return Depends(require_roles(*roles))


LearnerUser = Annotated[User, Depends(require_roles(UserRole.LEARNER))]
CoachUser = Annotated[User, Depends(require_roles(UserRole.COACH))]
