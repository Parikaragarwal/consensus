import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from redis.asyncio import Redis
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from consensus.api.deps import get_current_user
from consensus.core.database import get_db
from consensus.core.redis import get_redis
from consensus.models.poll import Option, Poll
from consensus.models.survey import Survey
from consensus.models.user import User
from consensus.schemas.poll import OptionResponse
from consensus.schemas.survey import SurveyCreate, SurveyPollItem, SurveyResponse

router = APIRouter(prefix="/api/v1/surveys", tags=["Surveys"])


@router.post("", response_model=SurveyResponse, status_code=status.HTTP_201_CREATED)
async def create_survey(
    payload: SurveyCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    redis: Redis = Depends(get_redis),
):
    """Creates a new Survey container and its grouped polls."""
    survey = Survey(
        creator_id=current_user.id,
        title=payload.title,
        description=payload.description,
    )
    db.add(survey)
    await db.flush()

    poll_items: list[SurveyPollItem] = []
    for idx, poll_data in enumerate(payload.polls):
        poll = Poll(
            creator_id=current_user.id,
            survey_id=survey.id,
            position=idx,
            title=poll_data.title,
            is_active=True,
            allow_multiple=poll_data.allow_multiple,
            auth_required=poll_data.auth_required,
            show_voters=poll_data.show_voters,
        )
        for opt_data in poll_data.options:
            poll.options.append(Option(text=opt_data.text, vote_count=0))
        db.add(poll)
        await db.flush()

        # Warm Redis tally hash
        tally_key = f"poll:{poll.id}:tally"
        initial_tallies = {str(opt.id): "0" for opt in poll.options}
        if initial_tallies:
            await redis.hset(tally_key, mapping=initial_tallies)

        poll_items.append(
            SurveyPollItem(
                id=poll.id,
                title=poll.title,
                description=poll.description,
                position=poll.position,
                is_active=poll.is_active,
                allow_multiple=poll.allow_multiple,
                auth_required=poll.auth_required,
                show_voters=poll.show_voters,
                options=[OptionResponse.model_validate(opt) for opt in poll.options],
                total_votes=0,
                tallies={str(opt.id): 0 for opt in poll.options},
            )
        )

    await db.commit()
    await db.refresh(survey, attribute_names=["id", "created_at"])

    return SurveyResponse(
        id=survey.id,
        creator_id=survey.creator_id,
        title=survey.title,
        description=survey.description,
        created_at=survey.created_at,
        polls=poll_items,
    )


@router.get("/{survey_id}", response_model=SurveyResponse)
async def get_survey(
    survey_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    redis: Redis = Depends(get_redis),
):
    """Retrieves a Survey by its UUID, including all grouped polls and options."""
    stmt = (
        select(Survey)
        .options(selectinload(Survey.polls).selectinload(Poll.options))
        .where(Survey.id == survey_id)
    )
    result = await db.execute(stmt)
    survey = result.scalar_one_or_none()

    if survey is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Survey '{survey_id}' not found.",
        )

    # Sort grouped polls by position, then created_at
    sorted_polls = sorted(
        survey.polls,
        key=lambda p: (p.position is None, p.position or 0, p.created_at),
    )

    poll_items: list[SurveyPollItem] = []
    for p in sorted_polls:
        raw_tallies = await redis.hgetall(f"poll:{p.id}:tally")
        live_tallies = (
            {opt_id: int(cnt) for opt_id, cnt in raw_tallies.items()}
            if raw_tallies
            else {str(opt.id): opt.vote_count for opt in p.options}
        )
        total_votes = sum(live_tallies.values())
        poll_items.append(
            SurveyPollItem(
                id=p.id,
                title=p.title,
                description=p.description,
                position=p.position,
                is_active=p.is_active,
                allow_multiple=p.allow_multiple,
                auth_required=p.auth_required,
                show_voters=p.show_voters,
                options=[OptionResponse.model_validate(opt) for opt in p.options],
                total_votes=total_votes,
                tallies=live_tallies,
            )
        )

    return SurveyResponse(
        id=survey.id,
        creator_id=survey.creator_id,
        title=survey.title,
        description=survey.description,
        created_at=survey.created_at,
        polls=poll_items,
    )
