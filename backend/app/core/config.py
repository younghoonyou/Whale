from functools import lru_cache
from typing import Literal

from pydantic import Field, model_validator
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

    @model_validator(mode="after")
    def validate_environment(self) -> "Settings":
        if self.app_env == "production" and self.debug:
            raise ValueError("DEBUG must be false in production")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
