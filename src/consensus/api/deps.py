import uuid
from typing import Optional

from fastapi import Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from consensus.core.config import settings
from consensus.core.database import get_db
from consensus.core.security import decode_session_token
from consensus.models.user import User


def extract_token(request: Request) -> Optional[str]:
    """Extract session token from HTTP-only cookie or Authorization header."""
    # 1. Prefer HTTP-only session cookie
    cookie_token = request.cookies.get(settings.SESSION_COOKIE_NAME)
    if cookie_token:
        return cookie_token

    # 2. Fall back to Authorization: Bearer <token>
    auth_header = request.headers.get("Authorization")
    if auth_header and auth_header.startswith("Bearer "):
        return auth_header[7:].strip()

    return None


async def get_optional_user(
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> Optional[User]:
    """Dependency for routes where authentication is optional (e.g. open polls).

    Returns User instance if authenticated, or None for anonymous guests.
    """
    token = extract_token(request)
    if not token:
        return None

    user_id = decode_session_token(token)
    if not user_id:
        return None

    stmt = select(User).where(User.id == user_id)
    result = await db.execute(stmt)
    return result.scalar_one_or_none()


async def get_current_user(
    user: Optional[User] = Depends(get_optional_user),
) -> User:
    """Strict dependency for routes requiring authentication.

    Raises HTTP 401 Unauthorized if the user is not authenticated.
    """
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user
