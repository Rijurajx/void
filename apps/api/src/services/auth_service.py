import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException, status
from src.models.user import User, AuthIdentity, PrivateMemberCredential
from src.models.workspace import WorkspaceMembership
from src.core.security import hash_password, verify_password, generate_secure_token, create_access_token, create_refresh_token
from src.core.config import settings
from src.schemas.auth import TokenResponse, PrivateMemberProvisionResponse


class AuthService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def register_standard_user(self, email: str, password: str, display_name: str) -> User:
        """Register a standard platform user with email and Argon2id password."""
        # Check existing
        result = await self.db.execute(select(User).where(User.email == email))
        if result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A user with this email already exists"
            )

        user = User(
            email=email,
            display_name=display_name,
            is_private_member=False,
            scoped_workspace_id=None
        )
        self.db.add(user)
        await self.db.flush()

        identity = AuthIdentity(
            user_id=user.id,
            provider="email_password",
            provider_user_id=email,
            password_hash=hash_password(password)
        )
        self.db.add(identity)
        await self.db.flush()
        return user

    async def authenticate_user(self, email: str, password: str) -> TokenResponse:
        """Authenticate user credentials and issue signed JWTs."""
        stmt = (
            select(User, AuthIdentity)
            .join(AuthIdentity, AuthIdentity.user_id == User.id)
            .where(AuthIdentity.provider == "email_password", AuthIdentity.provider_user_id == email)
        )
        result = await self.db.execute(stmt)
        record = result.first()
        if not record:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password"
            )

        user, identity = record
        if not identity.password_hash or not verify_password(password, identity.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password"
            )

        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="User account is deactivated"
            )

        access_token = create_access_token(
            subject=str(user.id),
            scoped_workspace_id=str(user.scoped_workspace_id) if user.scoped_workspace_id else None,
            is_private_member=user.is_private_member
        )
        refresh_token = create_refresh_token(subject=str(user.id))

        return TokenResponse(
            access_token=access_token,
            refresh_token=refresh_token,
            expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
        )

    async def provision_private_member(
        self,
        workspace_id: uuid.UUID,
        created_by_user_id: uuid.UUID,
        display_name: str,
        role: str = "member",
        expires_in_days: int = 7
    ) -> PrivateMemberProvisionResponse:
        """
        Provision an isolated Workspace-Scoped Private Member identity.
        Generates a high-entropy activation token for zero-friction invitation.
        """
        # Create private user anchored strictly to workspace
        user = User(
            display_name=display_name,
            is_private_member=True,
            scoped_workspace_id=workspace_id
        )
        self.db.add(user)
        await self.db.flush()

        # Workspace membership
        membership = WorkspaceMembership(
            workspace_id=workspace_id,
            user_id=user.id,
            role=role
        )
        self.db.add(membership)

        # Generate invitation secret and store Argon2id hash
        raw_secret = generate_secure_token(24)
        secret_hash = hash_password(raw_secret)
        expires_at = datetime.now(timezone.utc) + timedelta(days=expires_in_days)

        cred = PrivateMemberCredential(
            user_id=user.id,
            workspace_id=workspace_id,
            invitation_secret_hash=secret_hash,
            expires_at=expires_at,
            must_change_password=True,
            created_by=created_by_user_id
        )
        self.db.add(cred)
        await self.db.flush()

        activation_url = f"{settings.FRONTEND_ORIGIN}/join/private?id={user.id}&token={raw_secret}"

        return PrivateMemberProvisionResponse(
            user_id=user.id,
            member_identifier=f"pm_{str(user.id)[:8]}",
            invitation_secret=raw_secret,
            activation_url=activation_url,
            expires_at=expires_at.isoformat()
        )

    async def activate_private_member(
        self,
        user_id: uuid.UUID,
        invitation_secret: str,
        new_password: str,
        display_name: Optional[str] = None
    ) -> TokenResponse:
        """Private member activates credentials, sets password, and logs in."""
        stmt = select(PrivateMemberCredential).where(PrivateMemberCredential.user_id == user_id)
        result = await self.db.execute(stmt)
        cred = result.scalar_one_or_none()

        if not cred:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invitation not found")

        if datetime.now(timezone.utc) > cred.expires_at:
            raise HTTPException(status_code=status.HTTP_410_GONE, detail="Invitation secret has expired")

        if not verify_password(invitation_secret, cred.invitation_secret_hash):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid invitation token")

        # Fetch user
        user = await self.db.get(User, user_id)
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

        if display_name:
            user.display_name = display_name

        # Create auth identity for future password logins
        identity = AuthIdentity(
            user_id=user.id,
            provider="email_password",
            provider_user_id=f"pm_{str(user.id)}",
            password_hash=hash_password(new_password)
        )
        self.db.add(identity)
        cred.must_change_password = False
        await self.db.flush()

        access_token = create_access_token(
            subject=str(user.id),
            scoped_workspace_id=str(user.scoped_workspace_id),
            is_private_member=True
        )
        refresh_token = create_refresh_token(subject=str(user.id))

        return TokenResponse(
            access_token=access_token,
            refresh_token=refresh_token,
            expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
        )
