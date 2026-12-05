import base64
import hashlib
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any, Optional
import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from src.core.config import settings

ph = PasswordHasher(
    time_cost=3,
    memory_cost=65536,  # 64 MB
    parallelism=4,
    hash_len=32,
    salt_len=16
)


def hash_password(password: str) -> str:
    """Hash password using Argon2id with memory hardness."""
    return ph.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify plain password against Argon2id hash."""
    try:
        return ph.verify(hashed_password, plain_password)
    except VerifyMismatchError:
        return False
    except Exception:
        return False


def generate_secure_token(length: int = 32) -> str:
    """Generate cryptographically secure high-entropy token for invite/verification secrets."""
    return secrets.token_urlsafe(length)


def hash_token_sha256(token: str) -> str:
    """Deterministic SHA-256 hash for O(1) lookup of high-entropy verification tokens."""
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def create_access_token(
    subject: str,
    scoped_workspace_id: Optional[str] = None,
    is_private_member: bool = False,
    expires_delta: Optional[timedelta] = None
) -> str:
    """Issue short-lived signed JWT access token."""
    now = datetime.now(timezone.utc)
    if expires_delta:
        expire = now + expires_delta
    else:
        expire = now + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)

    to_encode: dict[str, Any] = {
        "sub": str(subject),
        "exp": expire,
        "iat": now,
        "type": "access",
        "is_private": is_private_member,
        "scoped_workspace_id": str(scoped_workspace_id) if scoped_workspace_id else None
    }
    encoded_jwt = jwt.encode(
        to_encode,
        settings.JWT_SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM
    )
    return encoded_jwt


def verify_pkce_s256(code_verifier: str, code_challenge: str) -> bool:
    """Verify OAuth 2.1 PKCE S256 challenge using constant-time comparison."""
    if not code_verifier or not code_challenge:
        return False
    digest = hashlib.sha256(code_verifier.encode("ascii")).digest()
    computed = base64.urlsafe_b64encode(digest).rstrip(b"=").decode("ascii")
    return secrets.compare_digest(computed, code_challenge)


def create_mcp_oauth_access_token(
    subject: str,
    client_id: str,
    scope: str,
    audience: str,
    jti: str,
    workspace_id: Optional[str] = None,
    expires_delta: Optional[timedelta] = None,
) -> str:
    """Issue a scoped, audience-bound JWT access token for MCP OAuth 2.1 clients."""
    now = datetime.now(timezone.utc)
    expire = now + (expires_delta or timedelta(hours=1))
    to_encode: dict[str, Any] = {
        "sub": str(subject),
        "aud": audience,
        "client_id": client_id,
        "scope": scope,
        "jti": jti,
        "workspace_id": str(workspace_id) if workspace_id else None,
        "type": "mcp_oauth",
        "iat": now,
        "exp": expire,
    }
    return jwt.encode(to_encode, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def create_refresh_token(subject: str) -> str:
    """Issue long-lived signed JWT refresh token."""
    now = datetime.now(timezone.utc)
    expire = now + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    to_encode: dict[str, Any] = {
        "sub": str(subject),
        "exp": expire,
        "iat": now,
        "type": "refresh"
    }
    encoded_jwt = jwt.encode(
        to_encode,
        settings.JWT_SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM
    )
    return encoded_jwt


def verify_pkce_s256(code_verifier: str, code_challenge: str) -> bool:
    """Verify OAuth 2.1 PKCE S256 challenge using constant-time comparison."""
    if not code_verifier or not code_challenge:
        return False
    digest = hashlib.sha256(code_verifier.encode("ascii")).digest()
    computed = base64.urlsafe_b64encode(digest).rstrip(b"=").decode("ascii")
    return secrets.compare_digest(computed, code_challenge)


def create_mcp_oauth_access_token(
    subject: str,
    client_id: str,
    scope: str,
    audience: str,
    jti: str,
    workspace_id: Optional[str] = None,
    expires_delta: Optional[timedelta] = None,
) -> str:
    """Issue a scoped, audience-bound JWT access token for MCP OAuth 2.1 clients."""
    now = datetime.now(timezone.utc)
    expire = now + (expires_delta or timedelta(hours=1))
    to_encode: dict[str, Any] = {
        "sub": str(subject),
        "aud": audience,
        "client_id": client_id,
        "scope": scope,
        "jti": jti,
        "workspace_id": str(workspace_id) if workspace_id else None,
        "type": "mcp_oauth",
        "iat": now,
        "exp": expire,
    }
    return jwt.encode(to_encode, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def decode_token(token: str) -> dict[str, Any]:
    """Decode and validate signature and expiry of JWT token."""
    return jwt.decode(
        token,
        settings.JWT_SECRET_KEY,
        algorithms=[settings.JWT_ALGORITHM],
        options={"verify_aud": False},
    )


def decode_mcp_oauth_token(token: str, expected_audiences: list[str]) -> dict[str, Any]:
    """Decode and strictly validate signature, expiry, type, and audience of an MCP OAuth token."""
    payload = jwt.decode(
        token,
        settings.JWT_SECRET_KEY,
        algorithms=[settings.JWT_ALGORITHM],
        audience=expected_audiences,
    )
    if payload.get("type") != "mcp_oauth":
        raise jwt.InvalidTokenError("Invalid token type for MCP OAuth")
    return payload
