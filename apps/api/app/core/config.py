from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import PostgresDsn
from pydantic_settings import BaseSettings, SettingsConfigDict

LOCAL_DATABASE_URL = "postgresql+asyncpg://tarry:tarry_local_only@localhost:55432/tarry"


class Settings(BaseSettings):
    """Runtime configuration. Every value can be set by an environment variable."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "Tarry"
    environment: Literal["local", "test", "preview", "production"] = "local"
    database_url: PostgresDsn = PostgresDsn(LOCAL_DATABASE_URL)

    # Where hosts' photos are kept while running on one computer.
    photo_dir: Path = Path(".data/photos")

    # Tokens are minted by the web app and verified here against its public keys.
    auth_issuer: str = "http://localhost:3000"
    auth_audience: str = "tarry-api"
    auth_jwks_url: str = "http://localhost:3000/api/auth/jwks"


@lru_cache
def get_settings() -> Settings:
    return Settings()
