import uuid
from datetime import datetime
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class ChatAttachmentInput(BaseModel):
    id: Optional[str] = None
    name: str = Field(..., max_length=255)
    mime_type: Optional[str] = None
    size_bytes: Optional[int] = None
    kind: Literal["image", "doc", "audio", "link"]
    url: str = Field(..., max_length=2000)


class ChatContextRefInput(BaseModel):
    resource_type: Literal["project", "research", "competition"]
    resource_id: str
    title: str = Field(..., max_length=255)


class CreateDmRequest(BaseModel):
    workspace_id: uuid.UUID
    peer_user_id: uuid.UUID


class CreateGroupRequest(BaseModel):
    workspace_id: uuid.UUID
    title: str = Field(..., min_length=1, max_length=160)
    member_ids: List[uuid.UUID] = Field(default_factory=list)


class SendMessageRequest(BaseModel):
    content: str = Field(default="", max_length=10000)
    message_type: Literal["text", "audio", "attachment", "context"] = "text"
    attachments: List[ChatAttachmentInput] = Field(default_factory=list)
    context_refs: List[ChatContextRefInput] = Field(default_factory=list)
    mentions: List[uuid.UUID] = Field(default_factory=list)


class MuteThreadRequest(BaseModel):
    is_muted: bool


class MuteUserRequest(BaseModel):
    workspace_id: uuid.UUID
    target_user_id: uuid.UUID
    is_muted: bool


class PresenceSettingsUpdate(BaseModel):
    show_online_status: Optional[bool] = None
    show_last_seen: Optional[bool] = None
    show_read_receipts: Optional[bool] = None


class ChatAttachmentUploadRequest(BaseModel):
    workspace_id: uuid.UUID
    filename: str = Field(..., min_length=1, max_length=255)
    mime_type: str = Field(..., min_length=1, max_length=120)
    kind: Literal["image", "doc", "audio"]
    data_base64: str = Field(..., min_length=1)


class ChatMemberPresence(BaseModel):
    user_id: str
    display_name: str
    email: Optional[str] = None
    role: Optional[str] = None
    is_online: Optional[bool] = None  # None when hidden by privacy
    last_seen_at: Optional[datetime] = None  # None when hidden by privacy
    presence_hidden: bool = False
    is_muted_by_me: bool = False
