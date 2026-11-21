import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, model_validator


class OptionCreate(BaseModel):
    text: str = Field(..., min_length=1, max_length=255, description="Option display text")


class OptionResponse(BaseModel):
    id: uuid.UUID
    poll_id: uuid.UUID
    text: str
    vote_count: int

    model_config = ConfigDict(from_attributes=True)


class PollCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255, description="Poll question or title")
    description: Optional[str] = Field(None, description="Optional poll description")
    survey_id: Optional[uuid.UUID] = Field(None, description="Optional parent survey UUID")
    position: Optional[int] = Field(None, description="Order index within parent survey")

    auth_required: bool = Field(False, description="Whether voting requires authentication")
    allow_multiple: bool = Field(False, description="Allow selecting multiple options")
    show_voters: bool = Field(False, description="Allow voters to see participant identities")
    is_active: bool = Field(True, description="Whether voting is open")

    starts_at: Optional[datetime] = Field(None, description="Scheduled start timestamp (UTC)")
    expires_at: Optional[datetime] = Field(None, description="Scheduled expiration timestamp (UTC)")

    options: list[OptionCreate] = Field(
        ...,
        min_length=2,
        max_length=50,
        description="List of options (minimum 2, maximum 50)",
    )

    @model_validator(mode="after")
    def validate_dates(self) -> "PollCreate":
        if self.starts_at and self.expires_at and self.expires_at <= self.starts_at:
            raise ValueError("expires_at must be strictly after starts_at")
        return self


class PollStatusUpdate(BaseModel):
    is_active: bool = Field(..., description="Set poll active/inactive status")


class PollUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=255, description="Updated poll title")
    description: Optional[str] = Field(None, description="Updated description")
    is_active: Optional[bool] = Field(None, description="Open/close voting")
    auth_required: Optional[bool] = Field(None, description="Require sign-in")
    show_voters: Optional[bool] = Field(None, description="Public voter audit trail")
    starts_at: Optional[datetime] = Field(None, description="Updated start timestamp (UTC)")
    expires_at: Optional[datetime] = Field(None, description="Updated expiration timestamp (UTC)")
    clear_starts_at: Optional[bool] = Field(False, description="Clear start timestamp")
    clear_expires_at: Optional[bool] = Field(False, description="Clear expiration timestamp")


class PollResponse(BaseModel):
    id: uuid.UUID
    creator_id: uuid.UUID
    survey_id: Optional[uuid.UUID] = None
    position: Optional[int] = None
    title: str
    description: Optional[str] = None

    auth_required: bool
    allow_multiple: bool
    show_voters: bool
    is_active: bool

    starts_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None
    created_at: datetime

    options: list[OptionResponse] = []
    live_tallies: Optional[dict[str, int]] = None

    model_config = ConfigDict(from_attributes=True)


class VoteRequest(BaseModel):
    option_ids: list[uuid.UUID] = Field(
        ...,
        min_length=1,
        description="List of selected option UUIDs (single item if allow_multiple=False)",
    )


class VoteResponse(BaseModel):
    poll_id: uuid.UUID
    chosen_option_ids: list[uuid.UUID]
    live_tallies: dict[str, int]
    total_votes: int
    is_swap: bool


class OptionAnalytics(BaseModel):
    id: uuid.UUID
    option_id: Optional[uuid.UUID] = None
    text: str
    vote_count: int
    votes: Optional[int] = None
    percentage: float = Field(..., description="Percentage of total votes (0.0 to 100.0)")

    @model_validator(mode="after")
    def sync_compat_fields(self) -> "OptionAnalytics":
        if self.option_id is None:
            self.option_id = self.id
        if self.votes is None:
            self.votes = self.vote_count
        return self


class VoterInfo(BaseModel):
    username: str
    option_id: uuid.UUID
    option_text: str
    voted_at: datetime


class PollAnalyticsResponse(BaseModel):
    poll_id: uuid.UUID
    title: str
    is_active: bool
    total_votes: int
    unique_voters: int = Field(0, description="Total unique participant fingerprints/users")
    options: list[OptionAnalytics]
    show_voters: bool
    voters: Optional[list[VoterInfo]] = None


class UserVoteHistoryItem(BaseModel):
    poll_id: uuid.UUID
    poll_title: str
    option_id: uuid.UUID
    option_text: str
    voted_at: datetime


class UserHistoryResponse(BaseModel):
    user_id: uuid.UUID
    total_votes_cast: int
    history: list[UserVoteHistoryItem]
