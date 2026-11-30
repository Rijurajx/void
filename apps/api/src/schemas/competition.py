import uuid
from datetime import datetime
from typing import Optional, List, Any, Dict
from pydantic import BaseModel, Field, ConfigDict


class CompetitionCreate(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    slug: str = Field(min_length=2, max_length=200)
    organizer: Optional[str] = None
    short_description: Optional[str] = None
    official_website: Optional[str] = None
    registration_url: Optional[str] = None
    submission_url: Optional[str] = None
    status: str = "discovered"
    format: str = "online"
    location: Optional[str] = None
    timezone: str = "UTC"
    registration_deadline: Optional[datetime] = None
    competition_start_at: Optional[datetime] = None
    competition_end_at: Optional[datetime] = None
    submission_deadline: Optional[datetime] = None
    prize_pool: Optional[str] = None
    rules_summary: Optional[str] = None
    judging_criteria: Optional[str] = None
    team_size_min: int = Field(default=1, ge=1)
    team_size_max: int = Field(default=4, ge=1)
    custom_field_values: Dict[str, Any] = Field(default_factory=dict)


class CompetitionUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=200)
    organizer: Optional[str] = None
    short_description: Optional[str] = None
    official_website: Optional[str] = None
    registration_url: Optional[str] = None
    submission_url: Optional[str] = None
    status: Optional[str] = None
    format: Optional[str] = None
    location: Optional[str] = None
    submission_deadline: Optional[datetime] = None
    registration_deadline: Optional[datetime] = None
    competition_start_at: Optional[datetime] = None
    competition_end_at: Optional[datetime] = None
    prize_pool: Optional[str] = None
    rules_summary: Optional[str] = None
    judging_criteria: Optional[str] = None
    team_size_min: Optional[int] = Field(default=None, ge=1)
    team_size_max: Optional[int] = Field(default=None, ge=1)
    custom_field_values: Optional[Dict[str, Any]] = None


class TrackCreate(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    description: Optional[str] = None
    prize_details: Optional[str] = None
    is_selected: bool = False


class TrackResponse(BaseModel):
    id: uuid.UUID
    competition_id: uuid.UUID
    name: str
    description: Optional[str] = None
    prize_details: Optional[str] = None
    is_selected: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class RoundCreate(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    round_order: int = 1
    status: str = "upcoming"
    deadline: Optional[datetime] = None
    deliverables: Optional[str] = None


class RoundUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=150)
    round_order: Optional[int] = None
    status: Optional[str] = None
    deadline: Optional[datetime] = None
    deliverables: Optional[str] = None


class RoundResponse(BaseModel):
    id: uuid.UUID
    competition_id: uuid.UUID
    name: str
    round_order: int
    status: str
    deadline: Optional[datetime] = None
    deliverables: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class LinkedProjectSummary(BaseModel):
    link_id: uuid.UUID
    project_id: uuid.UUID
    project_name: str
    project_slug: str
    project_status: str
    inherit_permissions: bool


class SubmissionCreate(BaseModel):
    project_id: Optional[uuid.UUID] = None
    title: str = Field(min_length=2, max_length=200)
    repo_url: Optional[str] = None
    live_url: Optional[str] = None
    demo_video_url: Optional[str] = None
    pitch_deck_url: Optional[str] = None
    notes: Optional[str] = None


class SubmissionResponse(BaseModel):
    id: uuid.UUID
    competition_id: uuid.UUID
    project_id: Optional[uuid.UUID] = None
    title: str
    repo_url: Optional[str] = None
    live_url: Optional[str] = None
    demo_video_url: Optional[str] = None
    pitch_deck_url: Optional[str] = None
    notes: Optional[str] = None
    is_frozen: bool
    snapshot_payload: Dict[str, Any]
    content_hash: str
    submitted_by: uuid.UUID
    submitted_at: datetime

    model_config = ConfigDict(from_attributes=True)


class CompetitionResponse(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    name: str
    slug: str
    organizer: Optional[str] = None
    short_description: Optional[str] = None
    official_website: Optional[str] = None
    registration_url: Optional[str] = None
    submission_url: Optional[str] = None
    status: str
    format: str
    location: Optional[str] = None
    timezone: str
    registration_deadline: Optional[datetime] = None
    competition_start_at: Optional[datetime] = None
    competition_end_at: Optional[datetime] = None
    submission_deadline: Optional[datetime] = None
    prize_pool: Optional[str] = None
    rules_summary: Optional[str] = None
    judging_criteria: Optional[str] = None
    team_size_min: int
    team_size_max: int
    custom_field_values: Dict[str, Any] = Field(default_factory=dict)
    created_by: uuid.UUID
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class CompetitionDetailResponse(CompetitionResponse):
    my_role: Optional[str] = None
    tracks: List[TrackResponse] = []
    rounds: List[RoundResponse] = []
    linked_projects: List[LinkedProjectSummary] = []
    submissions: List[SubmissionResponse] = []


class CompetitionMemberGrantRequest(BaseModel):
    user_id: uuid.UUID
    role: str = "contributor"
