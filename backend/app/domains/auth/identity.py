from __future__ import annotations

import base64
import hashlib
import hmac
from dataclasses import dataclass
from typing import Literal, Protocol

import httpx
from fastapi import status

from app.core.config import Settings
from app.core.exceptions import AppError
from app.domains.users.models import UserRole

SocialProvider = Literal["google", "apple"]


@dataclass(frozen=True)
class AuthenticatedIdentity:
    email: str
    first_name: str
    last_name: str
    role: UserRole
    provider: Literal["password", "google", "apple"]
    subject: str


class IdentityProvider(Protocol):
    async def authenticate_password(
        self,
        email: str,
        password: str,
    ) -> AuthenticatedIdentity: ...

    async def authenticate_social(
        self,
        provider: SocialProvider,
        identity_token: str,
    ) -> AuthenticatedIdentity: ...


def invalid_credentials() -> AppError:
    return AppError(
        code="INVALID_CREDENTIALS",
        message="Email or password is incorrect.",
        status_code=status.HTTP_401_UNAUTHORIZED,
    )


def invalid_social_token() -> AppError:
    return AppError(
        code="INVALID_SOCIAL_TOKEN",
        message="Social sign-in could not be verified.",
        status_code=status.HTTP_401_UNAUTHORIZED,
    )


class MockIdentityProvider:
    """Development identity source. Replace with Cognito in staging/production."""

    def __init__(self, settings: Settings) -> None:
        self._accounts = {
            settings.auth_mock_learner_email.casefold(): AuthenticatedIdentity(
                email=settings.auth_mock_learner_email.casefold(),
                first_name=settings.auth_mock_learner_first_name,
                last_name=settings.auth_mock_learner_last_name,
                role=UserRole.LEARNER,
                provider="password",
                subject="mock-learner",
            ),
            settings.auth_mock_coach_email.casefold(): AuthenticatedIdentity(
                email=settings.auth_mock_coach_email.casefold(),
                first_name=settings.auth_mock_coach_first_name,
                last_name=settings.auth_mock_coach_last_name,
                role=UserRole.COACH,
                provider="password",
                subject="mock-coach",
            ),
        }
        self._passwords = {
            settings.auth_mock_learner_email.casefold(): (
                settings.auth_mock_learner_password.get_secret_value()
            ),
            settings.auth_mock_coach_email.casefold(): (
                settings.auth_mock_coach_password.get_secret_value()
            ),
        }

    async def authenticate_password(
        self,
        email: str,
        password: str,
    ) -> AuthenticatedIdentity:
        normalized = email.strip().casefold()
        expected = self._passwords.get(normalized)
        identity = self._accounts.get(normalized)
        if (
            expected is None
            or identity is None
            or not _constant_time_equal(expected, password)
        ):
            raise invalid_credentials()
        return identity

    async def authenticate_social(
        self,
        provider: SocialProvider,
        identity_token: str,
    ) -> AuthenticatedIdentity:
        prefix = f"mock:{provider}:"
        if not identity_token.startswith(prefix):
            raise invalid_social_token()
        email = identity_token.removeprefix(prefix).strip().casefold()
        identity = self._accounts.get(email)
        if identity is None:
            raise invalid_social_token()
        return AuthenticatedIdentity(
            email=identity.email,
            first_name=identity.first_name,
            last_name=identity.last_name,
            role=identity.role,
            provider=provider,
            subject=f"mock-{provider}-{identity.subject}",
        )


