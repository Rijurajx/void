import hmac
from datetime import datetime, timedelta, timezone
from typing import Optional
import jwt
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from src.core.config import settings
from src.core.security import hash_token_sha256
from src.models.ai_gate import AiGateAttempt
from src.models.user import User

MAX_WRONG_ATTEMPTS = 5
COOLDOWN_SECONDS = 3600  # 1 hour
AGENT_TOKEN_TTL_HOURS = 12


def _password_version() -> str:
    pw = settings.VOID_AGENT_PASSWORD or ""
    if not pw:
        return ""
    return hash_token_sha256(pw)[:16]


def issue_void_agent_token(user_id: str) -> str:
    pw_ver = _password_version()
    if not pw_ver:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="VOID_AGENT_PASSWORD is not configured on the server.",
        )
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "purpose": "void_agent_access",
        "pw_ver": pw_ver,
        "iat": now,
        "exp": now + timedelta(hours=AGENT_TOKEN_TTL_HOURS),
    }
    return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def verify_void_agent_token(token: Optional[str], user_id: str) -> bool:
    if not token:
        return False
    pw_ver = _password_version()
    if not pw_ver:
        return False
    try:
        payload = jwt.decode(
            token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM]
        )
        return (
            payload.get("purpose") == "void_agent_access"
            and payload.get("sub") == str(user_id)
            and hmac.compare_digest(str(payload.get("pw_ver", "")), pw_ver)
        )
    except jwt.PyJWTError:
        return False


class AiGateService:
    """Persistent server-side password gate with 5-attempt / 1-hour cooldown."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_status(self, user: User, agent_token: Optional[str]) -> dict:
        now = datetime.now(timezone.utc)
        attempt = await self.db.get(AiGateAttempt, user.id)
        failed_attempts = 0
        cooldown_until: Optional[datetime] = None
        retry_after = 0

        if attempt:
            if attempt.cooldown_until and attempt.cooldown_until > now:
                cooldown_until = attempt.cooldown_until
                retry_after = max(1, int((attempt.cooldown_until - now).total_seconds()))
                failed_attempts = attempt.failed_attempts
            elif attempt.cooldown_until and attempt.cooldown_until <= now:
                # Expired cooldown resets attempts
                attempt.failed_attempts = 0
                attempt.cooldown_until = None
                await self.db.commit()
            else:
                failed_attempts = attempt.failed_attempts

        unlocked = verify_void_agent_token(agent_token, str(user.id)) and retry_after == 0
        return {
            "unlocked": unlocked,
            "failed_attempts": failed_attempts,
            "max_attempts": MAX_WRONG_ATTEMPTS,
            "cooldown_until": cooldown_until.isoformat() if cooldown_until else None,
            "retry_after_seconds": retry_after,
        }

    async def unlock(self, user: User, password: str) -> str:
        configured = settings.VOID_AGENT_PASSWORD or ""
        if not configured:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="VOID_AGENT_PASSWORD is not configured in .env. Contact the creator.",
            )

        now = datetime.now(timezone.utc)
        attempt = await self.db.get(AiGateAttempt, user.id)
        if not attempt:
            attempt = AiGateAttempt(user_id=user.id, failed_attempts=0, cooldown_until=None)
            self.db.add(attempt)
            await self.db.flush()

        # Check active 1-hour cooldown first (cannot be bypassed even with right password)
        if attempt.cooldown_until and attempt.cooldown_until > now:
            retry_after = max(1, int((attempt.cooldown_until - now).total_seconds()))
            mins = retry_after // 60
            secs = retry_after % 60
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Too many wrong password attempts. Cooldown active for {mins}m {secs}s.",
            )

        # Reset expired cooldown
        if attempt.cooldown_until and attempt.cooldown_until <= now:
            attempt.failed_attempts = 0
            attempt.cooldown_until = None

        if not hmac.compare_digest(password, configured):
            attempt.failed_attempts += 1
            if attempt.failed_attempts >= MAX_WRONG_ATTEMPTS:
                attempt.cooldown_until = now + timedelta(seconds=COOLDOWN_SECONDS)
                await self.db.commit()
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="5 wrong attempts reached. Void Agent is locked for 1 hour.",
                )
            remaining = MAX_WRONG_ATTEMPTS - attempt.failed_attempts
            await self.db.commit()
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Incorrect password. {remaining} attempt{'s' if remaining == 1 else 's'} remaining before 1-hour cooldown.",
            )

        # Success
        attempt.failed_attempts = 0
        attempt.cooldown_until = None
        await self.db.commit()
        return issue_void_agent_token(str(user.id))
