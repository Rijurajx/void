import uuid
from typing import Any, List, Optional
from sqlalchemy import ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column
from src.models.base import Base, TimestampMixin, UUIDMixin


class StickyNote(Base, UUIDMixin, TimestampMixin):
    """Collaborative idea sticky note pinned to a Project or Competition."""

    __tablename__ = "sticky_notes"

    workspace_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("workspaces.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    resource_type: Mapped[str] = mapped_column(String(30), nullable=False, index=True)  # 'project' | 'competition'
    resource_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    links: Mapped[List[dict[str, Any]]] = mapped_column(JSONB, default=list, nullable=False)
    attachments: Mapped[List[dict[str, Any]]] = mapped_column(JSONB, default=list, nullable=False)
    color: Mapped[str] = mapped_column(String(20), default="#fef08a", nullable=False)
    created_by: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
