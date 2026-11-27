"""Add personal and career profile fields to users table

Revision ID: 0006_user_profile_fields
Revises: 0005_invitation_decline
Create Date: 2026-11-27 21:22:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "0006_user_profile_fields"
down_revision: Union[str, None] = "0005_invitation_decline"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("users", sa.Column("occupation", sa.String(120), nullable=True))
    op.add_column("users", sa.Column("company_name", sa.String(150), nullable=True))
    op.add_column("users", sa.Column("designation", sa.String(150), nullable=True))
    op.add_column("users", sa.Column("bio", sa.Text(), nullable=True))
    op.add_column("users", sa.Column("location", sa.String(150), nullable=True))
    op.add_column("users", sa.Column("website_url", sa.String(500), nullable=True))
    op.add_column("users", sa.Column("github_url", sa.String(500), nullable=True))
    op.add_column("users", sa.Column("linkedin_url", sa.String(500), nullable=True))
    op.add_column(
        "users",
        sa.Column(
            "skills_tags",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'[]'::jsonb"),
            nullable=False,
        ),
    )


def downgrade() -> None:
    op.drop_column("users", "skills_tags")
    op.drop_column("users", "linkedin_url")
    op.drop_column("users", "github_url")
    op.drop_column("users", "website_url")
    op.drop_column("users", "location")
    op.drop_column("users", "bio")
    op.drop_column("users", "designation")
    op.drop_column("users", "company_name")
    op.drop_column("users", "occupation")
