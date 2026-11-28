import uuid
from datetime import datetime, timedelta, timezone
from typing import Annotated, List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete
from src.core.database import get_db
from src.core.config import settings
from src.core.security import generate_secure_token, hash_token_sha256
from src.api.deps import get_current_user, get_workspace_service, get_auth_service, get_authorization_service
from src.models.user import User
from src.models.workspace import Workspace, WorkspaceMembership, WorkspaceInvitation
from src.models.access_grant import ResourceAccessGrant
from src.models.project import Project
from src.models.competition import Competition
from src.services.workspace_service import WorkspaceService
from src.services.auth_service import AuthService
from src.services.authorization_service import (
    AuthorizationService,
    ROLE_CAPABILITIES,
    RESOURCE_ROLE_CAPABILITIES,
)
from src.services.email_service import EmailService
from src.schemas.common import ResponseEnvelope
from src.schemas.workspace import (
    WorkspaceCreate,
    WorkspaceUpdate,
    WorkspaceResponse,
    WorkspaceMembershipResponse,
    WorkspaceInviteRequest,
    WorkspaceInviteResponse,
    WorkspaceAcceptInviteRequest,
    WorkspaceInviteInspectResponse,
    WorkspaceMemberRoleUpdate,
)
from src.schemas.auth import (
    PrivateMemberProvisionRequest,
    PrivateMemberProvisionResponse
)

router = APIRouter(prefix="/workspaces", tags=["Workspaces"])


@router.get("", response_model=ResponseEnvelope[List[WorkspaceResponse]])
async def list_workspaces(
    current_user: Annotated[User, Depends(get_current_user)],
    ws_service: Annotated[WorkspaceService, Depends(get_workspace_service)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
):
    """List all authorized workspaces for current user with their role in each."""
    workspaces = await ws_service.get_user_workspaces(current_user)
    items: List[WorkspaceResponse] = []
    for w in workspaces:
        item = WorkspaceResponse.model_validate(w)
        item.my_role = await authz_service.get_workspace_role(current_user.id, w.id)
        items.append(item)
    return ResponseEnvelope(data=items)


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


@router.patch("/{workspace_id}", response_model=ResponseEnvelope[WorkspaceResponse])
async def update_workspace(
    workspace_id: uuid.UUID,
    payload: WorkspaceUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Update workspace settings. Requires 'workspace.settings'."""
    await authz_service.assert_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability="workspace.settings",
    )
    ws = await db.get(Workspace, workspace_id)
    if not ws:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workspace not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(ws, field, value)
    await db.commit()
    await db.refresh(ws)
    resp = WorkspaceResponse.model_validate(ws)
    resp.my_role = await authz_service.get_workspace_role(current_user.id, workspace_id)
    return ResponseEnvelope(data=resp)


@router.get("/{workspace_id}/capbac", response_model=ResponseEnvelope[dict])
async def get_workspace_capbac(
    workspace_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Inspect CapBAC role matrix and active DAG/explicit resource access grants."""
    await authz_service.assert_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability="workspace.read",
    )
    my_role = await authz_service.get_workspace_role(current_user.id, workspace_id) or "member"
    my_caps = sorted(ROLE_CAPABILITIES.get(my_role, set()))
    can_manage = await authz_service.check_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability="workspace.manage_members",
    )

    grant_stmt = (
        select(ResourceAccessGrant, User.display_name)
        .join(User, User.id == ResourceAccessGrant.user_id)
        .where(ResourceAccessGrant.workspace_id == workspace_id)
    )
    if not can_manage:
        grant_stmt = grant_stmt.where(ResourceAccessGrant.user_id == current_user.id)

    rows = (await db.execute(grant_stmt)).all()
    proj_ids = [g.resource_id for g, _ in rows if g.resource_type == "project"]
    comp_ids = [g.resource_id for g, _ in rows if g.resource_type == "competition"]

    proj_names: dict[uuid.UUID, str] = {}
    if proj_ids:
        for pid, pname in (await db.execute(select(Project.id, Project.name).where(Project.id.in_(proj_ids)))).all():
            proj_names[pid] = pname

    comp_names: dict[uuid.UUID, str] = {}
    if comp_ids:
        for cid, cname in (await db.execute(select(Competition.id, Competition.name).where(Competition.id.in_(comp_ids)))).all():
            comp_names[cid] = cname

    grants_out = []
    for g, uname in rows:
        rname = (
            proj_names.get(g.resource_id)
            if g.resource_type == "project"
            else comp_names.get(g.resource_id)
            if g.resource_type == "competition"
            else str(g.resource_id)
        )
        grants_out.append(
            {
                "id": str(g.id),
                "user_id": str(g.user_id),
                "user_name": uname,
                "resource_type": g.resource_type,
                "resource_id": str(g.resource_id),
                "resource_name": rname or g.resource_type,
                "role": g.role,
                "is_inherited": g.is_inherited,
            }
        )

    return ResponseEnvelope(
        data={
            "my_workspace_role": my_role,
            "my_capabilities": my_caps,
            "workspace_roles": {k: sorted(v) for k, v in ROLE_CAPABILITIES.items()},
            "resource_roles": {k: sorted(v) for k, v in RESOURCE_ROLE_CAPABILITIES.items()},
            "resource_grants": grants_out,
        }
    )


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


