"""Create sticky_notes table for projects and competitions

Revision ID: 0010_sticky_notes
Revises: 0009_phase4_ai
Create Date: 2026-11-27 23:20:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "0010_sticky_notes"
down_revision: Union[str, None] = "0009_phase4_ai"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "sticky_notes",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("workspace_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False),
        sa.Column("resource_type", sa.String(length=30), nullable=False),
        sa.Column("resource_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("links", postgresql.JSONB(), nullable=False, server_default="[]"),
        sa.Column("attachments", postgresql.JSONB(), nullable=False, server_default="[]"),
        sa.Column("color", sa.String(length=20), nullable=False, server_default="#fef08a"),
        sa.Column("created_by", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.text("now()")),
    )
    op.create_index("ix_sticky_notes_workspace_id", "sticky_notes", ["workspace_id"])
    op.create_index("ix_sticky_notes_resource", "sticky_notes", ["resource_type", "resource_id"])


def downgrade() -> None:
    op.drop_index("ix_sticky_notes_resource", table_name="sticky_notes")
    op.drop_index("ix_sticky_notes_workspace_id", table_name="sticky_notes")
    op.drop_table("sticky_notes")
