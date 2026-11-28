import uuid
from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, EmailStr, Field, ConfigDict


class WorkspaceCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    slug: str = Field(min_length=2, max_length=100)
    description: Optional[str] = None
    default_timezone: str = "UTC"


class WorkspaceUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    description: Optional[str] = None
    default_timezone: Optional[str] = None
    allow_private_members: Optional[bool] = None


class WorkspaceResponse(BaseModel):
    id: uuid.UUID
    name: str
    slug: str
    description: Optional[str] = None
    owner_id: uuid.UUID
    allow_private_members: bool
    default_timezone: str
    created_at: datetime
    my_role: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class WorkspaceMembershipResponse(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    user_id: uuid.UUID
    role: str
    display_name: Optional[str] = None
    email: Optional[str] = None
    is_private_member: bool = False
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class WorkspaceInviteRequest(BaseModel):
    email: EmailStr
    role: Literal["co_owner", "admin", "member", "guest"] = "member"


class WorkspaceMemberRoleUpdate(BaseModel):
    role: Literal["owner", "co_owner", "admin", "member", "guest"]
    new_owner_user_id: Optional[uuid.UUID] = None


class WorkspaceInviteResponse(BaseModel):
    invitation_id: uuid.UUID
    email: EmailStr
    workspace_id: uuid.UUID
    invitation_url: str
    email_sent: bool
    expires_at: datetime


class WorkspaceAcceptInviteRequest(BaseModel):
    token: str


class WorkspaceInviteInspectResponse(BaseModel):
    workspace_id: uuid.UUID
    workspace_name: str
    inviter_name: str
    invited_email: str
    role: str
    status: str  # 'valid', 'expired', 'accepted', 'declined'
    user_exists: bool
