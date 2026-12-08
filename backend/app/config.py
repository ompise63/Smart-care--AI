"""Application configuration loaded from environment variables."""

from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Typed settings for the SmartCare FastAPI backend."""

    app_name: str = "SmartCare Hospital Assistant API"
    app_env: str = "development"
    debug: bool = True

    database_url: str = "sqlite:///./smartcare.db"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    ai_provider: str = "gemini"
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"

    admin_username: str = "admin"
    admin_password: str = ""
    admin_password_hash: str = ""
    jwt_secret_key: str = "dev-insecure-secret-change-in-production"
    jwt_expire_minutes: int = 480

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> List[str]:
        """Return parsed list of allowed CORS origins."""
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()
