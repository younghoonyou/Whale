from fastapi import APIRouter, Request, Response, status

from app.core.auth import CurrentUser
from app.core.roles import LearnerUser
from app.domains.auth.dependencies import AuthServiceDependency
from app.domains.auth.schemas import (
    AuthSessionRead,
    PasswordLoginRequest,
    SessionUserRead,
    SocialLoginRequest,
)

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=AuthSessionRead)
async def login_with_password(
    payload: PasswordLoginRequest,
    service: AuthServiceDependency,
) -> AuthSessionRead:
    return await service.login_with_password(str(payload.email), payload.password)


@router.post("/social", response_model=AuthSessionRead)
async def login_with_social(
    payload: SocialLoginRequest,
    service: AuthServiceDependency,
) -> AuthSessionRead:
    return await service.login_with_social(payload.provider, payload.identity_token)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(
    request: Request,
    service: AuthServiceDependency,
    user: CurrentUser,
) -> Response:
    del user
    await service.logout(request)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/me", response_model=SessionUserRead)
async def current_session_user(user: LearnerUser) -> SessionUserRead:
    return SessionUserRead.model_validate(user)
