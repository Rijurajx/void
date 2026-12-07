import uuid
from datetime import datetime, timedelta, timezone
from typing import Annotated, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select, update, delete
from sqlalchemy.ext.asyncio import AsyncSession

from src.api.deps import get_authorization_service, get_current_user
from src.core.database import get_db
from src.models.scheduling import CalendarEvent, Notification, Reminder
from src.models.user import User
from src.schemas.common import ResponseEnvelope
from src.schemas.scheduling import (
    CalendarEventCreate,
    CalendarEventResponse,
    ConflictWarning,
    NotificationResponse,
    ProjectedCalendarItem,
    ReminderCreate,
    ReminderResponse,
)
from src.services.authorization_service import AuthorizationService
from src.services.scheduling_service import SchedulingService

router = APIRouter(tags=["Calendar & Scheduling"])


@router.get("/calendar/events", response_model=ResponseEnvelope[List[ProjectedCalendarItem]])
async def get_calendar_events(
    workspace_id: Annotated[uuid.UUID, Query(...)],
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    start_at: Annotated[Optional[datetime], Query()] = None,
    end_at: Annotated[Optional[datetime], Query()] = None,
):
    """Return CapBAC-filtered projected calendar items for the given workspace and window."""
    now = datetime.now(timezone.utc)
    window_start = start_at or (now - timedelta(days=14))
    window_end = end_at or (now + timedelta(days=45))
    service = SchedulingService(db)
    items = await service.get_projected_calendar(
        user=current_user,
        workspace_id=workspace_id,
        start_at=window_start,
        end_at=window_end,
    )
    return ResponseEnvelope(data=items)


