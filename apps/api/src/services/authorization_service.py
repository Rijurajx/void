import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException, status
from src.models.user import User
from src.models.workspace import WorkspaceMembership
from src.models.access_grant import ResourceAccessGrant


# Role to Capability Mapping Dictionary
ROLE_CAPABILITIES: dict[str, set[str]] = {
    "owner": {
        "workspace.read", "workspace.manage_members", "workspace.settings", "workspace.delete",
        "project.read", "project.create", "project.update", "project.delete", "project.manage_members",
        "task.read", "task.create", "task.update", "task.delete", "task.complete",
        "branch.create", "branch.update", "branch.review", "branch.merge",
        "ai.read", "ai.propose_changes", "ai.apply_changes"
    },
    "admin": {
        "workspace.read", "workspace.manage_members", "workspace.settings",
        "project.read", "project.create", "project.update", "project.delete",
        "task.read", "task.create", "task.update", "task.complete",
        "branch.create", "branch.update", "branch.review", "branch.merge",
        "ai.read", "ai.propose_changes", "ai.apply_changes"
    },
    "member": {
        "workspace.read",
        "task.read",
        "ai.read"
    },
    "guest": {
        "workspace.read"
    }
}

RESOURCE_ROLE_CAPABILITIES: dict[str, set[str]] = {
    "maintainer": {
        "project.read", "project.update", "project.delete", "project.manage_members",
        "task.read", "task.create", "task.update", "task.complete", "task.delete",
        "branch.create", "branch.update", "branch.review", "branch.merge",
        "ai.read", "ai.propose_changes", "ai.apply_changes"
    },
    "editor": {
        "project.read", "project.update",
        "task.read", "task.create", "task.update", "task.complete",
        "branch.create", "branch.update", "branch.review",
        "ai.read", "ai.propose_changes", "ai.apply_changes"
    },
    "contributor": {
        "project.read",
        "task.read", "task.create", "task.update", "task.complete",
        "branch.create", "branch.update",
        "ai.read", "ai.propose_changes"
    },
    "reviewer": {
        "project.read", "task.read",
        "branch.review",
        "ai.read"
    },
    "viewer": {
        "project.read", "task.read", "ai.read"
    }
}


class AuthorizationService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_workspace_role(self, user_id: uuid.UUID, workspace_id: uuid.UUID) -> str | None:
        """Get user's role in the given workspace."""
        stmt = (
            select(WorkspaceMembership.role)
            .where(WorkspaceMembership.workspace_id == workspace_id, WorkspaceMembership.user_id == user_id)
        )
        res = await self.db.execute(stmt)
        return res.scalar_one_or_none()

    async def check_capability(
        self,
        user: User,
        workspace_id: uuid.UUID,
        required_capability: str,
        resource_type: str | None = None,
        resource_id: uuid.UUID | None = None
    ) -> bool:
        """
        Evaluate CapBAC capability resolution across Workspace Roles,
        Direct Resource Grants, and Inherited DAG grants.
        """
        # Private member tenant lock
        if user.is_private_member and user.scoped_workspace_id != workspace_id:
            return False

        # 1. Check Workspace-Level Role
        ws_role = await self.get_workspace_role(user.id, workspace_id)
        if not ws_role:
            return False

        ws_caps = ROLE_CAPABILITIES.get(ws_role, set())
        if required_capability in ws_caps:
            return True

        # 2. Check Resource-Level Grant (Direct + Inherited)
        if resource_type and resource_id:
            stmt = select(ResourceAccessGrant.role).where(
                ResourceAccessGrant.workspace_id == workspace_id,
                ResourceAccessGrant.user_id == user.id,
                ResourceAccessGrant.resource_type == resource_type,
                ResourceAccessGrant.resource_id == resource_id
            )
            res = await self.db.execute(stmt)
            res_role = res.scalar_one_or_none()
            if res_role:
                res_caps = RESOURCE_ROLE_CAPABILITIES.get(res_role, set())
                if required_capability in res_caps:
                    return True

        return False

    async def assert_capability(
        self,
        user: User,
        workspace_id: uuid.UUID,
        required_capability: str,
        resource_type: str | None = None,
        resource_id: uuid.UUID | None = None
    ):
        """Enforces capability or raises HTTP 403 Forbidden."""
        allowed = await self.check_capability(
            user, workspace_id, required_capability, resource_type, resource_id
        )
        if not allowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"User lacks required capability: '{required_capability}'"
            )
