"""Add documentation, repository, deployment & media fields to projects

Revision ID: 0008_project_documentation_fields
Revises: 0007_phase3_scheduling
Create Date: 2026-11-27 22:04:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


revision: str = "0008_project_docs"
down_revision: Union[str, None] = "0007_phase3_scheduling"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("projects", sa.Column("github_url", sa.Text(), nullable=True))
    op.add_column("projects", sa.Column("deployment_url", sa.Text(), nullable=True))
    op.add_column("projects", sa.Column("demo_video_url", sa.Text(), nullable=True))
    op.add_column("projects", sa.Column("docs_url", sa.Text(), nullable=True))
    op.add_column("projects", sa.Column("pitch_deck_url", sa.Text(), nullable=True))
    op.add_column("projects", sa.Column("figma_url", sa.Text(), nullable=True))
    op.add_column("projects", sa.Column("tech_stack", sa.Text(), nullable=True))
    op.add_column("projects", sa.Column("readme_markdown", sa.Text(), nullable=True))


def downgrade() -> None:
    op.drop_column("projects", "readme_markdown")
    op.drop_column("projects", "tech_stack")
    op.drop_column("projects", "figma_url")
    op.drop_column("projects", "pitch_deck_url")
    op.drop_column("projects", "docs_url")
    op.drop_column("projects", "demo_video_url")
    op.drop_column("projects", "deployment_url")
    op.drop_column("projects", "github_url")
