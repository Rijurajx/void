import uuid
from typing import Annotated, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from src.core.database import get_db
from src.api.deps import get_current_user, get_authorization_service
from src.models.user import User
from src.models.task import Task, TaskDependency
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
):
    """List tasks in a workspace (optionally filtered by project or status)."""
    if project_id:
        await authz_service.assert_capability(
            user=current_user,
            workspace_id=workspace_id,
            required_capability="task.read",
            resource_type="project",
            resource_id=project_id,
        )
    else:
        await authz_service.assert_capability(
            user=current_user,
            workspace_id=workspace_id,
            required_capability="task.read",
        )

    tasks = await task_service.list_tasks(
        workspace_id=workspace_id,
        project_id=project_id,
        status_filter=status_filter,
    )
    return ResponseEnvelope(data=[TaskResponse.model_validate(t) for t in tasks])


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
    return ResponseEnvelope(data=TaskResponse.model_validate(task))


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
    return ResponseEnvelope(data=TaskResponse.model_validate(updated))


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
