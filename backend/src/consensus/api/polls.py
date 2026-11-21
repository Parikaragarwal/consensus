import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status
from redis.asyncio import Redis
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from consensus.api.deps import get_current_user, get_optional_user
from consensus.core.database import get_db
from consensus.core.redis import get_redis
from consensus.core.security import generate_voter_fingerprint
from consensus.models.poll import Option, Poll, VoteRecord
from consensus.models.survey import Survey
from consensus.models.user import User
from consensus.schemas.poll import (
    OptionAnalytics,
    OptionResponse,
    PollAnalyticsResponse,
    PollCreate,
    PollResponse,
    PollStatusUpdate,
    PollUpdate,
    UserHistoryResponse,
    UserVoteHistoryItem,
    VoteRequest,
    VoteResponse,
    VoterInfo,
)
from consensus.services.rate_limiter import (
    get_client_ip,
    network_limiter,
    token_bucket_limiter,
)
from consensus.services.vote_engine import VoteEngine

router = APIRouter(prefix="/api/v1/polls", tags=["Polls"])


@router.post("", response_model=PollResponse, status_code=status.HTTP_201_CREATED)
async def create_poll(
    payload: PollCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    redis: Redis = Depends(get_redis),
):
    """Creates a new Poll with associated options.

    Also initializes and warms the atomic tally hash in Redis
    (poll:{poll_id}:tally).
    """
    # 1. If linking to a parent survey, verify ownership
    if payload.survey_id:
        survey_stmt = select(Survey).where(
            Survey.id == payload.survey_id,
            Survey.creator_id == current_user.id,
        )
        survey_res = await db.execute(survey_stmt)
        if survey_res.scalar_one_or_none() is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Parent survey '{payload.survey_id}' does not exist or is not owned by you.",
            )

    # 2. Instantiate Poll and Options
    poll = Poll(
        creator_id=current_user.id,
        survey_id=payload.survey_id,
        position=payload.position,
        title=payload.title,
        description=payload.description,
        auth_required=payload.auth_required,
        allow_multiple=payload.allow_multiple,
        show_voters=payload.show_voters,
        is_active=payload.is_active,
        starts_at=payload.starts_at,
        expires_at=payload.expires_at,
    )

    for opt_data in payload.options:
        poll.options.append(Option(text=opt_data.text, vote_count=0))

    db.add(poll)
    await db.commit()

    # Re-fetch with selectinload to guarantee all attributes & options are loaded
    stmt = (
        select(Poll)
        .options(selectinload(Poll.options))
        .where(Poll.id == poll.id)
    )
    result = await db.execute(stmt)
    poll = result.scalar_one()

    # 3. Warm the Redis Tally Hash (Zero DB-lock fast path initialization)
    tally_key = f"poll:{poll.id}:tally"
    initial_tallies = {str(opt.id): "0" for opt in poll.options}
    await redis.hset(tally_key, mapping=initial_tallies)

    return PollResponse(
        id=poll.id,
        creator_id=poll.creator_id,
        survey_id=poll.survey_id,
        position=poll.position,
        title=poll.title,
        description=poll.description,
        auth_required=poll.auth_required,
        allow_multiple=poll.allow_multiple,
        show_voters=poll.show_voters,
        is_active=poll.is_active,
        starts_at=poll.starts_at,
        expires_at=poll.expires_at,
        created_at=poll.created_at,
        options=[OptionResponse.model_validate(opt) for opt in poll.options],
        live_tallies={str(opt.id): 0 for opt in poll.options},
    )


@router.get("/user/me", response_model=list[PollResponse])
async def get_my_created_polls(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    redis: Redis = Depends(get_redis),
):
    """Retrieves all polls created by the authenticated user with live tallies."""
    stmt = (
        select(Poll)
        .options(selectinload(Poll.options))
        .where(Poll.creator_id == current_user.id)
        .order_by(Poll.created_at.desc())
    )
    result = await db.execute(stmt)
    polls = result.scalars().all()

    responses: list[PollResponse] = []
    for poll in polls:
        tally_key = f"poll:{poll.id}:tally"
        raw_tallies = await redis.hgetall(tally_key)
        if raw_tallies:
            live_tallies = {opt_id: int(count) for opt_id, count in raw_tallies.items()}
        else:
            live_tallies = {str(opt.id): opt.vote_count for opt in poll.options}

        responses.append(
            PollResponse(
                id=poll.id,
                creator_id=poll.creator_id,
                survey_id=poll.survey_id,
                position=poll.position,
                title=poll.title,
                description=poll.description,
                auth_required=poll.auth_required,
                allow_multiple=poll.allow_multiple,
                show_voters=poll.show_voters,
                is_active=poll.is_active,
                starts_at=poll.starts_at,
                expires_at=poll.expires_at,
                created_at=poll.created_at,
                options=[OptionResponse.model_validate(opt) for opt in poll.options],
                live_tallies=live_tallies,
            )
        )

    return responses


