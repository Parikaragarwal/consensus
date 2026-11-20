import hashlib
import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional

import jwt

from consensus.core.config import settings

ALGORITHM = "HS256"


def create_session_token(user_id: uuid.UUID | str) -> str:
    """Create a signed JWT session token with an expiration timestamp."""
    now = datetime.now(timezone.utc)
    expire = now + timedelta(days=settings.SESSION_EXPIRE_DAYS)
    payload = {
        "sub": str(user_id),
        "iat": now,
        "exp": expire,
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=ALGORITHM)


def decode_session_token(token: str) -> Optional[uuid.UUID]:
    """Decode and verify a signed JWT session token.

    Returns the user's UUID if valid and unexpired; returns None
    otherwise.
    """
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[ALGORITHM])
        user_id_str = payload.get("sub")
        if not user_id_str:
            return None
        return uuid.UUID(user_id_str)
    except (jwt.PyJWTError, ValueError):
        return None


def generate_voter_fingerprint(client_ip: str, user_agent: str, poll_id: uuid.UUID | str) -> str:
    """Generate a deterministic SHA-256 voter fingerprint.

    Combines IP + User-Agent + Poll ID + Salt.
    Produces a 64-character hex digest matching vote_records.voter_hash.
    """
    raw_material = f"{client_ip}:{user_agent}:{str(poll_id)}:{settings.FINGERPRINT_SALT}"
    return hashlib.sha256(raw_material.encode("utf-8")).hexdigest()
