import uuid
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict


class UserResponse(BaseModel):
    id: uuid.UUID
    email: Optional[str] = None
    display_name: str
    avatar_url: Optional[str] = None
    is_private_member: bool
    is_email_verified: bool
    scoped_workspace_id: Optional[uuid.UUID] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