@router.get("/{poll_id}", response_model=PollResponse)
async def get_poll(
    poll_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    redis: Redis = Depends(get_redis),
):
    """Retrieves poll metadata, options, and live tallies overlay from Redis."""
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
            detail=f"Poll '{poll_id}' not found.",
        )

    # Read live tallies from Redis cache
    tally_key = f"poll:{poll.id}:tally"
    raw_tallies = await redis.hgetall(tally_key)

    live_tallies: dict[str, int] = {}
    if raw_tallies:
        live_tallies = {opt_id: int(count) for opt_id, count in raw_tallies.items()}
    else:
        # Cache miss / cold Redis fallback: warm from PostgreSQL vote_count
        warm_mapping = {str(opt.id): str(opt.vote_count) for opt in poll.options}
        if warm_mapping:
            await redis.hset(tally_key, mapping=warm_mapping)
        live_tallies = {str(opt.id): opt.vote_count for opt in poll.options}

    return PollResponse(
        id=poll.id,
        creator_id=poll.creator_id,
        survey_id=poll.survey_id,
        position=poll.position,
        title=poll.title,
        description=poll.description,
        auth_required=poll.auth_required,
        allow_multiple=poll.allow_multiple,
        show_voters=poll.show_voters,
        is_active=poll.is_active,
        starts_at=poll.starts_at,
        expires_at=poll.expires_at,
        created_at=poll.created_at,
        options=[OptionResponse.model_validate(opt) for opt in poll.options],
        live_tallies=live_tallies,
    )


@router.patch("/{poll_id}/status", response_model=PollResponse)
async def update_poll_status(
    poll_id: uuid.UUID,
    payload: PollStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    redis: Redis = Depends(get_redis),
):
    """Allows the poll creator to open or close voting (activate/deactivate)."""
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
            detail=f"Poll '{poll_id}' not found.",
        )

    if poll.creator_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the poll creator can update its status.",
        )

    poll.is_active = payload.is_active
    await db.commit()

    # Re-fetch with selectinload to ensure clean loaded state
    stmt = (
        select(Poll)
        .options(selectinload(Poll.options))
        .where(Poll.id == poll_id)
    )
    result = await db.execute(stmt)
    poll = result.scalar_one()

    raw_tallies = await redis.hgetall(f"poll:{poll.id}:tally")
    live_tallies = (
        {opt_id: int(count) for opt_id, count in raw_tallies.items()}
        if raw_tallies
        else {str(opt.id): opt.vote_count for opt in poll.options}
    )

    return PollResponse(
        id=poll.id,
        creator_id=poll.creator_id,
        survey_id=poll.survey_id,
        position=poll.position,
        title=poll.title,
        description=poll.description,
        auth_required=poll.auth_required,
        allow_multiple=poll.allow_multiple,
        show_voters=poll.show_voters,
        is_active=poll.is_active,
        starts_at=poll.starts_at,
        expires_at=poll.expires_at,
        created_at=poll.created_at,
        options=[OptionResponse.model_validate(opt) for opt in poll.options],
        live_tallies=live_tallies,
    )


