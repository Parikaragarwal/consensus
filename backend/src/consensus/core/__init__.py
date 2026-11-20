from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/consensus"
    REDIS_URL: str = "redis://localhost:6379/0"
    FINGERPRINT_SALT: str = "dev-secret-salt-change-in-prod"
    BATCH_FLUSH_INTERVAL_SECONDS: int = 5

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()