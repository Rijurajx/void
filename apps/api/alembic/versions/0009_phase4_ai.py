"""Phase 4: AI Ingestion source_records and extracted_facts

Revision ID: 0009_phase4_ai
Revises: 0008_project_docs
Create Date: 2026-11-27 23:02:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "0009_phase4_ai"
down_revision: Union[str, None] = "0008_project_docs"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "source_records",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("workspace_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("workspaces.id", ondelete="CASCADE"), nullable=False),
        sa.Column("competition_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("competitions.id", ondelete="SET NULL"), nullable=True),
        sa.Column("source_url", sa.Text(), nullable=True),
        sa.Column("source_title", sa.String(length=255), nullable=True),
        sa.Column("fetch_tier", sa.String(length=30), nullable=False, server_default="http"),
        sa.Column("retrieved_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("content_hash", sa.String(length=64), nullable=False),
        sa.Column("raw_snippet", sa.Text(), nullable=True),
        sa.Column("status", sa.String(length=30), nullable=False, server_default="staged"),
        sa.Column("created_by", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id"), nullable=False),
    )
    op.create_index("ix_source_records_workspace_id", "source_records", ["workspace_id"])
    op.create_index("ix_source_records_competition_id", "source_records", ["competition_id"])

    op.create_table(
        "extracted_facts",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("source_record_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("source_records.id", ondelete="CASCADE"), nullable=False),
        sa.Column("target_field", sa.String(length=100), nullable=False),
        sa.Column("extracted_value", postgresql.JSONB(), nullable=False),
        sa.Column("confidence_score", sa.Float(), nullable=False, server_default="0.75"),
        sa.Column("evidence_quote", sa.Text(), nullable=False),
        sa.Column("status", sa.String(length=30), nullable=False, server_default="pending"),
        sa.Column("is_verified", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("verified_by", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_extracted_facts_source_record_id", "extracted_facts", ["source_record_id"])


def downgrade() -> None:
    op.drop_index("ix_extracted_facts_source_record_id", table_name="extracted_facts")
    op.drop_table("extracted_facts")
    op.drop_index("ix_source_records_competition_id", table_name="source_records")
    op.drop_index("ix_source_records_workspace_id", table_name="source_records")
    op.drop_table("source_records")
