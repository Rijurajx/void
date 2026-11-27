import uuid
from typing import Annotated, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from src.core.database import get_db
from src.api.deps import get_current_user, get_authorization_service
from src.models.user import User
from src.models.task import Task, TaskAssignee, TaskDependency
from src.models.access_grant import ResourceAccessGrant
from src.services.authorization_service import AuthorizationService
from src.services.task_service import TaskService
from src.schemas.common import ResponseEnvelope
from src.schemas.task import (
    TaskCreate,
    TaskUpdate,
    TaskResponse,
    TaskDependencyCreate,
    TaskDependencyResponse,
)

router = APIRouter(prefix="/tasks", tags=["Tasks"])


def get_task_service(db: Annotated[AsyncSession, Depends(get_db)]) -> TaskService:
    return TaskService(db)


@router.get("", response_model=ResponseEnvelope[List[TaskResponse]])
async def list_tasks(
    workspace_id: Annotated[uuid.UUID, Query(...)],
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    task_service: Annotated[TaskService, Depends(get_task_service)],
    project_id: Optional[uuid.UUID] = Query(default=None),
    competition_id: Optional[uuid.UUID] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    db: AsyncSession = Depends(get_db),
):
    """List tasks in a workspace (filtered by CapBAC permissions and direct assignments)."""
    if project_id:
        await authz_service.assert_capability(
            user=current_user,
            workspace_id=workspace_id,
            required_capability="task.read",
            resource_type="project",
            resource_id=project_id,
        )
        tasks = await task_service.list_tasks(
            workspace_id=workspace_id,
            project_id=project_id,
            competition_id=competition_id,
            status_filter=status_filter,
        )
        return ResponseEnvelope(data=await task_service.to_responses(tasks))

    has_ws_read = await authz_service.check_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability="task.read",
    )
    if has_ws_read:
        tasks = await task_service.list_tasks(
            workspace_id=workspace_id,
            competition_id=competition_id,
            status_filter=status_filter,
        )
        return ResponseEnvelope(data=await task_service.to_responses(tasks))

    # Non-admin member: return tasks assigned to user, created by user, or in granted projects/competitions
    granted_projects = select(ResourceAccessGrant.resource_id).where(
        ResourceAccessGrant.workspace_id == workspace_id,
        ResourceAccessGrant.user_id == current_user.id,
        ResourceAccessGrant.resource_type == "project",
    )
    granted_comps = select(ResourceAccessGrant.resource_id).where(
        ResourceAccessGrant.workspace_id == workspace_id,
        ResourceAccessGrant.user_id == current_user.id,
        ResourceAccessGrant.resource_type == "competition",
    )
    assigned_tasks = select(TaskAssignee.task_id).where(
        TaskAssignee.user_id == current_user.id
    )

    stmt = select(Task).where(
        Task.workspace_id == workspace_id,
        or_(
            Task.id.in_(assigned_tasks),
            Task.created_by == current_user.id,
            Task.project_id.in_(granted_projects),
            Task.competition_id.in_(granted_comps),
        ),
    )
    if competition_id:
        stmt = stmt.where(Task.competition_id == competition_id)
    if status_filter:
        stmt = stmt.where(Task.status == status_filter)
    stmt = stmt.order_by(Task.created_at.desc())
    tasks = list((await db.execute(stmt)).scalars().unique().all())
    return ResponseEnvelope(data=await task_service.to_responses(tasks))


@router.post("", response_model=ResponseEnvelope[TaskResponse], status_code=status.HTTP_201_CREATED)
async def create_task(
    payload: TaskCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    task_service: Annotated[TaskService, Depends(get_task_service)],
):
    """Create a task linked to a project and/or hackathon. At least one is mandatory."""
    if not payload.project_id and not payload.competition_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A task must belong to at least one project or hackathon.",
        )

    await authz_service.assert_capability(
        user=current_user,
        workspace_id=payload.workspace_id,
        required_capability="task.create",
        resource_type="project" if payload.project_id else "competition",
        resource_id=payload.project_id or payload.competition_id,
    )

    task = await task_service.create_task(payload, created_by=current_user.id)
    resps = await task_service.to_responses([task])
    return ResponseEnvelope(data=resps[0])


@router.patch("/{task_id}", response_model=ResponseEnvelope[TaskResponse])
async def update_task(
    task_id: uuid.UUID,
    payload: TaskUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    task_service: Annotated[TaskService, Depends(get_task_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Update a task. Assignees can always update their own task's progress status."""
    task = await db.get(Task, task_id)
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")

    is_assignee = (
        await db.execute(
            select(TaskAssignee).where(
                TaskAssignee.task_id == task.id,
                TaskAssignee.user_id == current_user.id,
            )
        )
    ).scalar_one_or_none() is not None

    patch_fields = set(payload.model_dump(exclude_unset=True).keys())
    status_only_update = patch_fields.issubset({"status"})

    if not (is_assignee and status_only_update):
        required_cap = "task.complete" if payload.status == "done" else "task.update"
        res_type = (
            "project"
            if task.project_id
            else "competition"
            if task.competition_id
            else None
        )
        res_id = task.project_id or task.competition_id
        await authz_service.assert_capability(
            user=current_user,
            workspace_id=task.workspace_id,
            required_capability=required_cap,
            resource_type=res_type,
            resource_id=res_id,
        )

    updated = await task_service.update_task(task, payload)
    resps = await task_service.to_responses([updated])
    return ResponseEnvelope(data=resps[0])


@router.delete("/{task_id}", response_model=ResponseEnvelope[dict])
async def delete_task(
    task_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Delete a task."""
    task = await db.get(Task, task_id)
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")

    await authz_service.assert_capability(
        user=current_user,
        workspace_id=task.workspace_id,
        required_capability="task.delete",
        resource_type="project" if task.project_id else None,
        resource_id=task.project_id,
    )

    await db.delete(task)
    await db.flush()
    return ResponseEnvelope(data={"deleted": True, "id": str(task_id)})


@router.post("/{task_id}/dependencies", response_model=ResponseEnvelope[TaskDependencyResponse], status_code=status.HTTP_201_CREATED)
async def add_task_dependency(
    task_id: uuid.UUID,
    payload: TaskDependencyCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    task_service: Annotated[TaskService, Depends(get_task_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Add a prerequisite task dependency with circular dependency detection."""
    dependent = await db.get(Task, task_id)
    prerequisite = await db.get(Task, payload.prerequisite_task_id)
    if not dependent or not prerequisite:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")

    await authz_service.assert_capability(
        user=current_user,
        workspace_id=dependent.workspace_id,
        required_capability="task.update",
        resource_type="project" if dependent.project_id else None,
        resource_id=dependent.project_id,
    )

    dep = await task_service.add_dependency(dependent, prerequisite, payload.dependency_type)
    return ResponseEnvelope(data=TaskDependencyResponse.model_validate(dep))
