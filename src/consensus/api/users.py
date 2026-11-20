import logging
from typing import Any

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from consensus.api.deps import get_current_user
from consensus.core.database import get_db
from consensus.models.poll import Option, Poll, VoteRecord
from consensus.models.user import User
from consensus.schemas.poll import UserHistoryResponse, UserVoteHistoryItem

logger = logging.getLogger("consensus.api.users")
router = APIRouter(prefix="/api/v1/users", tags=["Users"])


@router.get(
    "/me/history",
    response_model=UserHistoryResponse,
    summary="Get authenticated user's voting history",
)
async def get_my_voting_history(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Returns the complete historical voting record of the logged-in user.

    Reads the durable PostgreSQL `vote_records` audit log.
    """
    stmt = (
        select(
            Poll.id.label("poll_id"),
            Poll.title.label("poll_title"),
            Option.id.label("option_id"),
            Option.text.label("option_text"),
            VoteRecord.created_at.label("voted_at"),
        )
        .join(Poll, VoteRecord.poll_id == Poll.id)
        .join(Option, VoteRecord.option_id == Option.id)
        .where(VoteRecord.user_id == current_user.id)
        .order_by(VoteRecord.created_at.desc())
    )
    result = await db.execute(stmt)
    rows = result.all()

    history = [
        UserVoteHistoryItem(
            poll_id=row.poll_id,
            poll_title=row.poll_title,
            option_id=row.option_id,
            option_text=row.option_text,
            voted_at=row.voted_at,
        )
        for row in rows
    ]

    return UserHistoryResponse(
        user_id=current_user.id,
        total_votes_cast=len(history),
        history=history,
    )
