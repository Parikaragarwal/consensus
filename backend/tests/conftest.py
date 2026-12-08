import pytest
from sqlalchemy import text

import consensus.models  # noqa: F401 - register all SQLAlchemy models on Base.metadata
from consensus.core.database import Base, engine
from consensus.core.redis import redis_client


@pytest.fixture(scope="session", autouse=True)
async def setup_test_database():
    """Ensure all database tables exist before running tests on a fresh Postgres instance."""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        await conn.execute(text("SELECT 1"))

    yield

    await redis_client.aclose()
    await engine.dispose()
