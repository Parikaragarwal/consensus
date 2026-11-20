from collections.abc import AsyncGenerator

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from consensus.core.config import settings

# Engine is the async connection pool manager (connection to postgres)
engine = create_async_engine(
    settings.DATABASE_URL,
    echo=False,
    # if echo is true the orm will print all the queries for us to see
    pool_size=20,
    # connection pool size
    max_overflow=10,
    # extend connection pool by 10 if original pool size gets busy
)

# The session is a transaction unit that borrows a thread to run an operation and runs a db transaction
AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


class Base(DeclarativeBase):
    pass


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as session:
        yield session
