import uuid
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException, status
from src.models.workspace import Workspace, WorkspaceMembership
from src.models.user import User


class WorkspaceService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create_workspace(
        self,
        owner_id: uuid.UUID,
        name: str,
        slug: str,
        description: Optional[str] = None,
        default_timezone: str = "UTC"
    ) -> Workspace:
        """Create new workspace and assign owner role."""
        # Check slug
        existing = await self.db.execute(select(Workspace).where(Workspace.slug == slug))
        if existing.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Workspace slug '{slug}' is already taken"
            )

        workspace = Workspace(
            name=name,
            slug=slug,
            description=description,
            owner_id=owner_id,
            default_timezone=default_timezone
        )
        self.db.add(workspace)
        await self.db.flush()

        membership = WorkspaceMembership(
            workspace_id=workspace.id,
            user_id=owner_id,
            role="owner"
        )
        self.db.add(membership)
        await self.db.flush()
        return workspace

    async def get_user_workspaces(self, user: User) -> List[Workspace]:
        """List all workspaces the current user has access to."""
        if user.is_private_member:
            # Private member is strictly locked to scoped_workspace_id
            if not user.scoped_workspace_id:
                return []
            res = await self.db.execute(select(Workspace).where(Workspace.id == user.scoped_workspace_id))
            ws = res.scalar_one_or_none()
            return [ws] if ws else []

        # Standard users query through memberships, prioritizing owned workspaces first
        stmt = (
            select(Workspace)
            .join(WorkspaceMembership, WorkspaceMembership.workspace_id == Workspace.id)
            .where(WorkspaceMembership.user_id == user.id)
            .order_by((Workspace.owner_id == user.id).desc(), Workspace.created_at.asc())
        )
        result = await self.db.execute(stmt)
        return list(result.scalars().all())

    async def get_workspace_by_id(self, workspace_id: uuid.UUID, user: User) -> Workspace:
        """Fetch workspace with tenant isolation validation."""
        if user.is_private_member and user.scoped_workspace_id != workspace_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Private member is not authorized to access this workspace"
            )

        ws = await self.db.get(Workspace, workspace_id)
        if not ws:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Workspace not found"
            )
        return ws
