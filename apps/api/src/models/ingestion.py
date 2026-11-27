import uuid
from datetime import datetime, timezone
from typing import Optional, Any
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy import String, Text, Float, Boolean, DateTime, ForeignKey
from src.models.base import Base, UUIDMixin


class SourceRecord(Base, UUIDMixin):
    """Provenance record for an ingested external URL or user-pasted competition text."""

    __tablename__ = "source_records"

    workspace_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("workspaces.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    competition_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("competitions.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    source_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    source_title: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    fetch_tier: Mapped[str] = mapped_column(String(30), default="http", nullable=False)
    retrieved_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )
    content_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    raw_snippet: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(30), default="staged", nullable=False)  # 'staged', 'applied', 'rejected'
    created_by: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)

    facts: Mapped[list["ExtractedFact"]] = relationship(
        "ExtractedFact", back_populates="source_record", cascade="all, delete-orphan"
    )


class ExtractedFact(Base, UUIDMixin):
    """Individual staged field proposal extracted from a SourceRecord."""

    __tablename__ = "extracted_facts"

    source_record_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("source_records.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    target_field: Mapped[str] = mapped_column(String(100), nullable=False)
    extracted_value: Mapped[Any] = mapped_column(JSONB, nullable=False)
    confidence_score: Mapped[float] = mapped_column(Float, default=0.75, nullable=False)
    evidence_quote: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(30), default="pending", nullable=False)  # 'pending', 'approved', 'rejected'
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    verified_by: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )

    source_record: Mapped["SourceRecord"] = relationship("SourceRecord", back_populates="facts")
