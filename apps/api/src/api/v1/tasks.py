import uuid
from typing import Annotated, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from src.core.database import get_db
from src.api.deps import get_current_user, get_authorization_service
from src.models.user import User
from src.models.task import Task, TaskDependency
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
    status_filter: Optional[str] = Query(default=None, alias="status"),
    db: AsyncSession = Depends(get_db),
):
    """List tasks in a workspace (filtered by CapBAC permissions)."""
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
            status_filter=status_filter,
        )
        return ResponseEnvelope(data=await task_service.to_responses(tasks))

    # Member without workspace-level task.read: only return tasks from explicitly granted projects
    from sqlalchemy import select
    granted_stmt = select(ResourceAccessGrant.resource_id).where(
        ResourceAccessGrant.workspace_id == workspace_id,
        ResourceAccessGrant.user_id == current_user.id,
        ResourceAccessGrant.resource_type == "project",
    )
    granted_project_ids = list((await db.execute(granted_stmt)).scalars().all())
    if not granted_project_ids:
        return ResponseEnvelope(data=[])

    stmt = select(Task).where(
        Task.workspace_id == workspace_id,
        Task.project_id.in_(granted_project_ids),
    )
    if status_filter:
        stmt = stmt.where(Task.status == status_filter)
    stmt = stmt.order_by(Task.sort_order.asc(), Task.created_at.desc())
    tasks = list((await db.execute(stmt)).scalars().all())
    return ResponseEnvelope(data=await task_service.to_responses(tasks))


@router.post("", response_model=ResponseEnvelope[TaskResponse], status_code=status.HTTP_201_CREATED)
async def create_task(
    payload: TaskCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    task_service: Annotated[TaskService, Depends(get_task_service)],
):
    """Create a task in a workspace or project. Requires 'task.create'."""
    await authz_service.assert_capability(
        user=current_user,
        workspace_id=payload.workspace_id,
        required_capability="task.create",
        resource_type="project" if payload.project_id else None,
        resource_id=payload.project_id,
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
    """Update a task's status, title, priority, or estimates."""
    task = await db.get(Task, task_id)
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")

    required_cap = "task.complete" if payload.status == "done" else "task.update"
    await authz_service.assert_capability(
        user=current_user,
        workspace_id=task.workspace_id,
        required_capability=required_cap,
        resource_type="project" if task.project_id else None,
        resource_id=task.project_id,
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
