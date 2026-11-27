import uuid
from typing import Annotated, List
from fastapi import APIRouter, Depends, HTTPException, status
from src.api.deps import get_current_user, get_workspace_service, get_auth_service, get_authorization_service
from src.models.user import User
from src.services.workspace_service import WorkspaceService
from src.services.auth_service import AuthService
from src.services.authorization_service import AuthorizationService
from src.schemas.common import ResponseEnvelope
from src.schemas.workspace import (
    WorkspaceCreate,
    WorkspaceResponse,
    WorkspaceMembershipResponse
)
from src.schemas.auth import (
    PrivateMemberProvisionRequest,
    PrivateMemberProvisionResponse
)

router = APIRouter(prefix="/workspaces", tags=["Workspaces"])


@router.get("", response_model=ResponseEnvelope[List[WorkspaceResponse]])
async def list_workspaces(
    current_user: Annotated[User, Depends(get_current_user)],
    ws_service: Annotated[WorkspaceService, Depends(get_workspace_service)]
):
    """List all authorized workspaces for current user."""
    workspaces = await ws_service.get_user_workspaces(current_user)
    return ResponseEnvelope(data=[WorkspaceResponse.model_validate(w) for w in workspaces])


@router.post("", response_model=ResponseEnvelope[WorkspaceResponse], status_code=status.HTTP_201_CREATED)
async def create_workspace(
    payload: WorkspaceCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    ws_service: Annotated[WorkspaceService, Depends(get_workspace_service)]
):
    """Create a new workspace with current user as owner. Requires verified email."""
    if not current_user.is_email_verified and not current_user.is_private_member:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Please verify your email address before creating a workspace"
        )
    workspace = await ws_service.create_workspace(
        owner_id=current_user.id,
        name=payload.name,
        slug=payload.slug,
        description=payload.description,
        default_timezone=payload.default_timezone
    )
    return ResponseEnvelope(data=WorkspaceResponse.model_validate(workspace))


@router.get("/{workspace_id}", response_model=ResponseEnvelope[WorkspaceResponse])
async def get_workspace(
    workspace_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    ws_service: Annotated[WorkspaceService, Depends(get_workspace_service)]
):
    """Get single workspace metadata with tenant verification."""
    workspace = await ws_service.get_workspace_by_id(workspace_id, current_user)
    return ResponseEnvelope(data=WorkspaceResponse.model_validate(workspace))


@router.post("/{workspace_id}/members/provision-private", response_model=ResponseEnvelope[PrivateMemberProvisionResponse])
async def provision_private_member(
    workspace_id: uuid.UUID,
    payload: PrivateMemberProvisionRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    auth_service: Annotated[AuthService, Depends(get_auth_service)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)]
):
    """
    Provision an isolated Workspace-Scoped Private Member identity.
    Requires 'workspace.manage_members' capability.
    """
    await authz_service.assert_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability="workspace.manage_members"
    )

    provisioned = await auth_service.provision_private_member(
        workspace_id=workspace_id,
        created_by_user_id=current_user.id,
        display_name=payload.display_name,
        role=payload.role,
        expires_in_days=payload.expires_in_days
    )
    return ResponseEnvelope(data=provisioned)
