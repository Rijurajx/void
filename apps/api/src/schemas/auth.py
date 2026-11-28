import uuid
from pydantic import BaseModel, EmailStr, Field, model_validator
from typing import Literal, Optional


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    confirm_password: str = Field(min_length=8, max_length=128)
    display_name: str = Field(min_length=2, max_length=100)

    @model_validator(mode="after")
    def passwords_match(self) -> "RegisterRequest":
        if self.password != self.confirm_password:
            raise ValueError("Passwords do not match")
        return self


class RegisterResponse(BaseModel):
    user_id: uuid.UUID
    email: EmailStr
    message: str
    requires_verification: bool = True


class VerifyEmailRequest(BaseModel):
    token: Optional[str] = None
    supabase_access_token: Optional[str] = None

    @model_validator(mode="after")
    def require_one_token(self) -> "VerifyEmailRequest":
        if not self.token and not self.supabase_access_token:
            raise ValueError("Either token or supabase_access_token must be provided")
        return self


class ResendVerificationRequest(BaseModel):
    email: EmailStr


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    refresh_token: str
    expires_in: int
    has_workspace: bool = False


class RefreshTokenRequest(BaseModel):
    refresh_token: str


class PrivateMemberProvisionRequest(BaseModel):
    display_name: str = Field(min_length=2, max_length=100)
    role: Literal["co_owner", "admin", "member", "guest"] = "member"  # Base role in workspace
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
