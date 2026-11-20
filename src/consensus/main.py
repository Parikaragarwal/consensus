from contextlib import asynccontextmanager

from fastapi import FastAPI, status
from fastapi.responses import JSONResponse
from sqlalchemy import text
from starlette.middleware.sessions import SessionMiddleware

import consensus.models  # Ensure all models are registered on Base.metadata
from consensus.api.auth import router as auth_router
from consensus.api.polls import router as polls_router
from consensus.api.sse import router as sse_router
from consensus.api.surveys import router as surveys_router
from consensus.api.users import router as users_router
from consensus.core.config import settings
from consensus.core.database import Base, engine
from consensus.core.redis import redis_client
from consensus.sse import sse_manager
from consensus.worker import flusher


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Create tables if they do not exist
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    # Start background batch persistence worker (Write-Behind Cache)
    flusher.start()

    # Start Redis Pub/Sub SSE subscriber backplane
    sse_manager.start()

    yield

    # Shutdown: Gracefully stop SSE listener and flusher, then close pools
    await sse_manager.stop()
    await flusher.stop()
    await engine.dispose()
    await redis_client.aclose()


app = FastAPI(
    title="Consensus Engine",
    description="High-concurrency, real-time polling engine",
    lifespan=lifespan,
)

# SessionMiddleware is required by Authlib for OAuth2/OIDC state verification
app.add_middleware(
    SessionMiddleware,
    secret_key=settings.SECRET_KEY,
    session_cookie="consensus_oauth_state",
)

# Include Routers
app.include_router(auth_router)
app.include_router(surveys_router)
app.include_router(polls_router)
app.include_router(sse_router)
app.include_router(users_router)


@app.get("/ping")
async def ping():
    return {
        "status": "ok",
        "project": "consensus",
    }


@app.get("/health")
async def health():
    postgres_status = "unknown"
    redis_status = "unknown"
    errors = {}

    # Check PostgreSQL
    try:
        async with engine.connect() as conn:
            await conn.execute(text("SELECT 1"))
        postgres_status = "connected"
    except Exception as e:
        postgres_status = "disconnected"
        errors["postgres"] = str(e)

    # Check Redis
    try:
        pong = await redis_client.ping()
        if pong:
            redis_status = "connected"
        else:
            redis_status = "disconnected"
    except Exception as e:
        redis_status = "disconnected"
        errors["redis"] = str(e)

    all_healthy = postgres_status == "connected" and redis_status == "connected"
    status_code = status.HTTP_200_OK if all_healthy else status.HTTP_503_SERVICE_UNAVAILABLE

    return JSONResponse(
        status_code=status_code,
        content={
            "status": "healthy" if all_healthy else "unhealthy",
            "postgres": postgres_status,
            "redis": redis_status,
            "errors": errors if errors else None,
        },
    )
