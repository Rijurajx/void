import uuid
from datetime import datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, Field


class DiscoverSourceCreate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=120)
    url: str = Field(..., min_length=4, max_length=1000)
    is_active: bool = True


class DiscoverSourceUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=120)
    url: Optional[str] = Field(default=None, min_length=4, max_length=1000)
    is_active: Optional[bool] = None


class DiscoverSourceResponse(BaseModel):
    id: uuid.UUID
    name: str
    url: str
    is_active: bool
    last_synced_at: Optional[datetime] = None
    last_sync_status: Optional[str] = None
    last_sync_error: Optional[str] = None
    last_item_count: int = 0
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class DiscoverItemResponse(BaseModel):
    id: uuid.UUID
    source_id: Optional[uuid.UUID] = None
    source_name: str
    source_url: str
    title: str
    event_url: str
    organizer: Optional[str] = None
    summary: Optional[str] = None
    prize_pool: Optional[str] = None
    format: str
    location: Optional[str] = None
    deadline_at: Optional[datetime] = None
    start_at: Optional[datetime] = None
    published_at: Optional[datetime] = None
    discovered_at: datetime
    days_left: Optional[int] = None
    tags: List[str] = Field(default_factory=list)
    status: str
    imported_competition_id: Optional[uuid.UUID] = None

    model_config = {"from_attributes": True}


class DiscoverInterestUpdate(BaseModel):
    status: Literal["new", "interested", "not_interested"]


class DiscoverTrackRequest(BaseModel):
    workspace_id: uuid.UUID


class DiscoverSyncResponse(BaseModel):
    sources_synced: int
    items_discovered: int
    items_updated: int
    errors: List[str] = Field(default_factory=list)
