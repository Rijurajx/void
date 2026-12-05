import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy import String, Text, Boolean, DateTime, ForeignKey
from src.models.base import Base, UUIDMixin, TimestampMixin


class OAuthClient(Base, UUIDMixin, TimestampMixin):
    """Registered OAuth 2.1 client (via Dynamic Client Registration or CIMD)."""
    __tablename__ = "oauth_clients"

    client_id: Mapped[str] = mapped_column(String(500), unique=True, nullable=False, index=True)
    client_secret_hash: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    client_name: Mapped[str] = mapped_column(String(200), nullable=False)
    redirect_uris: Mapped[List[str]] = mapped_column(JSONB, default=list, nullable=False)
    grant_types: Mapped[List[str]] = mapped_column(JSONB, default=list, nullable=False)
    response_types: Mapped[List[str]] = mapped_column(JSONB, default=list, nullable=False)
    token_endpoint_auth_method: Mapped[str] = mapped_column(String(50), default="none", nullable=False)
    scope: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_cimd: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)


class OAuthAuthorizationCode(Base, UUIDMixin, TimestampMixin):
    """Single-use short-lived PKCE authorization code."""
    __tablename__ = "oauth_authorization_codes"

    code_hash: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    client_id: Mapped[str] = mapped_column(String(500), nullable=False, index=True)
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    workspace_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("workspaces.id", ondelete="CASCADE"),
        nullable=True,
    )
    redirect_uri: Mapped[str] = mapped_column(Text, nullable=False)
    scope: Mapped[str] = mapped_column(Text, nullable=False)
    resource: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    code_challenge: Mapped[str] = mapped_column(String(256), nullable=False)
    code_challenge_method: Mapped[str] = mapped_column(String(16), default="S256", nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    used_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)


class OAuthToken(Base, UUIDMixin, TimestampMixin):
    """Persisted OAuth refresh token & access-token JTI revocation record."""
    __tablename__ = "oauth_tokens"

    jti: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    refresh_token_hash: Mapped[Optional[str]] = mapped_column(String(64), unique=True, nullable=True, index=True)
    client_id: Mapped[str] = mapped_column(String(500), nullable=False, index=True)
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    workspace_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("workspaces.id", ondelete="CASCADE"),
        nullable=True,
    )
    scope: Mapped[str] = mapped_column(Text, nullable=False)
    resource: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    revoked_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)


class McpAuditLog(Base, UUIDMixin, TimestampMixin):
    """Audit trail for OAuth grants and MCP tool executions."""
    __tablename__ = "mcp_audit_logs"

    user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    client_id: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    auth_method: Mapped[str] = mapped_column(String(32), nullable=False)  # 'oauth', 'pat', 'jwt'
    workspace_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), nullable=True)
    action: Mapped[str] = mapped_column(String(120), nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False)  # 'success', 'denied', 'error'
    detail: Mapped[Optional[Dict[str, Any]]] = mapped_column(JSONB, nullable=True)
