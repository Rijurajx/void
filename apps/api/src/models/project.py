import uuid
from datetime import date, datetime
from typing import Optional, Any, Dict
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy import String, Text, Integer, Date, DateTime, Boolean, ForeignKey, UniqueConstraint, CheckConstraint
from src.models.base import Base, UUIDMixin, TimestampMixin


class Project(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "projects"

    workspace_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("workspaces.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    slug: Mapped[str] = mapped_column(String(150), nullable=False)
    short_description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    purpose: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    github_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    deployment_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    demo_video_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    docs_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    pitch_deck_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    figma_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    tech_stack: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    readme_markdown: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(50), default="planned", nullable=False)  # 'planned', 'active', 'paused', 'completed', 'archived'
    priority: Mapped[str] = mapped_column(String(50), default="medium", nullable=False)  # 'low', 'medium', 'high', 'urgent'
    progress_strategy: Mapped[str] = mapped_column(String(50), default="task_ratio", nullable=False)
    manual_progress_percent: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    collaboration_mode: Mapped[str] = mapped_column(String(50), default="direct", nullable=False)  # 'direct', 'review_required', 'branching', 'read_only'
    start_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    target_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    canonical_revision_id: Mapped[Optional[uuid.UUID]] = mapped_column(UUID(as_uuid=True), nullable=True)
    custom_field_values: Mapped[Dict[str, Any]] = mapped_column(JSONB, default=dict, nullable=False)
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_by: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)

    workspace: Mapped["Workspace"] = relationship("Workspace", back_populates="projects")
    tasks: Mapped[list["Task"]] = relationship("Task", back_populates="project", cascade="all, delete-orphan")

    __table_args__ = (
        UniqueConstraint("workspace_id", "slug", name="uq_workspace_project_slug"),
        CheckConstraint("manual_progress_percent >= 0 AND manual_progress_percent <= 100", name="chk_progress_percent"),
    )
