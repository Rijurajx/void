from typing import Annotated
from fastapi import APIRouter, Depends, status
from src.api.deps import get_auth_service
from src.services.auth_service import AuthService
from src.schemas.common import ResponseEnvelope
from src.schemas.auth import (
    RegisterRequest,
    LoginRequest,
    TokenResponse,
    RefreshTokenRequest,
    PrivateMemberActivateRequest
)
from src.schemas.user import UserResponse
from src.core.security import decode_token, create_access_token
from src.core.config import settings

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=ResponseEnvelope[UserResponse], status_code=status.HTTP_201_CREATED)
async def register(
    payload: RegisterRequest,
    auth_service: Annotated[AuthService, Depends(get_auth_service)]
):
    """Register a new standard user account with email and password."""
    user = await auth_service.register_standard_user(
        email=payload.email,
        password=payload.password,
        display_name=payload.display_name
    )
    return ResponseEnvelope(data=UserResponse.model_validate(user))


@router.post("/login", response_model=ResponseEnvelope[TokenResponse])
async def login(
    payload: LoginRequest,
    auth_service: Annotated[AuthService, Depends(get_auth_service)]
):
    """Authenticate email and password to receive signed JWT access and refresh tokens."""
    tokens = await auth_service.authenticate_user(
        email=payload.email,
        password=payload.password
    )
    return ResponseEnvelope(data=tokens)


@router.post("/refresh", response_model=ResponseEnvelope[TokenResponse])
async def refresh_token(payload: RefreshTokenRequest):
    """Issue a new access token using an unexpired refresh token."""
    decoded = decode_token(payload.refresh_token)
    if decoded.get("type") != "refresh":
        return ResponseEnvelope(success=False, error={"code": "INVALID_TOKEN", "message": "Expected refresh token"})

    user_id = decoded.get("sub")
    new_access_token = create_access_token(subject=str(user_id))
    return ResponseEnvelope(
        data=TokenResponse(
            access_token=new_access_token,
            refresh_token=payload.refresh_token,
            expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
        )
    )


@router.post("/private/activate", response_model=ResponseEnvelope[TokenResponse])
async def activate_private_member(
    user_id: str,
    payload: PrivateMemberActivateRequest,
    auth_service: Annotated[AuthService, Depends(get_auth_service)]
):
    """Activate an owner-provisioned Workspace-Scoped Private Member identity."""
    import uuid
    tokens = await auth_service.activate_private_member(
        user_id=uuid.UUID(user_id),
        invitation_secret=payload.invitation_secret,
        new_password=payload.password,
        display_name=payload.display_name
    )
    return ResponseEnvelope(data=tokens)
