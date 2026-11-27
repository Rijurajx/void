import uuid
from datetime import datetime, timezone
from typing import Optional, List
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy import String, Boolean, DateTime, ForeignKey, UniqueConstraint
from src.models.base import Base, UUIDMixin


class ResourceAccessGrant(Base, UUIDMixin):
    """
    Capability-Based Access Control Grant.
    Direct or Inherited permissions granted to a user on a resource.
    """
    __tablename__ = "resource_access_grants"

    workspace_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("workspaces.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    resource_type: Mapped[str] = mapped_column(String(50), nullable=False)  # 'project', 'competition', 'document'
    resource_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), nullable=False, index=True)
    role: Mapped[str] = mapped_column(String(50), nullable=False)  # 'maintainer', 'editor', 'contributor', 'reviewer', 'viewer'
    is_inherited: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    granted_by: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    inheritance_sources: Mapped[List["PermissionInheritanceSource"]] = relationship(
        "PermissionInheritanceSource",
        back_populates="grant",
        cascade="all, delete-orphan"
    )

    __table_args__ = (
        UniqueConstraint("user_id", "resource_type", "resource_id", name="uq_user_resource_grant"),
    )


class PermissionInheritanceSource(Base, UUIDMixin):
    """
    Tracks the origin lineage of an inherited permission grant.
    Enables instant cascading revocation when parent relationships are severed.
    """
    __tablename__ = "permission_inheritance_sources"

    grant_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("resource_access_grants.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    source_resource_type: Mapped[str] = mapped_column(String(50), nullable=False)  # e.g., 'competition'
    source_resource_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), nullable=False, index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    grant: Mapped["ResourceAccessGrant"] = relationship("ResourceAccessGrant", back_populates="inheritance_sources")
