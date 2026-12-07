import uuid
from datetime import datetime, timezone
from typing import List, Optional
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column
from src.models.base import Base, TimestampMixin


class DiscoverSource(Base, TimestampMixin):
    """User-saved website URLs tracked by the hackathon/event discovery engine."""

    __tablename__ = "discover_sources"
    __table_args__ = (
        UniqueConstraint("user_id", "url", name="uq_discover_sources_user_url"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    url: Mapped[str] = mapped_column(String(1000), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    last_synced_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    last_sync_status: Mapped[Optional[str]] = mapped_column(String(40), nullable=True)
    last_sync_error: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    last_item_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)


class DiscoverItem(Base, TimestampMixin):
    """Discovered hackathon/event listing from a tracked source with per-user triage state."""

    __tablename__ = "discover_items"
    __table_args__ = (
        UniqueConstraint("user_id", "external_key", name="uq_discover_items_user_key"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    source_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("discover_sources.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    source_name: Mapped[str] = mapped_column(String(120), nullable=False)
    source_url: Mapped[str] = mapped_column(String(1000), nullable=False)
    external_key: Mapped[str] = mapped_column(String(128), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    event_url: Mapped[str] = mapped_column(String(1000), nullable=False)
    organizer: Mapped[Optional[str]] = mapped_column(String(180), nullable=True)
    summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    prize_pool: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    format: Mapped[str] = mapped_column(String(40), default="online", nullable=False)
    location: Mapped[Optional[str]] = mapped_column(String(180), nullable=True)
    deadline_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    start_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    published_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    discovered_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    tags: Mapped[List[str]] = mapped_column(JSONB, default=list, nullable=False)
    # "new" | "interested" | "not_interested" | "imported"
    status: Mapped[str] = mapped_column(String(32), default="new", nullable=False, index=True)
    imported_competition_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        nullable=True,
    )
