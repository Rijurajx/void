import uuid
from datetime import datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, Field, ConfigDict


class StickyNoteLink(BaseModel):
    label: str = Field(min_length=1, max_length=120)
    url: str = Field(min_length=1, max_length=1000)


class StickyNoteAttachment(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    url: str = Field(min_length=1, max_length=1000)


class StickyNoteCreate(BaseModel):
    resource_type: Literal["project", "competition"]
    resource_id: uuid.UUID
    title: str = Field(min_length=1, max_length=200)
    description: Optional[str] = None
    links: List[StickyNoteLink] = Field(default_factory=list)
    attachments: List[StickyNoteAttachment] = Field(default_factory=list)
    color: str = Field(default="#fef08a", pattern=r"^#[0-9a-fA-F]{6}$")


class StickyNoteUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = None
    links: Optional[List[StickyNoteLink]] = None
    attachments: Optional[List[StickyNoteAttachment]] = None
    color: Optional[str] = Field(default=None, pattern=r"^#[0-9a-fA-F]{6}$")


class StickyNoteResponse(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    resource_type: str
    resource_id: uuid.UUID
    title: str
    description: Optional[str] = None
    links: List[StickyNoteLink] = Field(default_factory=list)
    attachments: List[StickyNoteAttachment] = Field(default_factory=list)
    color: str
    created_by: uuid.UUID
    author_name: str = "Member"
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
