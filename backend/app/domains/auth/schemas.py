from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.domains.users.models import CoachStatus, UserRole


class PasswordLoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=256)


class SocialLoginRequest(BaseModel):
    provider: Literal["google", "apple"]
    identity_token: str = Field(min_length=1, max_length=8192)


class SessionUserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: EmailStr
    first_name: str
    last_name: str
    role: UserRole
    coach_status: CoachStatus
    is_active: bool
    created_at: datetime
    updated_at: datetime


class AuthSessionRead(BaseModel):
    token: str
    token_type: Literal["bearer"] = "bearer"
    expires_in: int
    user: SessionUserRead