@router.post(
    "/calendar/events",
    response_model=ResponseEnvelope[CalendarEventResponse],
    status_code=status.HTTP_201_CREATED,
)
async def create_calendar_event(
    payload: CalendarEventCreate,
    workspace_id: Annotated[uuid.UUID, Query(...)],
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Create a custom calendar event in the workspace."""
    await authz_service.assert_capability(
        user=current_user, workspace_id=workspace_id, required_capability="workspace.read"
    )
    event = CalendarEvent(
        workspace_id=workspace_id,
        title=payload.title,
        description=payload.description,
        start_at=payload.start_at,
        end_at=payload.end_at,
        all_day=payload.all_day,
        event_type=payload.event_type,
        timezone=payload.timezone,
        created_by=current_user.id,
    )
    db.add(event)
    await db.commit()
    await db.refresh(event)
    return ResponseEnvelope(data=CalendarEventResponse.model_validate(event))


@router.delete("/calendar/events/{event_id}", response_model=ResponseEnvelope[dict])
async def delete_calendar_event(
    event_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Delete a custom calendar event (creator or workspace admin)."""
    res = await db.execute(select(CalendarEvent).where(CalendarEvent.id == event_id))
    event = res.scalar_one_or_none()
    if not event:
        raise HTTPException(status_code=404, detail="Calendar event not found")

    is_admin = await authz_service.check_capability(
        user=current_user, workspace_id=event.workspace_id, required_capability="workspace.admin"
    )
    if event.created_by != current_user.id and not is_admin:
        raise HTTPException(status_code=403, detail="Not permitted to delete this event")

    await db.delete(event)
    await db.commit()
    return ResponseEnvelope(data={"deleted": True, "id": str(event_id)})


@router.get(
    "/calendar/deadlines",
    response_model=ResponseEnvelope[List[ProjectedCalendarItem]],
)
async def get_competition_deadlines(
    workspace_id: Annotated[uuid.UUID, Query(...)],
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """List all CapBAC-authorized competition and round deadlines for reminder selection."""
    service = SchedulingService(db)
    items = await service.get_competition_deadlines(user=current_user, workspace_id=workspace_id)
    return ResponseEnvelope(data=items)


@router.get(
    "/calendar/intelligence/conflicts",
    response_model=ResponseEnvelope[List[ConflictWarning]],
)
async def get_calendar_conflicts(
    workspace_id: Annotated[uuid.UUID, Query(...)],
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Detect overlapping competitions, 48h deadline spikes, and overdue tasks."""
    service = SchedulingService(db)
    conflicts = await service.detect_conflicts(user=current_user, workspace_id=workspace_id)
    return ResponseEnvelope(data=conflicts)


@router.get("/reminders", response_model=ResponseEnvelope[List[ReminderResponse]])
async def list_reminders(
    workspace_id: Annotated[uuid.UUID, Query(...)],
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """List reminders owned by the current user in the given workspace."""
    await authz_service.assert_capability(
        user=current_user, workspace_id=workspace_id, required_capability="workspace.read"
    )
    res = await db.execute(
        select(Reminder)
        .where(
            Reminder.workspace_id == workspace_id,
            Reminder.user_id == current_user.id,
        )
        .order_by(Reminder.remind_at.asc())
    )
    items = [ReminderResponse.model_validate(r) for r in res.scalars().all()]
    return ResponseEnvelope(data=items)


@router.post(
    "/reminders",
    response_model=ResponseEnvelope[ReminderResponse],
    status_code=status.HTTP_201_CREATED,
)
async def create_reminder(
    payload: ReminderCreate,
    workspace_id: Annotated[uuid.UUID, Query(...)],
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Schedule an idempotent transactional reminder."""
    service = SchedulingService(db)
    reminder = await service.create_reminder(
        user=current_user,
        workspace_id=workspace_id,
        resource_type=payload.resource_type,
        resource_id=payload.resource_id,
        title=payload.title,
        remind_at=payload.remind_at,
        channel=payload.channel,
    )
    return ResponseEnvelope(data=ReminderResponse.model_validate(reminder))


@router.delete("/reminders/{reminder_id}", response_model=ResponseEnvelope[dict])
async def cancel_reminder(
    reminder_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Cancel a scheduled reminder owned by the current user."""
    res = await db.execute(
        select(Reminder).where(
            Reminder.id == reminder_id,
            Reminder.user_id == current_user.id,
        )
    )
    reminder = res.scalar_one_or_none()
    if not reminder:
        raise HTTPException(status_code=404, detail="Reminder not found")
    reminder.status = "cancelled"
    await db.commit()
    return ResponseEnvelope(data={"cancelled": True, "id": str(reminder_id)})


@router.get("/notifications", response_model=ResponseEnvelope[List[NotificationResponse]])
async def list_notifications(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    workspace_id: Annotated[Optional[uuid.UUID], Query()] = None,
    unread_only: Annotated[bool, Query()] = False,
):
    """List in-app notifications for the current user."""
    stmt = select(Notification).where(Notification.user_id == current_user.id)
    if workspace_id:
        stmt = stmt.where(Notification.workspace_id == workspace_id)
    if unread_only:
        stmt = stmt.where(Notification.is_read.is_(False))
    stmt = stmt.order_by(Notification.created_at.desc()).limit(50)
    res = await db.execute(stmt)
    items = [NotificationResponse.model_validate(n) for n in res.scalars().all()]
    return ResponseEnvelope(data=items)


@router.post("/notifications/{notification_id}/read", response_model=ResponseEnvelope[NotificationResponse])
async def mark_notification_read(
    notification_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Mark a single notification as read."""
    res = await db.execute(
        select(Notification).where(
            Notification.id == notification_id,
            Notification.user_id == current_user.id,
        )
    )
    notif = res.scalar_one_or_none()
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
    notif.is_read = True
    await db.commit()
    await db.refresh(notif)
    return ResponseEnvelope(data=NotificationResponse.model_validate(notif))


@router.post("/notifications/read-all", response_model=ResponseEnvelope[dict])
async def mark_all_notifications_read(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    workspace_id: Annotated[Optional[uuid.UUID], Query()] = None,
):
    """Mark all unread notifications as read for the current user."""
    stmt = (
        update(Notification)
        .where(
            Notification.user_id == current_user.id,
            Notification.is_read.is_(False),
        )
        .values(is_read=True)
    )
    if workspace_id:
        stmt = stmt.where(Notification.workspace_id == workspace_id)
    await db.execute(stmt)
    await db.commit()
    return ResponseEnvelope(data={"ok": True})


@router.delete("/notifications", response_model=ResponseEnvelope[dict])
async def clear_all_notifications(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    workspace_id: Annotated[Optional[uuid.UUID], Query()] = None,
):
    """Delete all notifications for the current user (optionally scoped to a workspace)."""
    stmt = delete(Notification).where(Notification.user_id == current_user.id)
    if workspace_id:
        stmt = stmt.where(Notification.workspace_id == workspace_id)
    await db.execute(stmt)
    await db.commit()
    return ResponseEnvelope(data={"cleared": True})
