import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from consensus.schemas.poll import OptionCreate, OptionResponse


class SurveyPollCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255, description="Question title")
    options: list[OptionCreate] = Field(..., min_length=2, max_length=50, description="Choices")
    allow_multiple: bool = Field(False, description="Allow multi-choice")
    auth_required: bool = Field(False, description="Require authentication")
    show_voters: bool = Field(False, description="Public voter audit")


class SurveyCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255, description="Survey title")
    description: Optional[str] = Field(None, description="Optional description of the survey")
    polls: list[SurveyPollCreate] = Field(default_factory=list, description="Questions inside survey")


class SurveyPollItem(BaseModel):
    id: uuid.UUID
    title: str
    description: Optional[str] = None
    position: Optional[int] = None
    is_active: bool
    allow_multiple: bool = False
    auth_required: bool = False
    show_voters: bool = False
    options: list[OptionResponse] = []
    total_votes: Optional[int] = 0
    tallies: Optional[dict[str, int]] = None

    model_config = ConfigDict(from_attributes=True)


class SurveyResponse(BaseModel):
    id: uuid.UUID
    creator_id: uuid.UUID
    title: str
    description: Optional[str] = None
    created_at: datetime
    polls: list[SurveyPollItem] = []

    model_config = ConfigDict(from_attributes=True)
