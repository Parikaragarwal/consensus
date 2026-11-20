import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class SurveyCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255, description="Survey title")
    description: Optional[str] = Field(None, description="Optional description of the survey")


class SurveyPollItem(BaseModel):
    id: uuid.UUID
    title: str
    position: Optional[int] = None
    is_active: bool

    model_config = ConfigDict(from_attributes=True)


class SurveyResponse(BaseModel):
    id: uuid.UUID
    creator_id: uuid.UUID
    title: str
    description: Optional[str] = None
    created_at: datetime
    polls: list[SurveyPollItem] = []

    model_config = ConfigDict(from_attributes=True)
