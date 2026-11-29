import uuid
from typing import Any, Dict, List, Optional
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy import String, ForeignKey
from src.models.base import Base, TimestampMixin


class UserPreference(Base, TimestampMixin):
    """Strictly private per-user preferences (never scoped to workspaces/projects)."""
    __tablename__ = "user_preferences"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        primary_key=True,
    )
    llm_links: Mapped[List[Dict[str, Any]]] = mapped_column(JSONB, default=list, nullable=False)
    last_llm_link_id: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