class CognitoIdentityProvider:
    def __init__(self, settings: Settings) -> None:
        if (
            not settings.cognito_region
            or not settings.cognito_user_pool_id
            or not settings.cognito_app_client_id
        ):
            raise AppError(
                code="AUTH_PROVIDER_UNAVAILABLE",
                message="Authentication is not configured.",
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        self._settings = settings
        self._region = settings.cognito_region
        self._user_pool_id = settings.cognito_user_pool_id
        self._client_id = settings.cognito_app_client_id
        issuer = (
            f"https://cognito-idp.{self._region}.amazonaws.com/{self._user_pool_id}"
        )
        self._issuer = issuer
        try:
            from jwt import PyJWKClient
        except ImportError as exc:
            raise AppError(
                code="AUTH_PROVIDER_UNAVAILABLE",
                message="Authentication is not configured.",
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            ) from exc
        self._jwks = PyJWKClient(f"{issuer}/.well-known/jwks.json")

    async def authenticate_password(
        self,
        email: str,
        password: str,
    ) -> AuthenticatedIdentity:
        auth_parameters = {
            "USERNAME": email.strip(),
            "PASSWORD": password,
        }
        secret = self._settings.cognito_app_client_secret
        if secret is not None:
            auth_parameters["SECRET_HASH"] = _secret_hash(
                email.strip(),
                self._client_id,
                secret.get_secret_value(),
            )
        payload = {
            "AuthFlow": "USER_PASSWORD_AUTH",
            "ClientId": self._client_id,
            "AuthParameters": auth_parameters,
        }
        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                response = await client.post(
                    f"https://cognito-idp.{self._region}.amazonaws.com/",
                    headers={
                        "Content-Type": "application/x-amz-json-1.1",
                        "X-Amz-Target": (
                            "AWSCognitoIdentityProviderService.InitiateAuth"
                        ),
                    },
                    json=payload,
                )
        except httpx.HTTPError as exc:
            raise AppError(
                code="AUTH_PROVIDER_UNAVAILABLE",
                message="Authentication is temporarily unavailable.",
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            ) from exc
        body = response.json()
        if response.status_code >= 400 or "AuthenticationResult" not in body:
            raise invalid_credentials()
        id_token = body["AuthenticationResult"].get("IdToken")
        if not isinstance(id_token, str):
            raise invalid_credentials()
        return self._identity_from_token(id_token, provider="password")

    async def authenticate_social(
        self,
        provider: SocialProvider,
        identity_token: str,
    ) -> AuthenticatedIdentity:
        return self._identity_from_token(identity_token, provider=provider)

    def _identity_from_token(
        self,
        token: str,
        *,
        provider: Literal["password", "google", "apple"],
    ) -> AuthenticatedIdentity:
        import jwt

        try:
            signing_key = self._jwks.get_signing_key_from_jwt(token)
            claims = jwt.decode(
                token,
                signing_key.key,
                algorithms=["RS256"],
                audience=self._client_id,
                issuer=self._issuer,
            )
        except jwt.PyJWTError as exc:
            if provider == "password":
                raise invalid_credentials() from exc
            raise invalid_social_token() from exc
        email = str(claims.get("email", "")).strip().casefold()
        if not email:
            if provider == "password":
                raise invalid_credentials()
            raise invalid_social_token()
        given = str(claims.get("given_name") or claims.get("name") or "Whale").split(
            " ",
            1,
        )
        first_name = given[0] or "Whale"
        last_name = (
            given[1] if len(given) > 1 else str(claims.get("family_name") or "User")
        )
        return AuthenticatedIdentity(
            email=email,
            first_name=first_name,
            last_name=last_name,
            role=UserRole.LEARNER,
            provider=provider,
            subject=str(claims.get("sub") or email),
        )


def create_identity_provider(settings: Settings) -> IdentityProvider:
    if settings.auth_provider == "cognito":
        return CognitoIdentityProvider(settings)
    return MockIdentityProvider(settings)


def _constant_time_equal(expected: str, provided: str) -> bool:
    left = expected.encode()
    right = provided.encode()
    if len(left) != len(right):
        hmac.compare_digest(left, left)
        return False
    return hmac.compare_digest(left, right)


def _secret_hash(username: str, client_id: str, client_secret: str) -> str:
    digest = hmac.new(
        client_secret.encode(),
        f"{username}{client_id}".encode(),
        hashlib.sha256,
    ).digest()
    return base64.b64encode(digest).decode()
