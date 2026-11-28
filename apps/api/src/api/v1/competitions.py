import uuid
from typing import Annotated, List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from src.core.database import get_db
from src.api.deps import get_current_user, get_authorization_service
from src.models.user import User
from src.models.project import Project
from src.models.access_grant import ResourceAccessGrant
from src.models.competition import (
    Competition,
    CompetitionTrack,
    CompetitionRound,
)
from src.services.authorization_service import AuthorizationService
from src.services.competition_service import CompetitionService
from src.schemas.common import ResponseEnvelope
from src.schemas.competition import (
    CompetitionCreate,
    CompetitionUpdate,
    CompetitionResponse,
    CompetitionDetailResponse,
    TrackCreate,
    TrackResponse,
    RoundCreate,
    RoundUpdate,
    RoundResponse,
    SubmissionCreate,
    SubmissionResponse,
    CompetitionMemberGrantRequest,
)
from src.schemas.project import ResourceMemberResponse

router = APIRouter(prefix="/competitions", tags=["Competitions"])


def get_comp_service(db: Annotated[AsyncSession, Depends(get_db)]) -> CompetitionService:
    return CompetitionService(db)


@router.get("", response_model=ResponseEnvelope[List[CompetitionResponse]])
async def list_competitions(
    workspace_id: Annotated[uuid.UUID, Query(...)],
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """List competitions in workspace filtered by CapBAC permissions."""
    has_ws_read = await authz_service.check_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability="competition.read",
    )

    if has_ws_read:
        stmt = (
            select(Competition)
            .where(Competition.workspace_id == workspace_id, Competition.is_deleted.is_(False))
            .order_by(Competition.created_at.desc())
        )
    else:
        stmt = (
            select(Competition)
            .join(
                ResourceAccessGrant,
                (ResourceAccessGrant.resource_id == Competition.id)
                & (ResourceAccessGrant.resource_type == "competition")
                & (ResourceAccessGrant.user_id == current_user.id),
            )
            .where(Competition.workspace_id == workspace_id, Competition.is_deleted.is_(False))
            .order_by(Competition.created_at.desc())
        )

    res = await db.execute(stmt)
    comps = res.scalars().all()
    return ResponseEnvelope(data=[CompetitionResponse.model_validate(c) for c in comps])


@router.post("", response_model=ResponseEnvelope[CompetitionResponse], status_code=status.HTTP_201_CREATED)
async def create_competition(
    workspace_id: Annotated[uuid.UUID, Query(...)],
    payload: CompetitionCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    comp_service: Annotated[CompetitionService, Depends(get_comp_service)],
):
    """Create a new hackathon or competition. Requires 'competition.create'."""
    await authz_service.assert_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability="competition.create",
    )

    comp = await comp_service.create_competition(
        workspace_id=workspace_id,
        payload=payload,
        created_by=current_user.id,
    )
    return ResponseEnvelope(data=CompetitionResponse.model_validate(comp))


