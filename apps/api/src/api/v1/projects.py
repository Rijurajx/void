import uuid
from typing import Annotated, List
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from src.core.database import get_db
from src.api.deps import get_current_user, get_authorization_service
from src.models.user import User
from src.models.project import Project
from src.models.access_grant import ResourceAccessGrant
from src.services.authorization_service import AuthorizationService
from src.services.task_service import TaskService
from src.schemas.common import ResponseEnvelope
from src.schemas.project import ProjectCreate, ProjectUpdate, ProjectResponse
from src.schemas.task import ProjectProgressResponse

router = APIRouter(prefix="/projects", tags=["Projects"])


@router.get("", response_model=ResponseEnvelope[List[ProjectResponse]])
async def list_projects(
    workspace_id: Annotated[uuid.UUID, Query(...)],
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    db: Annotated[AsyncSession, Depends(get_db)]
):
    """List projects in workspace filtered by CapBAC permissions."""
    # Check if user has workspace-level project.read (e.g. owner or admin)
    has_ws_read = await authz_service.check_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability="project.read"
    )

    if has_ws_read:
        stmt = select(Project).where(
            Project.workspace_id == workspace_id,
            Project.is_deleted.is_(False)
        )
    else:
        # User only sees projects with explicit direct or inherited access grants
        stmt = (
            select(Project)
            .join(
                ResourceAccessGrant,
                (ResourceAccessGrant.resource_id == Project.id) &
                (ResourceAccessGrant.resource_type == "project") &
                (ResourceAccessGrant.user_id == current_user.id)
            )
            .where(
                Project.workspace_id == workspace_id,
                Project.is_deleted.is_(False)
            )
        )

    result = await db.execute(stmt)
    projects = result.scalars().all()
    return ResponseEnvelope(data=[ProjectResponse.model_validate(p) for p in projects])


@router.post("", response_model=ResponseEnvelope[ProjectResponse], status_code=status.HTTP_201_CREATED)
async def create_project(
    workspace_id: Annotated[uuid.UUID, Query(...)],
    payload: ProjectCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    db: Annotated[AsyncSession, Depends(get_db)]
):
    """Create a new project in the workspace. Requires 'project.create'."""
    await authz_service.assert_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability="project.create"
    )

    project = Project(
        workspace_id=workspace_id,
        name=payload.name,
        slug=payload.slug,
        short_description=payload.short_description,
        purpose=payload.purpose,
        priority=payload.priority,
        progress_strategy=payload.progress_strategy,
        start_date=payload.start_date,
        target_date=payload.target_date,
        custom_field_values=payload.custom_field_values,
        created_by=current_user.id
    )
    db.add(project)
    await db.flush()

    # Automatically grant Maintainer role to creator
    grant = ResourceAccessGrant(
        workspace_id=workspace_id,
        user_id=current_user.id,
        resource_type="project",
        resource_id=project.id,
        role="maintainer",
        is_inherited=False,
        granted_by=current_user.id
    )
    db.add(grant)
    await db.flush()

    return ResponseEnvelope(data=ProjectResponse.model_validate(project))


@router.get("/{project_id}", response_model=ResponseEnvelope[ProjectResponse])
async def get_project(
    project_id: uuid.UUID,
    workspace_id: Annotated[uuid.UUID, Query(...)],
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    db: Annotated[AsyncSession, Depends(get_db)]
):
    """Get project details. Requires 'project.read'."""
    await authz_service.assert_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability="project.read",
        resource_type="project",
        resource_id=project_id
    )

    project = await db.get(Project, project_id)
    if not project or project.is_deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    return ResponseEnvelope(data=ProjectResponse.model_validate(project))


@router.patch("/{project_id}", response_model=ResponseEnvelope[ProjectResponse])
async def update_project(
    project_id: uuid.UUID,
    workspace_id: Annotated[uuid.UUID, Query(...)],
    payload: ProjectUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Update project details. Requires 'project.update'."""
    await authz_service.assert_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability="project.update",
        resource_type="project",
        resource_id=project_id,
    )

    project = await db.get(Project, project_id)
    if not project or project.is_deleted or project.workspace_id != workspace_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(project, field, value)
    await db.flush()
    return ResponseEnvelope(data=ProjectResponse.model_validate(project))


@router.delete("/{project_id}", response_model=ResponseEnvelope[dict])
async def delete_project(
    project_id: uuid.UUID,
    workspace_id: Annotated[uuid.UUID, Query(...)],
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Soft-delete a project. Requires 'project.delete'."""
    await authz_service.assert_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability="project.delete",
        resource_type="project",
        resource_id=project_id,
    )

    project = await db.get(Project, project_id)
    if not project or project.is_deleted or project.workspace_id != workspace_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    project.is_deleted = True
    await db.flush()
    return ResponseEnvelope(data={"deleted": True, "id": str(project_id)})


@router.get("/{project_id}/progress", response_model=ResponseEnvelope[ProjectProgressResponse])
async def get_project_progress(
    project_id: uuid.UUID,
    workspace_id: Annotated[uuid.UUID, Query(...)],
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Calculate real-time project progress using the project's configured strategy."""
    await authz_service.assert_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability="project.read",
        resource_type="project",
        resource_id=project_id,
    )

    project = await db.get(Project, project_id)
    if not project or project.is_deleted or project.workspace_id != workspace_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    progress = await TaskService(db).calculate_project_progress(project)
    return ResponseEnvelope(data=progress)
