import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from consensus.api.deps import get_current_user
from consensus.core.database import get_db
from consensus.models.poll import Poll
from consensus.models.survey import Survey
from consensus.models.user import User
from consensus.schemas.survey import SurveyCreate, SurveyPollItem, SurveyResponse

router = APIRouter(prefix="/api/v1/surveys", tags=["Surveys"])


@router.post("", response_model=SurveyResponse, status_code=status.HTTP_201_CREATED)
async def create_survey(
    payload: SurveyCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Creates a new Survey container owned by the authenticated user."""
    survey = Survey(
        creator_id=current_user.id,
        title=payload.title,
        description=payload.description,
    )
    db.add(survey)
    await db.commit()
    await db.refresh(survey, attribute_names=["id", "created_at"])

    return SurveyResponse(
        id=survey.id,
        creator_id=survey.creator_id,
        title=survey.title,
        description=survey.description,
        created_at=survey.created_at,
        polls=[],
    )


@router.get("/{survey_id}", response_model=SurveyResponse)
async def get_survey(
    survey_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
):
    """Retrieves a Survey by its UUID, including all grouped polls."""
    stmt = (
        select(Survey)
        .options(selectinload(Survey.polls))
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

    return SurveyResponse(
        id=survey.id,
        creator_id=survey.creator_id,
        title=survey.title,
        description=survey.description,
        created_at=survey.created_at,
        polls=[SurveyPollItem.model_validate(p) for p in sorted_polls],
    )