@router.patch("/{poll_id}", response_model=PollResponse)
async def update_poll(
    poll_id: uuid.UUID,
    payload: PollUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    redis: Redis = Depends(get_redis),
):
    """Allows creator to update title, description, settings, and status."""
    stmt = select(Poll).options(selectinload(Poll.options)).where(Poll.id == poll_id)
    res = await db.execute(stmt)
    poll = res.scalar_one_or_none()

    if not poll:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Poll '{poll_id}' not found.",
        )
    if poll.creator_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the poll creator can update its settings.",
        )

    if payload.title is not None:
        poll.title = payload.title.strip()
    if payload.description is not None:
        poll.description = payload.description.strip() or None
    if payload.is_active is not None:
        poll.is_active = payload.is_active
    if payload.auth_required is not None:
        poll.auth_required = payload.auth_required
    if payload.show_voters is not None:
        poll.show_voters = payload.show_voters
    if payload.clear_starts_at:
        poll.starts_at = None
    elif payload.starts_at is not None:
        poll.starts_at = payload.starts_at
    if payload.clear_expires_at:
        poll.expires_at = None
    elif payload.expires_at is not None:
        poll.expires_at = payload.expires_at

    await db.commit()

    # Re-fetch with options loaded
    stmt = select(Poll).options(selectinload(Poll.options)).where(Poll.id == poll_id)
    res = await db.execute(stmt)
    poll = res.scalar_one()

    raw_tallies = await redis.hgetall(f"poll:{poll.id}:tally")
    live_tallies = (
        {opt_id: int(count) for opt_id, count in raw_tallies.items()}
        if raw_tallies
        else {str(opt.id): opt.vote_count for opt in poll.options}
    )

    return PollResponse(
        id=poll.id,
        creator_id=poll.creator_id,
        survey_id=poll.survey_id,
        position=poll.position,
        title=poll.title,
        description=poll.description,
        auth_required=poll.auth_required,
        allow_multiple=poll.allow_multiple,
        show_voters=poll.show_voters,
        is_active=poll.is_active,
        starts_at=poll.starts_at,
        expires_at=poll.expires_at,
        created_at=poll.created_at,
        options=[OptionResponse.model_validate(opt) for opt in poll.options],
        live_tallies=live_tallies,
    )


@router.delete("/{poll_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_poll(
    poll_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    redis: Redis = Depends(get_redis),
):
    """Allows creator to delete their poll room."""
    stmt = select(Poll).where(Poll.id == poll_id)
    res = await db.execute(stmt)
    poll = res.scalar_one_or_none()

    if not poll:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Poll '{poll_id}' not found.",
        )
    if poll.creator_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the poll creator can delete this poll.",
        )

    await db.delete(poll)
    await db.commit()

    # Clean up redis cache
    await redis.delete(f"poll:{poll_id}:tally")
    await redis.delete(f"poll:{poll_id}:stream")


@router.post("/{poll_id}/vote", response_model=VoteResponse)
async def cast_vote(
    poll_id: uuid.UUID,
    payload: VoteRequest,
    request: Request,
    user: Optional[User] = Depends(get_optional_user),
    db: AsyncSession = Depends(get_db),
    redis: Redis = Depends(get_redis), 
    _net_limit: None = Depends(network_limiter),
):
    """Zero-DB-lock fast ingestion vote path with atomic vote swapping.

    Updates live tallies in Redis RAM via atomic Lua script, marks
    polls:dirty, enqueues pending audit events for the background batch
    flusher, and broadcasts tally updates over Redis Pub/Sub.
    """
    # 1. Fetch poll rules & state
    stmt = select(Poll).where(Poll.id == poll_id)
    result = await db.execute(stmt)
    poll = result.scalar_one_or_none()

    if poll is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Poll '{poll_id}' not found.",
        )

    # 2. Invariant & Scheduling checks
    if not poll.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Poll is currently closed for voting.",
        )

    now = datetime.now(timezone.utc)
    if poll.starts_at and now < poll.starts_at:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Poll voting has not started yet.",
        )
    if poll.expires_at and now > poll.expires_at:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Poll voting has expired.",
        )

    # 3. Authentication & Voter Identification
    if poll.auth_required and user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication is required to vote on this poll.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not poll.allow_multiple and len(payload.option_ids) > 1:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This poll allows only a single choice. Please select exactly one option.",
        )

    # Determine voter identity key
    user_id: Optional[uuid.UUID] = None
    voter_hash: Optional[str] = None
    if user:
        voter_key = f"user:{user.id}"
        user_id = user.id
    else:
        client_ip = get_client_ip(request)
        user_agent = request.headers.get("user-agent", "unknown")
        voter_hash = generate_voter_fingerprint(client_ip, user_agent, poll.id)
        voter_key = f"fp:{voter_hash}"

    # 4. Token Bucket Rate Limiting (Keyed by voter identity - immune to NAT shared-IP collision)
    await token_bucket_limiter.check(redis=redis, identity_key=voter_key)

    # 5. Execute Atomic Lua Vote Ingestion
    engine = VoteEngine(redis)
    try:
        vote_result = await engine.cast_vote(
            poll_id=poll.id,
            voter_key=voter_key,
            option_ids=payload.option_ids,
            allow_multiple=poll.allow_multiple,
            user_id=user_id,
            voter_hash=voter_hash,
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )

    return VoteResponse(
        poll_id=poll.id,
        chosen_option_ids=payload.option_ids,
        live_tallies=vote_result["tallies"],
        total_votes=vote_result["total_votes"],
        is_swap=vote_result["is_swap"],
    )