@router.get("/{comp_id}", response_model=ResponseEnvelope[CompetitionDetailResponse])
async def get_competition(
    comp_id: uuid.UUID,
    workspace_id: Annotated[uuid.UUID, Query(...)],
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    comp_service: Annotated[CompetitionService, Depends(get_comp_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Get full competition detail including tracks, rounds, linked projects, and frozen submissions."""
    await authz_service.assert_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability="competition.read",
        resource_type="competition",
        resource_id=comp_id,
    )

    stmt = (
        select(Competition)
        .options(
            selectinload(Competition.tracks),
            selectinload(Competition.rounds),
            selectinload(Competition.submissions),
        )
        .where(
            Competition.id == comp_id,
            Competition.workspace_id == workspace_id,
            Competition.is_deleted.is_(False),
        )
    )
    comp = (await db.execute(stmt)).scalar_one_or_none()
    if not comp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Competition not found")

    linked = await comp_service.get_linked_projects(comp.id)
    ws_role = await authz_service.get_workspace_role(current_user.id, workspace_id)
    if ws_role in ("owner", "co_owner", "admin"):
        my_role = ws_role
    else:
        g_stmt = select(ResourceAccessGrant.role).where(
            ResourceAccessGrant.user_id == current_user.id,
            ResourceAccessGrant.resource_type == "competition",
            ResourceAccessGrant.resource_id == comp_id,
        )
        my_role = (await db.execute(g_stmt)).scalar_one_or_none() or "viewer"

    detail = CompetitionDetailResponse.model_validate(comp)
    detail.my_role = my_role
    detail.linked_projects = linked
    return ResponseEnvelope(data=detail)


@router.patch("/{comp_id}", response_model=ResponseEnvelope[CompetitionResponse])
async def update_competition(
    comp_id: uuid.UUID,
    workspace_id: Annotated[uuid.UUID, Query(...)],
    payload: CompetitionUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Update competition properties or lifecycle status."""
    await authz_service.assert_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability="competition.update",
        resource_type="competition",
        resource_id=comp_id,
    )

    comp = await db.get(Competition, comp_id)
    if not comp or comp.is_deleted or comp.workspace_id != workspace_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Competition not found")

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(comp, field, value)
    await db.flush()
    return ResponseEnvelope(data=CompetitionResponse.model_validate(comp))


@router.post("/{comp_id}/tracks", response_model=ResponseEnvelope[TrackResponse], status_code=status.HTTP_201_CREATED)
async def add_track(
    comp_id: uuid.UUID,
    workspace_id: Annotated[uuid.UUID, Query(...)],
    payload: TrackCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    await authz_service.assert_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability="competition.update",
        resource_type="competition",
        resource_id=comp_id,
    )
    track = CompetitionTrack(competition_id=comp_id, **payload.model_dump())
    db.add(track)
    await db.flush()
    return ResponseEnvelope(data=TrackResponse.model_validate(track))


@router.post("/{comp_id}/rounds", response_model=ResponseEnvelope[RoundResponse], status_code=status.HTTP_201_CREATED)
async def add_round(
    comp_id: uuid.UUID,
    workspace_id: Annotated[uuid.UUID, Query(...)],
    payload: RoundCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    await authz_service.assert_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability="competition.update",
        resource_type="competition",
        resource_id=comp_id,
    )
    rnd = CompetitionRound(competition_id=comp_id, **payload.model_dump())
    db.add(rnd)
    await db.flush()
    return ResponseEnvelope(data=RoundResponse.model_validate(rnd))


@router.patch("/{comp_id}/rounds/{round_id}", response_model=ResponseEnvelope[RoundResponse])
async def update_round(
    comp_id: uuid.UUID,
    round_id: uuid.UUID,
    workspace_id: Annotated[uuid.UUID, Query(...)],
    payload: RoundUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    await authz_service.assert_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability="competition.update",
        resource_type="competition",
        resource_id=comp_id,
    )
    rnd = await db.get(CompetitionRound, round_id)
    if not rnd or rnd.competition_id != comp_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Round not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(rnd, field, value)
    await db.flush()
    return ResponseEnvelope(data=RoundResponse.model_validate(rnd))


@router.post("/{comp_id}/projects/{project_id}/link", response_model=ResponseEnvelope[dict])
async def link_project(
    comp_id: uuid.UUID,
    project_id: uuid.UUID,
    workspace_id: Annotated[uuid.UUID, Query(...)],
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    comp_service: Annotated[CompetitionService, Depends(get_comp_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
    inherit_permissions: bool = Query(default=True),
):
    """Link an independent project to a competition with optional DAG permission inheritance."""
    await authz_service.assert_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability="competition.update",
        resource_type="competition",
        resource_id=comp_id,
    )
    comp = await db.get(Competition, comp_id)
    project = await db.get(Project, project_id)
    if not comp or not project or comp.workspace_id != workspace_id or project.workspace_id != workspace_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Competition or Project not found")

    link = await comp_service.link_project(
        competition=comp,
        project=project,
        inherit_permissions=inherit_permissions,
        actor_id=current_user.id,
    )
    return ResponseEnvelope(data={"linked": True, "link_id": str(link.id), "inherit_permissions": link.inherit_permissions})


@router.delete("/{comp_id}/projects/{project_id}/link", response_model=ResponseEnvelope[dict])
async def unlink_project(
    comp_id: uuid.UUID,
    project_id: uuid.UUID,
    workspace_id: Annotated[uuid.UUID, Query(...)],
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    comp_service: Annotated[CompetitionService, Depends(get_comp_service)],
):
    """Unlink a project from a competition and revoke exclusively inherited permissions."""
    await authz_service.assert_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability="competition.update",
        resource_type="competition",
        resource_id=comp_id,
    )
    await comp_service.unlink_project(competition_id=comp_id, project_id=project_id)
    return ResponseEnvelope(data={"unlinked": True})


@router.get("/{comp_id}/members", response_model=ResponseEnvelope[List[ResourceMemberResponse]])
async def list_competition_members(
    comp_id: uuid.UUID,
    workspace_id: Annotated[uuid.UUID, Query(...)],
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """List all members with explicit access to this competition."""
    await authz_service.assert_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability="competition.read",
        resource_type="competition",
        resource_id=comp_id,
    )
    stmt = (
        select(ResourceAccessGrant, User)
        .join(User, User.id == ResourceAccessGrant.user_id)
        .where(
            ResourceAccessGrant.workspace_id == workspace_id,
            ResourceAccessGrant.resource_type == "competition",
            ResourceAccessGrant.resource_id == comp_id,
        )
    )
    res = await db.execute(stmt)
    members = [
        ResourceMemberResponse(
            grant_id=g.id,
            user_id=u.id,
            display_name=u.display_name,
            email=u.email,
            is_private_member=u.is_private_member,
            role=g.role,
            is_inherited=g.is_inherited,
        )
        for g, u in res.all()
    ]
    return ResponseEnvelope(data=members)


@router.post("/{comp_id}/members", response_model=ResponseEnvelope[dict])
async def grant_competition_member(
    comp_id: uuid.UUID,
    workspace_id: Annotated[uuid.UUID, Query(...)],
    payload: CompetitionMemberGrantRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
):
    """Grant a workspace member access to this competition (propagates to linked projects)."""
    await authz_service.assert_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability="competition.manage_members",
        resource_type="competition",
        resource_id=comp_id,
    )
    grant = await authz_service.grant_competition_access(
        workspace_id=workspace_id,
        competition_id=comp_id,
        target_user_id=payload.user_id,
        role=payload.role,
        granted_by=current_user.id,
    )
    return ResponseEnvelope(data={"granted": True, "grant_id": str(grant.id), "role": grant.role})


@router.delete("/{comp_id}/members/{user_id}", response_model=ResponseEnvelope[dict])
async def revoke_competition_member(
    comp_id: uuid.UUID,
    user_id: uuid.UUID,
    workspace_id: Annotated[uuid.UUID, Query(...)],
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
):
    """Revoke competition access and cascade-revoke exclusively inherited project permissions."""
    await authz_service.assert_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability="competition.manage_members",
        resource_type="competition",
        resource_id=comp_id,
    )
    await authz_service.revoke_competition_access(competition_id=comp_id, target_user_id=user_id)
    return ResponseEnvelope(data={"revoked": True})


