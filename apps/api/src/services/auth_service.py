import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional
from urllib.parse import quote
import httpx
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from fastapi import HTTPException, status
from src.models.user import User, AuthIdentity, PrivateMemberCredential, EmailVerificationToken
from src.models.workspace import WorkspaceMembership
from src.core.security import (
    hash_password,
    verify_password,
    generate_secure_token,
    hash_token_sha256,
    create_access_token,
    create_refresh_token,
)
from src.core.config import settings
from src.schemas.auth import TokenResponse, PrivateMemberProvisionResponse
from src.services.email_service import EmailService


class AuthService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def _user_has_workspace(self, user_id: uuid.UUID) -> bool:
        """Return True if the user owns or belongs to at least one workspace."""
        stmt = select(func.count(WorkspaceMembership.id)).where(WorkspaceMembership.user_id == user_id)
        res = await self.db.execute(stmt)
        return (res.scalar() or 0) > 0

    def _issue_tokens(self, user: User, has_workspace: bool) -> TokenResponse:
        access_token = create_access_token(
            subject=str(user.id),
            scoped_workspace_id=str(user.scoped_workspace_id) if user.scoped_workspace_id else None,
            is_private_member=user.is_private_member,
        )
        refresh_token = create_refresh_token(subject=str(user.id))
        return TokenResponse(
            access_token=access_token,
            refresh_token=refresh_token,
            expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            has_workspace=has_workspace,
        )

    async def _create_and_send_verification(self, user: User, raw_password: Optional[str] = None) -> None:
        # Use Supabase Auth's built-in email verification service when configured
        if settings.SUPABASE_URL and settings.SUPABASE_ANON_KEY and user.email:
            redirect_to = quote(f"{settings.FRONTEND_ORIGIN}/verify-email", safe="")
            headers = {
                "apikey": settings.SUPABASE_ANON_KEY,
                "Content-Type": "application/json",
            }
            async with httpx.AsyncClient(timeout=15.0) as client:
                if raw_password:
                    resp = await client.post(
                        f"{settings.SUPABASE_URL}/auth/v1/signup?redirect_to={redirect_to}",
                        headers=headers,
                        json={
                            "email": user.email,
                            "password": raw_password,
                            "data": {"void_user_id": str(user.id), "display_name": user.display_name},
                        },
                    )
                    if resp.status_code >= 400:
                        err_data = resp.json() if resp.content else {}
                        msg = err_data.get("msg") or err_data.get("error_description") or "Failed to trigger Supabase verification email"
                        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=msg)
                else:
                    resp = await client.post(
                        f"{settings.SUPABASE_URL}/auth/v1/resend?redirect_to={redirect_to}",
                        headers=headers,
                        json={"type": "signup", "email": user.email},
                    )
                    if resp.status_code >= 400:
                        err_data = resp.json() if resp.content else {}
                        msg = err_data.get("msg") or err_data.get("error_description") or "Failed to resend Supabase verification email"
                        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=msg)
            return

        # Fallback to internal token + SMTP/Resend/console
        raw_token = generate_secure_token(32)
        token_hash = hash_token_sha256(raw_token)
        expires_at = datetime.now(timezone.utc) + timedelta(hours=24)

        record = EmailVerificationToken(
            user_id=user.id,
            token_hash=token_hash,
            expires_at=expires_at,
        )
        self.db.add(record)
        await self.db.flush()

        verification_url = f"{settings.FRONTEND_ORIGIN}/verify-email?token={raw_token}"
        if user.email:
            await EmailService.send_verification_email(
                to_email=user.email,
                display_name=user.display_name,
                verification_url=verification_url,
            )

    async def register_standard_user(self, email: str, password: str, display_name: str) -> User:
        """Register a standard platform user and dispatch an email verification link."""
        result = await self.db.execute(select(User).where(User.email == email))
        if result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A user with this email already exists",
            )

        user = User(
            email=email,
            display_name=display_name,
            is_private_member=False,
            is_email_verified=False,
            scoped_workspace_id=None,
        )
        self.db.add(user)
        await self.db.flush()

        identity = AuthIdentity(
            user_id=user.id,
            provider="email_password",
            provider_user_id=email,
            password_hash=hash_password(password),
        )
        self.db.add(identity)
        await self.db.flush()

        await self._create_and_send_verification(user, raw_password=password)
        return user

    async def verify_email(
        self,
        raw_token: Optional[str] = None,
        supabase_access_token: Optional[str] = None,
    ) -> TokenResponse:
        """Verify email via Supabase access token or internal token, mark user verified, and issue session tokens."""
        if supabase_access_token:
            if not settings.SUPABASE_URL or not settings.SUPABASE_ANON_KEY:
                raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Supabase is not configured")

            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.get(
                    f"{settings.SUPABASE_URL}/auth/v1/user",
                    headers={
                        "apikey": settings.SUPABASE_ANON_KEY,
                        "Authorization": f"Bearer {supabase_access_token}",
                    },
                )
            if resp.status_code != 200:
                raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired Supabase verification session")

            sb_user = resp.json()
            confirmed = sb_user.get("email_confirmed_at") or sb_user.get("confirmed_at")
            email = sb_user.get("email")
            if not confirmed or not email:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email address is not confirmed")

            res = await self.db.execute(select(User).where(User.email == email))
            user = res.scalar_one_or_none()
            if not user:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User account not found")

            user.is_email_verified = True
            await self.db.flush()
            has_ws = await self._user_has_workspace(user.id)
            return self._issue_tokens(user, has_workspace=has_ws)

        if not raw_token:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Missing verification token")

        token_hash = hash_token_sha256(raw_token)
        stmt = select(EmailVerificationToken).where(EmailVerificationToken.token_hash == token_hash)
        res = await self.db.execute(stmt)
        record = res.scalar_one_or_none()

        if not record:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invalid verification token")

        if record.used_at is not None:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Verification token already used")

        if datetime.now(timezone.utc) > record.expires_at:
            raise HTTPException(status_code=status.HTTP_410_GONE, detail="Verification token has expired")

        user = await self.db.get(User, record.user_id)
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

        record.used_at = datetime.now(timezone.utc)
        user.is_email_verified = True
        await self.db.flush()

        has_ws = await self._user_has_workspace(user.id)
        return self._issue_tokens(user, has_workspace=has_ws)

    async def resend_verification_email(self, email: str) -> None:
        """Resend verification link if user exists and is not yet verified."""
        res = await self.db.execute(select(User).where(User.email == email))
        user = res.scalar_one_or_none()
        if not user or user.is_email_verified:
            return
        await self._create_and_send_verification(user)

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
                detail="Invalid email or password",
            )

        user, identity = record
        if not identity.password_hash or not verify_password(password, identity.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password",
            )

        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="User account is deactivated",
            )

        if not user.is_email_verified and not user.is_private_member:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="EMAIL_NOT_VERIFIED: Please verify your email address before signing in",
            )

        has_ws = await self._user_has_workspace(user.id)
        return self._issue_tokens(user, has_workspace=has_ws)

    async def authenticate_google_oauth(
        self,
        email: str,
        google_sub: str,
        display_name: str,
        avatar_url: Optional[str] = None,
    ) -> TokenResponse:
        """Sign in or register a user via verified Google OAuth identity."""
        stmt = (
            select(User)
            .join(AuthIdentity, AuthIdentity.user_id == User.id)
            .where(AuthIdentity.provider == "google", AuthIdentity.provider_user_id == google_sub)
        )
        res = await self.db.execute(stmt)
        user = res.scalar_one_or_none()

        if not user:
            email_res = await self.db.execute(select(User).where(User.email == email))
            user = email_res.scalar_one_or_none()

            if not user:
                user = User(
                    email=email,
                    display_name=display_name or email.split("@")[0],
                    avatar_url=avatar_url,
                    is_private_member=False,
                    is_email_verified=True,
                    scoped_workspace_id=None,
                )
                self.db.add(user)
                await self.db.flush()
            else:
                user.is_email_verified = True
                if avatar_url and not user.avatar_url:
                    user.avatar_url = avatar_url

            identity = AuthIdentity(
                user_id=user.id,
                provider="google",
                provider_user_id=google_sub,
            )
            self.db.add(identity)
            await self.db.flush()

        if not user.is_active:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="User account is deactivated")

        has_ws = await self._user_has_workspace(user.id)
        return self._issue_tokens(user, has_workspace=has_ws)

    async def provision_private_member(
        self,
        workspace_id: uuid.UUID,
        created_by_user_id: uuid.UUID,
        display_name: str,
        role: str = "member",
        expires_in_days: int = 7,
    ) -> PrivateMemberProvisionResponse:
        """
        Provision an isolated Workspace-Scoped Private Member identity.
        Generates a high-entropy activation token for zero-friction invitation.
        """
        user = User(
            display_name=display_name,
            is_private_member=True,
            is_email_verified=True,
            scoped_workspace_id=workspace_id,
        )
        self.db.add(user)
        await self.db.flush()

        membership = WorkspaceMembership(
            workspace_id=workspace_id,
            user_id=user.id,
            role=role,
        )
        self.db.add(membership)

        raw_secret = generate_secure_token(24)
        secret_hash = hash_password(raw_secret)
        expires_at = datetime.now(timezone.utc) + timedelta(days=expires_in_days)

        cred = PrivateMemberCredential(
            user_id=user.id,
            workspace_id=workspace_id,
            invitation_secret_hash=secret_hash,
            expires_at=expires_at,
            must_change_password=True,
            created_by=created_by_user_id,
        )
        self.db.add(cred)
        await self.db.flush()

        activation_url = f"{settings.FRONTEND_ORIGIN}/join/private?id={user.id}&token={raw_secret}"

        return PrivateMemberProvisionResponse(
            user_id=user.id,
            member_identifier=f"pm_{str(user.id)[:8]}",
            invitation_secret=raw_secret,
            activation_url=activation_url,
            expires_at=expires_at.isoformat(),
        )

    async def activate_private_member(
        self,
        user_id: uuid.UUID,
        invitation_secret: str,
        new_password: str,
        display_name: Optional[str] = None,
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

        user = await self.db.get(User, user_id)
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

        if display_name:
            user.display_name = display_name

        identity = AuthIdentity(
            user_id=user.id,
            provider="email_password",
            provider_user_id=f"pm_{str(user.id)}",
            password_hash=hash_password(new_password),
        )
        self.db.add(identity)
        cred.must_change_password = False
        await self.db.flush()

        return self._issue_tokens(user, has_workspace=True)