@router.get(
    "/{poll_id}/analytics",
    response_model=PollAnalyticsResponse,
    summary="Get aggregated poll analytics and voting breakdown",
)
async def get_poll_analytics(
    poll_id: uuid.UUID,
    current_user: Optional[User] = Depends(get_optional_user),
    db: AsyncSession = Depends(get_db),
    redis: Redis = Depends(get_redis),
):
    """Computes real-time analytics for a poll:

    - Live vote tallies per option (from Redis with Postgres fallback).
    - Percentage breakdowns for each option.
    - Total vote participation count.
    - Authenticated voter breakdown (if `show_voters` is enabled on the poll OR requester is the poll creator).
    """
    poll_id_str = str(poll_id)

    # 1. Fetch poll and options from PostgreSQL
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

    # 2. Fetch live tallies from Redis cache
    raw_tallies = await redis.hgetall(f"poll:{poll_id_str}:tally")
    if raw_tallies:
        live_tallies = {opt_id: int(cnt) for opt_id, cnt in raw_tallies.items()}
    else:
        live_tallies = {str(opt.id): opt.vote_count for opt in poll.options}

    total_votes = sum(live_tallies.values())

    # Calculate real-time unique voters from Redis choices hash and DB
    unique_voters = await redis.hlen(f"poll:{poll_id_str}:choices")
    if unique_voters == 0:
        unique_stmt = select(func.count(func.distinct(VoteRecord.fingerprint))).where(VoteRecord.poll_id == poll_id)
        unique_res = await db.execute(unique_stmt)
        unique_voters = unique_res.scalar() or 0
    if unique_voters == 0 and total_votes > 0:
        unique_voters = total_votes

    # 3. Calculate option analytics with percentage shares
    options_analytics: list[OptionAnalytics] = []
    for opt in poll.options:
        cnt = live_tallies.get(str(opt.id), 0)
        percentage = round((cnt / total_votes * 100), 2) if total_votes > 0 else 0.0
        options_analytics.append(
            OptionAnalytics(
                id=opt.id,
                option_id=opt.id,
                text=opt.text,
                vote_count=cnt,
                votes=cnt,
                percentage=percentage,
            )
        )

    # 4. Fetch authenticated voter breakdown if allowed by show_voters OR requester is creator
    is_creator = current_user is not None and current_user.id == poll.creator_id
    can_view_voters = poll.show_voters or is_creator

    voters: Optional[list[VoterInfo]] = None
    if can_view_voters:
        voter_stmt = (
            select(User.username, Option.id, Option.text, VoteRecord.created_at)
            .join(User, VoteRecord.user_id == User.id)
            .join(Option, VoteRecord.option_id == Option.id)
            .where(VoteRecord.poll_id == poll_id)
            .order_by(VoteRecord.created_at.desc())
        )
        voter_res = await db.execute(voter_stmt)
        voters = [
            VoterInfo(
                username=row[0],
                option_id=row[1],
                option_text=row[2],
                voted_at=row[3],
            )
            for row in voter_res.all()
        ]

    return PollAnalyticsResponse(
        poll_id=poll.id,
        title=poll.title,
        is_active=poll.is_active,
        total_votes=total_votes,
        unique_voters=unique_voters,
        options=options_analytics,
        show_voters=poll.show_voters,
        voters=voters,
    )


@router.get(
    "/users/me/history",
    response_model=UserHistoryResponse,
    summary="Get authenticated user's voting history (alias)",
)
async def get_my_voting_history_alias(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Returns the voting history of the authenticated user."""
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
