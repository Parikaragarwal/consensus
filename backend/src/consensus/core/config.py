from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/consensus"
    REDIS_URL: str = "redis://localhost:6379/0"
    FINGERPRINT_SALT: str = "consensus-super-secret-salt"
    BATCH_FLUSH_INTERVAL_SECONDS: int = 5

    # Security & Sessions
    SECRET_KEY: str = "dev-secret-key-change-in-prod-minimum-32-chars-long"
    SESSION_COOKIE_NAME: str = "consensus_session"
    SESSION_EXPIRE_DAYS: int = 7

    # Rate Limiting (Token Bucket / Leaky Bucket Meter) & Redis TTL
    RATE_LIMIT_BURST_CAPACITY: int = 5
    RATE_LIMIT_REFILL_RATE: float = 1.0  # 1 token per second refill
    RATE_LIMIT_MAX_REQUESTS: int = 60
    RATE_LIMIT_WINDOW_SECONDS: int = 60
    CHOICES_TTL_DAYS: int = 30

    # OAuth Providers
    GOOGLE_CLIENT_ID: str = ""
    GOOGLE_CLIENT_SECRET: str = ""

    GITHUB_CLIENT_ID: str = ""
    GITHUB_CLIENT_SECRET: str = ""

    SHOMEI_CLIENT_ID: str = ""
    SHOMEI_CLIENT_SECRET: str = ""
    SHOMEI_AUTH_URL: str = "https://auth.parikar.in/authorize"
    SHOMEI_TOKEN_URL: str = "https://api.auth.parikar.in/token-exchange"
    SHOMEI_USERINFO_URL: str = "https://api.auth.parikar.in/userinfo"

    # Environment & Deployment
    ENVIRONMENT: str = "development"  # "development" | "production"
    APP_BASE_URL: str = "http://localhost:8000"
    FRONTEND_URL: str = "http://localhost:5173"
    ADMIN_SECRET_KEY: str = "consensus-admin-secret-parikar-2026-key-32chars"

    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        extra="ignore",
    )


settings = Settings()