@router.get("/{workspace_id}/members", response_model=ResponseEnvelope[List[WorkspaceMembershipResponse]])
async def list_workspace_members(
    workspace_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """List members of a workspace. Requires 'workspace.read'."""
    await authz_service.assert_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability="workspace.read",
    )

    stmt = (
        select(WorkspaceMembership, User)
        .join(User, User.id == WorkspaceMembership.user_id)
        .where(WorkspaceMembership.workspace_id == workspace_id)
        .order_by(WorkspaceMembership.created_at.asc())
    )
    res = await db.execute(stmt)
    members = [
        WorkspaceMembershipResponse(
            id=m.id,
            workspace_id=m.workspace_id,
            user_id=m.user_id,
            role=m.role,
            display_name=u.display_name,
            email=u.email,
            is_private_member=u.is_private_member,
            created_at=m.created_at,
        )
        for m, u in res.all()
    ]
    return ResponseEnvelope(data=members)


@router.post("/{workspace_id}/members/invite", response_model=ResponseEnvelope[WorkspaceInviteResponse])
async def invite_existing_user(
    workspace_id: uuid.UUID,
    payload: WorkspaceInviteRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Invite an already-registered void user to this workspace via email link."""
    await authz_service.assert_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability="workspace.manage_members",
    )

    workspace = await db.get(Workspace, workspace_id)
    if not workspace:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workspace not found")

    target_email = payload.email.lower().strip()
    target_user = (
        await db.execute(
            select(User).where(User.email == target_email, User.is_private_member.is_(False))
        )
    ).scalar_one_or_none()
    if target_user:
        existing_mem = (
            await db.execute(
                select(WorkspaceMembership).where(
                    WorkspaceMembership.workspace_id == workspace_id,
                    WorkspaceMembership.user_id == target_user.id,
                )
            )
        ).scalar_one_or_none()
        if existing_mem:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This user is already a member of this workspace",
            )

    raw_token = generate_secure_token(32)
    expires_at = datetime.now(timezone.utc) + timedelta(days=7)

    invite = WorkspaceInvitation(
        workspace_id=workspace_id,
        email=target_email,
        role=payload.role,
        token_hash=hash_token_sha256(raw_token),
        invited_by=current_user.id,
        expires_at=expires_at,
    )
    db.add(invite)
    await db.flush()

    invitation_url = f"{settings.FRONTEND_ORIGIN}/join/workspace?token={raw_token}"
    email_sent = await EmailService.send_workspace_invitation_email(
        to_email=target_email,
        workspace_name=workspace.name,
        inviter_name=current_user.display_name,
        invitation_url=invitation_url,
    )

    return ResponseEnvelope(
        data=WorkspaceInviteResponse(
            invitation_id=invite.id,
            email=target_email,
            workspace_id=workspace_id,
            invitation_url=invitation_url,
            email_sent=email_sent,
            expires_at=expires_at,
        )
    )


@router.get("/invitations/inspect", response_model=ResponseEnvelope[WorkspaceInviteInspectResponse])
async def inspect_workspace_invitation(
    token: Annotated[str, Query(...)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Publicly inspect an invitation token so the UI can show Accept/Deny or prompt login/signup."""
    token_hash = hash_token_sha256(token)
    invite = (
        await db.execute(select(WorkspaceInvitation).where(WorkspaceInvitation.token_hash == token_hash))
    ).scalar_one_or_none()
    if not invite:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invitation not found")

    workspace = await db.get(Workspace, invite.workspace_id)
    inviter = await db.get(User, invite.invited_by)
    existing_user = (
        await db.execute(select(User).where(User.email == invite.email.lower(), User.is_private_member.is_(False)))
    ).scalar_one_or_none()

    if invite.accepted_at is not None:
        inv_status = "accepted"
    elif invite.declined_at is not None:
        inv_status = "declined"
    elif datetime.now(timezone.utc) > invite.expires_at:
        inv_status = "expired"
    else:
        inv_status = "valid"

    return ResponseEnvelope(
        data=WorkspaceInviteInspectResponse(
            workspace_id=invite.workspace_id,
            workspace_name=workspace.name if workspace else "Workspace",
            inviter_name=inviter.display_name if inviter else "Workspace Owner",
            invited_email=invite.email,
            role=invite.role,
            status=inv_status,
            user_exists=existing_user is not None,
        )
    )


@router.post("/invitations/decline", response_model=ResponseEnvelope[dict])
async def decline_workspace_invitation(
    payload: WorkspaceAcceptInviteRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Decline a workspace invitation."""
    token_hash = hash_token_sha256(payload.token)
    invite = (
        await db.execute(select(WorkspaceInvitation).where(WorkspaceInvitation.token_hash == token_hash))
    ).scalar_one_or_none()
    if not invite:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invitation not found")
    if invite.accepted_at is not None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invitation already accepted")

    invite.declined_at = datetime.now(timezone.utc)
    await db.flush()
    return ResponseEnvelope(data={"declined": True})


@router.post("/invitations/accept", response_model=ResponseEnvelope[dict])
async def accept_workspace_invitation(
    payload: WorkspaceAcceptInviteRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Accept an email workspace invitation for the currently authenticated user."""
    token_hash = hash_token_sha256(payload.token)
    invite = (
        await db.execute(select(WorkspaceInvitation).where(WorkspaceInvitation.token_hash == token_hash))
    ).scalar_one_or_none()

    if not invite:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Invitation not found")
    if invite.accepted_at is not None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invitation already accepted")
    if invite.declined_at is not None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invitation was declined")
    if datetime.now(timezone.utc) > invite.expires_at:
        raise HTTPException(status_code=status.HTTP_410_GONE, detail="Invitation has expired")

    if not current_user.email or current_user.email.lower() != invite.email.lower():
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"This invitation was sent to {invite.email}. Please sign in with that account to accept.",
        )

    existing = (
        await db.execute(
            select(WorkspaceMembership).where(
                WorkspaceMembership.workspace_id == invite.workspace_id,
                WorkspaceMembership.user_id == current_user.id,
            )
        )
    ).scalar_one_or_none()
    if not existing:
        db.add(
            WorkspaceMembership(
                workspace_id=invite.workspace_id,
                user_id=current_user.id,
                role=invite.role,
            )
        )

    invite.accepted_at = datetime.now(timezone.utc)
    await db.flush()

    workspace = await db.get(Workspace, invite.workspace_id)
    return ResponseEnvelope(
        data={
            "joined": True,
            "workspace_id": str(invite.workspace_id),
            "workspace_name": workspace.name if workspace else "",
        }
    )


@router.delete("/{workspace_id}", response_model=ResponseEnvelope[dict])
async def delete_workspace(
    workspace_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Permanently delete a workspace and all its data. Strictly owner-only ('workspace.delete')."""
    await authz_service.assert_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability="workspace.delete",
    )
    workspace = await db.get(Workspace, workspace_id)
    if not workspace:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workspace not found")

    await db.execute(delete(Workspace).where(Workspace.id == workspace_id))
    await db.flush()
    return ResponseEnvelope(data={"deleted": True, "id": str(workspace_id)})


@router.patch("/{workspace_id}/members/{target_user_id}/role", response_model=ResponseEnvelope[WorkspaceMembershipResponse])
async def update_member_role(
    workspace_id: uuid.UUID,
    target_user_id: uuid.UUID,
    payload: WorkspaceMemberRoleUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """
    Update a workspace member's role or transfer ownership.
    Strictly owner-only. If the owner demotes themselves, they must specify
    new_owner_user_id (another existing member or co-owner) so the workspace always has an owner.
    """
    caller_role = await authz_service.get_workspace_role(current_user.id, workspace_id)
    if caller_role != "owner":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the workspace owner can change member roles or transfer ownership",
        )

    workspace = await db.get(Workspace, workspace_id)
    if not workspace:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workspace not found")

    target_mem = (
        await db.execute(
            select(WorkspaceMembership).where(
                WorkspaceMembership.workspace_id == workspace_id,
                WorkspaceMembership.user_id == target_user_id,
            )
        )
    ).scalar_one_or_none()
    if not target_mem:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workspace member not found")

    if target_user_id == current_user.id:
        if payload.role != "owner":
            if not payload.new_owner_user_id or payload.new_owner_user_id == current_user.id:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="A workspace must have an owner. Select another member or co-owner to promote to owner before demoting yourself.",
                )
            new_owner_mem = (
                await db.execute(
                    select(WorkspaceMembership).where(
                        WorkspaceMembership.workspace_id == workspace_id,
                        WorkspaceMembership.user_id == payload.new_owner_user_id,
                    )
                )
            ).scalar_one_or_none()
            if not new_owner_mem:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Selected new owner is not a member of this workspace",
                )
            new_owner_mem.role = "owner"
            workspace.owner_id = new_owner_mem.user_id
            target_mem.role = payload.role
    else:
        if payload.role == "owner":
            caller_mem = (
                await db.execute(
                    select(WorkspaceMembership).where(
                        WorkspaceMembership.workspace_id == workspace_id,
                        WorkspaceMembership.user_id == current_user.id,
                    )
                )
            ).scalar_one_or_none()
            if caller_mem:
                caller_mem.role = "co_owner"
            workspace.owner_id = target_user_id
            target_mem.role = "owner"
        else:
            target_mem.role = payload.role

    await db.flush()
    target_user = await db.get(User, target_user_id)
    return ResponseEnvelope(
        data=WorkspaceMembershipResponse(
            id=target_mem.id,
            workspace_id=target_mem.workspace_id,
            user_id=target_mem.user_id,
            role=target_mem.role,
            display_name=target_user.display_name if target_user else None,
            email=target_user.email if target_user else None,
            is_private_member=target_user.is_private_member if target_user else False,
            created_at=target_mem.created_at,
        )
    )


@router.delete("/{workspace_id}/members/{target_user_id}", response_model=ResponseEnvelope[dict])
async def revoke_workspace_member(
    workspace_id: uuid.UUID,
    target_user_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """
    Revoke a member from the workspace and clean up their resource grants.
    Requires 'workspace.manage_members'. Nobody (including co-owners) can revoke the owner.
    """
    await authz_service.assert_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability="workspace.manage_members",
    )

    workspace = await db.get(Workspace, workspace_id)
    if not workspace:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workspace not found")

    target_mem = (
        await db.execute(
            select(WorkspaceMembership).where(
                WorkspaceMembership.workspace_id == workspace_id,
                WorkspaceMembership.user_id == target_user_id,
            )
        )
    ).scalar_one_or_none()
    if not target_mem:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workspace member not found")

    if target_mem.role == "owner" or target_user_id == workspace.owner_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot revoke the workspace owner",
        )
    if target_user_id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot revoke yourself from the workspace",
        )

    await db.execute(
        delete(ResourceAccessGrant).where(
            ResourceAccessGrant.workspace_id == workspace_id,
            ResourceAccessGrant.user_id == target_user_id,
        )
    )
    await db.delete(target_mem)
    await db.flush()
    return ResponseEnvelope(data={"revoked": True, "user_id": str(target_user_id)})
