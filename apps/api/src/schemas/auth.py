import uuid
from pydantic import BaseModel, EmailStr, Field
from typing import Optional


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    display_name: str = Field(min_length=2, max_length=100)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    refresh_token: str
    expires_in: int


class RefreshTokenRequest(BaseModel):
    refresh_token: str


class PrivateMemberProvisionRequest(BaseModel):
    display_name: str = Field(min_length=2, max_length=100)
    role: str = "member"  # Base role in workspace
    expires_in_days: int = Field(default=7, ge=1, le=30)


class PrivateMemberProvisionResponse(BaseModel):
    user_id: uuid.UUID
    member_identifier: str
    invitation_secret: str
    activation_url: str
    expires_at: str


class PrivateMemberActivateRequest(BaseModel):
    invitation_secret: str
    password: str = Field(min_length=8, max_length=128)
    display_name: Optional[str] = None
