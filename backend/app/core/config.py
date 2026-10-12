from functools import lru_cache
from typing import Literal

from pydantic import Field, SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = "Whale API"
    app_env: Literal["development", "test", "staging", "production"] = "development"
    debug: bool = False
    api_v1_prefix: str = "/api/v1"
    database_url: str = Field(
        default="postgresql+asyncpg://whale:whale@localhost:5432/whale",
        pattern=r"^postgresql\+asyncpg://",
    )
    redis_url: str = Field(
        default="redis://localhost:6379/0",
        pattern=r"^rediss?://",
    )
    log_level: str = "INFO"
    healthcheck_timeout_seconds: float = Field(default=1.0, gt=0, le=5)
    auth_provider: Literal["mock", "cognito"] = "mock"
    auth_mock_learner_email: str = "learner@whale.dev"
    auth_mock_learner_password: SecretStr = SecretStr("WhaleLearner123!")
    auth_mock_learner_first_name: str = "Alex"
    auth_mock_learner_last_name: str = "Learner"
    auth_mock_coach_email: str = "coach@whale.dev"
    auth_mock_coach_password: SecretStr = SecretStr("WhaleCoach123!")
    auth_mock_coach_first_name: str = "Casey"
    auth_mock_coach_last_name: str = "Coach"
    cognito_region: str | None = None
    cognito_user_pool_id: str | None = None
    cognito_app_client_id: str | None = None
    cognito_app_client_secret: SecretStr | None = None
    session_idle_ttl_seconds: int = Field(default=1800, ge=60, le=86400)
    session_absolute_ttl_seconds: int = Field(default=604800, ge=300, le=2592000)
    rate_limit_requests: int = Field(default=120, ge=1, le=10000)
    rate_limit_window_seconds: int = Field(default=60, ge=1, le=3600)
    auth_rate_limit_requests: int = Field(default=10, ge=1, le=1000)
    auth_rate_limit_window_seconds: int = Field(default=60, ge=1, le=3600)
    rate_limit_key_prefix: str = "ratelimit:"
    stripe_secret_key: SecretStr | None = None
    stripe_webhook_secret: SecretStr | None = None
    stripe_api_version: str = "2026-07-29.dahlia"
    stripe_connect_country: str = Field(default="CA", pattern=r"^[A-Z]{2}$")
    stripe_connect_return_url: str = "whale://payments/connect/return"
    stripe_connect_refresh_url: str = "whale://payments/connect/refresh"
    default_currency: str = Field(default="cad", pattern=r"^[a-z]{3}$")
    group_finalization_hours_before_start: int = Field(default=6, ge=1, le=168)
    cancellation_lock_hours_after_confirmation: int = Field(
        default=6,
        ge=0,
        le=168,
    )
    attendance_dispute_window_hours: int = Field(default=24, ge=1, le=720)
    payment_reservation_minutes: int = Field(default=30, ge=5, le=1440)
    worker_batch_size: int = Field(default=50, ge=1, le=500)
    session_key_prefix: str = "session:"
    # S3 / object-storage (video uploads, certification docs)
    aws_region: str = "ca-central-1"
    aws_access_key_id: SecretStr | None = None
    aws_secret_access_key: SecretStr | None = None
    s3_bucket_coach_videos: str = "whale-coach-videos"
    s3_bucket_certifications: str = "whale-certifications"
    s3_presigned_url_ttl_seconds: int = Field(default=3600, ge=60, le=86400)
    s3_video_max_bytes: int = Field(default=524_288_000, ge=1)  # 500 MB
    # WebSocket proximity
    proximity_activation_seconds_before: int = Field(default=600, ge=60, le=3600)
    proximity_ping_interval_seconds: int = Field(default=5, ge=1, le=60)
    proximity_key_prefix: str = "proximity:"

    @model_validator(mode="after")
    def validate_environment(self) -> "Settings":
        if self.app_env == "production" and self.debug:
            raise ValueError("DEBUG must be false in production")
        if self.app_env == "production" and (
            self.stripe_secret_key is None or self.stripe_webhook_secret is None
        ):
            raise ValueError("Stripe credentials must be configured in production")
        if self.app_env == "production" and self.auth_provider != "cognito":
            raise ValueError("Production authentication must use Cognito")
        if self.auth_provider == "cognito" and (
            not self.cognito_region
            or not self.cognito_user_pool_id
            or not self.cognito_app_client_id
        ):
            raise ValueError(
                "Cognito region, user pool, and app client must be configured"
            )
        if self.session_absolute_ttl_seconds < self.session_idle_ttl_seconds:
            raise ValueError(
                "SESSION_ABSOLUTE_TTL_SECONDS must be >= SESSION_IDLE_TTL_SECONDS"
            )
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
