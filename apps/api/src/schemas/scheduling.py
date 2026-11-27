import uuid
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field, ConfigDict


class CalendarEventCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: Optional[str] = None
    event_type: str = "meeting"
    start_at: datetime
    end_at: Optional[datetime] = None
    all_day: bool = False
    timezone: str = "UTC"


class CalendarEventResponse(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    title: str
    description: Optional[str] = None
    event_type: str
    start_at: datetime
    end_at: Optional[datetime] = None
    all_day: bool
    timezone: str
    created_by: uuid.UUID
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ProjectedCalendarItem(BaseModel):
    id: str
    source_id: uuid.UUID
    source_type: str  # 'task', 'competition_deadline', 'competition_registration', 'round', 'event'
    title: str
    start_at: datetime
    end_at: Optional[datetime] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    timezone: str = "UTC"
    url: Optional[str] = None


class ConflictWarning(BaseModel):
    severity: str  # 'warning', 'danger'
    kind: str  # 'overlapping_hackathons', 'deadline_spike', 'overdue_task'
    title: str
    description: str


class ReminderCreate(BaseModel):
    resource_type: str = "custom"
    resource_id: Optional[uuid.UUID] = None
    title: str = Field(min_length=1, max_length=200)
    remind_at: datetime
    channel: str = "in_app"


class ReminderResponse(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    user_id: uuid.UUID
    resource_type: str
    resource_id: Optional[uuid.UUID] = None
    title: str
    remind_at: datetime
    channel: str
    status: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class NotificationResponse(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    user_id: uuid.UUID
    title: str
    body: Optional[str] = None
    resource_type: Optional[str] = None
    resource_id: Optional[uuid.UUID] = None
    is_read: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
