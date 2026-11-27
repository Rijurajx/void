import uuid
from datetime import date, datetime
from typing import Optional, Any, Dict
from pydantic import BaseModel, Field, ConfigDict


class ProjectCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    slug: str = Field(min_length=2, max_length=150)
    short_description: Optional[str] = None
    purpose: Optional[str] = None
    github_url: Optional[str] = None
    deployment_url: Optional[str] = None
    demo_video_url: Optional[str] = None
    docs_url: Optional[str] = None
    pitch_deck_url: Optional[str] = None
    figma_url: Optional[str] = None
    tech_stack: Optional[str] = None
    readme_markdown: Optional[str] = None
    priority: str = "medium"
    progress_strategy: str = "task_ratio"
    start_date: Optional[date] = None
    target_date: Optional[date] = None
    custom_field_values: Dict[str, Any] = Field(default_factory=dict)


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    short_description: Optional[str] = None
    purpose: Optional[str] = None
    github_url: Optional[str] = None
    deployment_url: Optional[str] = None
    demo_video_url: Optional[str] = None
    docs_url: Optional[str] = None
    pitch_deck_url: Optional[str] = None
    figma_url: Optional[str] = None
    tech_stack: Optional[str] = None
    readme_markdown: Optional[str] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    progress_strategy: Optional[str] = None
    manual_progress_percent: Optional[int] = Field(default=None, ge=0, le=100)
    start_date: Optional[date] = None
    target_date: Optional[date] = None
    custom_field_values: Optional[Dict[str, Any]] = None


class ProjectResponse(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    name: str
    slug: str
    short_description: Optional[str] = None
    purpose: Optional[str] = None
    github_url: Optional[str] = None
    deployment_url: Optional[str] = None
    demo_video_url: Optional[str] = None
    docs_url: Optional[str] = None
    pitch_deck_url: Optional[str] = None
    figma_url: Optional[str] = None
    tech_stack: Optional[str] = None
    readme_markdown: Optional[str] = None
    status: str
    priority: str
    progress_strategy: str
    manual_progress_percent: Optional[int] = None
    collaboration_mode: str
    start_date: Optional[date] = None
    target_date: Optional[date] = None
    completed_at: Optional[datetime] = None
    custom_field_values: Dict[str, Any]
    created_by: uuid.UUID
    created_at: datetime
    my_role: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class ProjectMemberGrantRequest(BaseModel):
    user_id: uuid.UUID
    role: str = "viewer"  # 'viewer', 'contributor', 'editor', 'reviewer', 'maintainer'


class ResourceMemberResponse(BaseModel):
    grant_id: uuid.UUID
    user_id: uuid.UUID
    display_name: str
    email: Optional[str] = None
    is_private_member: bool
    role: str
    is_inherited: bool
