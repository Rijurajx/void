import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, ConfigDict, Field


class ResearchPageItem(BaseModel):
    id: str
    title: Optional[str] = None
    html: str = ""
    markdown: Optional[str] = None


class ResearchMarkdownPageInput(BaseModel):
    title: Optional[str] = None
    markdown: str = ""


class ResearchCreate(BaseModel):
    title: str = Field(min_length=1, max_length=250)
    summary: Optional[str] = None
    project_id: Optional[uuid.UUID] = None
    competition_id: Optional[uuid.UUID] = None
    pages: List[ResearchPageItem] = Field(default_factory=list)
    markdown: Optional[str] = None
    markdown_pages: Optional[List[ResearchMarkdownPageInput]] = None


class ResearchUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=250)
    summary: Optional[str] = None
    project_id: Optional[uuid.UUID] = None
    competition_id: Optional[uuid.UUID] = None
    clear_project: bool = False
    clear_competition: bool = False
    pages: Optional[List[ResearchPageItem]] = None
    markdown: Optional[str] = None
    markdown_pages: Optional[List[ResearchMarkdownPageInput]] = None


class ResearchResponse(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    project_id: Optional[uuid.UUID] = None
    competition_id: Optional[uuid.UUID] = None
    project_name: Optional[str] = None
    competition_name: Optional[str] = None
    title: str
    slug: str
    summary: Optional[str] = None
    pages: List[Dict[str, Any]]
    created_by: uuid.UUID
    created_at: datetime
    updated_at: datetime
    my_role: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class ResearchMemberGrantRequest(BaseModel):
    user_id: uuid.UUID
    role: str = "viewer"
