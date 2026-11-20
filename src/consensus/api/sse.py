import asyncio
import json
import logging
import uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import StreamingResponse
from redis.asyncio import Redis
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from consensus.api.deps import get_optional_user
from consensus.core.database import get_db
from consensus.core.redis import get_redis
from consensus.models.poll import Poll, VoteRecord
from consensus.models.user import User
from consensus.sse.manager import sse_manager

logger = logging.getLogger("consensus.api.sse")
router = APIRouter(prefix="/api/v1/polls", tags=["Server-Sent Events"])


@router.get(
    "/{poll_id}/stream",
    response_class=StreamingResponse,
    summary="Subscribe to live poll updates via Server-Sent Events (SSE)",
)
async def poll_sse_stream(
    poll_id: uuid.UUID,
    request: Request,
    current_user: Optional[User] = Depends(get_optional_user),
    db: AsyncSession = Depends(get_db),
    redis: Redis = Depends(get_redis),
):
    """Subscribes the client to real-time tally broadcasts for a specific poll

    using standard Server-Sent Events (SSE: text/event-stream).

    - Dispatches an initial state snapshot (`event: init`).
    - Pushes live tallies upon every vote or vote-swap (`event: tally_update`).
    - Sends periodic keepalive comments (`: keepalive`) every 15s to prevent proxy/NAT timeouts.
    - Honors the poll's `show_voters` privacy policy.
    - Reconnects automatically via native browser `EventSource`.
    """
    poll_id_str = str(poll_id)

    # 1. Fetch poll metadata and option details from PostgreSQL
    stmt = (
        select(Poll)
        .options(selectinload(Poll.options))
        .where(Poll.id == poll_id)
    )
    result = await db.execute(stmt)
    poll = result.scalar_one_or_none()

    if poll is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Poll '{poll_id}' does not exist.",
        )

    # 2. Fetch current live tallies from Redis cache
    raw_tallies = await redis.hgetall(f"poll:{poll_id_str}:tally")
    if raw_tallies:
        live_tallies = {opt_id: int(cnt) for opt_id, cnt in raw_tallies.items()}
    else:
        live_tallies = {str(opt.id): opt.vote_count for opt in poll.options}

    total_votes = sum(live_tallies.values())

    # 3. Conditional Voter Visibility (visible if show_voters=True OR requester is poll creator)
    is_creator = current_user is not None and current_user.id == poll.creator_id
    can_view_voters = poll.show_voters or is_creator

    voters: Optional[list[dict[str, str]]] = None
    if can_view_voters:
        voter_stmt = (
            select(User.username, VoteRecord.option_id)
            .join(VoteRecord, VoteRecord.user_id == User.id)
            .where(VoteRecord.poll_id == poll_id)
        )
        voter_res = await db.execute(voter_stmt)
        voters = [
            {"username": row[0], "option_id": str(row[1])}
            for row in voter_res.fetchall()
        ]

    # 4. Prepare initial state frame
    init_payload = {
        "type": "init",
        "poll_id": poll_id_str,
        "title": poll.title,
        "is_active": poll.is_active,
        "show_voters": poll.show_voters,
        "tallies": live_tallies,
        "total_votes": total_votes,
        "voters": voters,
    }

    # 5. Define SSE stream generator
    async def event_generator():
        # Register an in-memory queue for this client
        queue = sse_manager.subscribe(poll_id_str)
        try:
            # First, send the initial state snapshot
            yield f"event: init\ndata: {json.dumps(init_payload)}\n\n"

            # Stream updates from the queue until disconnected
            while True:
                if await request.is_disconnected():
                    break
                try:
                    event_type, payload = await asyncio.wait_for(queue.get(), timeout=15.0)
                    yield f"event: {event_type}\ndata: {payload}\n\n"
                except asyncio.TimeoutError:
                    # Keepalive comment to prevent reverse proxy (Nginx/Cloudflare) timeouts
                    yield ": keepalive\n\n"
        except asyncio.CancelledError:
            pass
        finally:
            sse_manager.unsubscribe(poll_id_str, queue)

    headers = {
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
        "X-Accel-Buffering": "no",  # Disables response buffering in Nginx reverse proxies
    }

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers=headers,
    )
