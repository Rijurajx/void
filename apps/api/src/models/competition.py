import uuid
from datetime import datetime, timezone
from typing import Optional, List, Any, Dict
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy import String, Text, Integer, Boolean, DateTime, ForeignKey, UniqueConstraint
from src.models.base import Base, UUIDMixin, TimestampMixin


class Competition(Base, UUIDMixin, TimestampMixin):
    __tablename__ = "competitions"

    workspace_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("workspaces.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    slug: Mapped[str] = mapped_column(String(200), nullable=False)
    organizer: Mapped[Optional[str]] = mapped_column(String(150), nullable=True)
    short_description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    official_website: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    registration_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    submission_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(50), default="discovered", nullable=False)
    format: Mapped[str] = mapped_column(String(20), default="online", nullable=False)
    location: Mapped[Optional[str]] = mapped_column(String(150), nullable=True)
    timezone: Mapped[str] = mapped_column(String(50), default="UTC", nullable=False)
    registration_deadline: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    competition_start_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    competition_end_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    submission_deadline: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    results_announced_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    prize_pool: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    rules_summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    judging_criteria: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    team_size_min: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    team_size_max: Mapped[int] = mapped_column(Integer, default=4, nullable=False)
    custom_field_values: Mapped[Dict[str, Any]] = mapped_column(JSONB, default=dict, nullable=False)
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_by: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)

    tracks: Mapped[List["CompetitionTrack"]] = relationship(
        "CompetitionTrack", back_populates="competition", cascade="all, delete-orphan"
    )
    rounds: Mapped[List["CompetitionRound"]] = relationship(
        "CompetitionRound", back_populates="competition", cascade="all, delete-orphan", order_by="CompetitionRound.round_order"
    )
    project_links: Mapped[List["ProjectCompetitionRelation"]] = relationship(
        "ProjectCompetitionRelation", back_populates="competition", cascade="all, delete-orphan"
    )
    submissions: Mapped[List["CompetitionSubmission"]] = relationship(
        "CompetitionSubmission", back_populates="competition", cascade="all, delete-orphan", order_by="CompetitionSubmission.submitted_at.desc()"
    )

    __table_args__ = (
        UniqueConstraint("workspace_id", "slug", name="uq_workspace_competition_slug"),
    )


class CompetitionTrack(Base, UUIDMixin):
    __tablename__ = "competition_tracks"

    competition_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("competitions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    prize_details: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_selected: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )

    competition: Mapped["Competition"] = relationship("Competition", back_populates="tracks")


class CompetitionRound(Base, UUIDMixin):
    __tablename__ = "competition_rounds"

    competition_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("competitions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    round_order: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    status: Mapped[str] = mapped_column(String(30), default="upcoming", nullable=False)
    deadline: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    deliverables: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )

    competition: Mapped["Competition"] = relationship("Competition", back_populates="rounds")


class ProjectCompetitionRelation(Base, UUIDMixin):
    """Explicit relational link between an independent Project and a Competition."""
    __tablename__ = "project_competition_relations"

    project_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    competition_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("competitions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    track_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("competition_tracks.id", ondelete="SET NULL"),
        nullable=True,
    )
    inherit_permissions: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )

    competition: Mapped["Competition"] = relationship("Competition", back_populates="project_links")

    __table_args__ = (
        UniqueConstraint("project_id", "competition_id", name="uq_project_competition_link"),
    )


class CompetitionSubmission(Base, UUIDMixin):
    """Immutable Frozen Submission Snapshot for a competition."""
    __tablename__ = "competition_submissions"

    competition_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("competitions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    project_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("projects.id", ondelete="SET NULL"),
        nullable=True,
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    repo_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    live_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    demo_video_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    pitch_deck_url: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_frozen: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    snapshot_payload: Mapped[Dict[str, Any]] = mapped_column(JSONB, default=dict, nullable=False)
    content_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    submitted_by: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    submitted_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )

    competition: Mapped["Competition"] = relationship("Competition", back_populates="submissions")