@router.post("/{comp_id}/submissions", response_model=ResponseEnvelope[SubmissionResponse], status_code=status.HTTP_201_CREATED)
async def create_submission_snapshot(
    comp_id: uuid.UUID,
    workspace_id: Annotated[uuid.UUID, Query(...)],
    payload: SubmissionCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    comp_service: Annotated[CompetitionService, Depends(get_comp_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Create an immutable frozen submission snapshot for this competition."""
    await authz_service.assert_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability="competition.update",
        resource_type="competition",
        resource_id=comp_id,
    )
    comp = await db.get(Competition, comp_id)
    if not comp or comp.is_deleted or comp.workspace_id != workspace_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Competition not found")

    submission = await comp_service.create_frozen_submission(
        competition=comp,
        payload=payload,
        submitted_by=current_user.id,
    )
    return ResponseEnvelope(data=SubmissionResponse.model_validate(submission))


@router.delete("/{comp_id}", response_model=ResponseEnvelope[dict])
async def delete_competition(
    comp_id: uuid.UUID,
    workspace_id: Annotated[uuid.UUID, Query(...)],
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Soft-delete a competition/hackathon. Requires 'competition.delete'."""
    await authz_service.assert_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability="competition.delete",
        resource_type="competition",
        resource_id=comp_id,
    )
    comp = await db.get(Competition, comp_id)
    if not comp or comp.is_deleted or comp.workspace_id != workspace_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Competition not found")

    comp.is_deleted = True
    await db.flush()
    return ResponseEnvelope(data={"deleted": True, "id": str(comp_id)})
