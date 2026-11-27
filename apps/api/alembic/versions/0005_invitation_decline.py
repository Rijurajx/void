"""Add declined_at to workspace_invitations

Revision ID: 0005_invitation_decline
Revises: 0004_workspace_invitations
Create Date: 2026-11-27 19:28:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "0005_invitation_decline"
down_revision: Union[str, None] = "0004_workspace_invitations"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "workspace_invitations",
        sa.Column("declined_at", sa.DateTime(timezone=True), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("workspace_invitations", "declined_at")
