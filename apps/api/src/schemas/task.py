import uuid
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field, ConfigDict


class TaskCreate(BaseModel):
    workspace_id: uuid.UUID
    project_id: Optional[uuid.UUID] = None
    competition_id: Optional[uuid.UUID] = None
    parent_task_id: Optional[uuid.UUID] = None
    title: str = Field(min_length=1, max_length=255)
    description: Optional[str] = None
    status: str = "not_started"
    priority: str = "medium"
    estimated_minutes: Optional[int] = Field(default=None, ge=0)
    due_date: Optional[datetime] = None
    assignee_id: Optional[uuid.UUID] = None


class TaskUpdate(BaseModel):
    project_id: Optional[uuid.UUID] = None
    competition_id: Optional[uuid.UUID] = None
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    estimated_minutes: Optional[int] = Field(default=None, ge=0)
    actual_minutes: Optional[int] = Field(default=None, ge=0)
    due_date: Optional[datetime] = None
    sort_order: Optional[int] = None
    assignee_id: Optional[uuid.UUID] = None


class TaskResponse(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    project_id: Optional[uuid.UUID] = None
    project_name: Optional[str] = None
    competition_id: Optional[uuid.UUID] = None
    competition_name: Optional[str] = None
    parent_task_id: Optional[uuid.UUID] = None
    title: str
    description: Optional[str] = None
    status: str
    priority: str
    estimated_minutes: Optional[int] = None
    actual_minutes: Optional[int] = None
    due_date: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    sort_order: int
    created_by: uuid.UUID
    assignee_id: Optional[uuid.UUID] = None
    assignee_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TaskDependencyCreate(BaseModel):
    prerequisite_task_id: uuid.UUID
    dependency_type: str = "blocks"


class TaskDependencyResponse(BaseModel):
    id: uuid.UUID
    dependent_task_id: uuid.UUID
    prerequisite_task_id: uuid.UUID
    dependency_type: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ProjectProgressResponse(BaseModel):
    project_id: uuid.UUID
    strategy: str
    progress_percent: int
    total_tasks: int
    completed_tasks: int
