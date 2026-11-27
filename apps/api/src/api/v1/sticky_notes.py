import uuid
from typing import Annotated, List, Literal
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.api.deps import get_authorization_service, get_current_user
from src.core.database import get_db
from src.models.sticky_note import StickyNote
from src.models.user import User
from src.schemas.common import ResponseEnvelope
from src.schemas.sticky_note import (
    StickyNoteCreate,
    StickyNoteResponse,
    StickyNoteUpdate,
)
from src.services.authorization_service import AuthorizationService

router = APIRouter(prefix="/sticky-notes", tags=["Sticky Notes"])


@router.get("", response_model=ResponseEnvelope[List[StickyNoteResponse]])
async def list_sticky_notes(
    workspace_id: Annotated[uuid.UUID, Query(...)],
    resource_type: Annotated[Literal["project", "competition"], Query(...)],
    resource_id: Annotated[uuid.UUID, Query(...)],
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """List sticky notes pinned to a project or competition (requires read access)."""
    await authz_service.assert_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability=f"{resource_type}.read",
        resource_type=resource_type,
        resource_id=resource_id,
    )

    stmt = (
        select(StickyNote, User.display_name)
        .join(User, User.id == StickyNote.created_by)
        .where(
            StickyNote.workspace_id == workspace_id,
            StickyNote.resource_type == resource_type,
            StickyNote.resource_id == resource_id,
        )
        .order_by(StickyNote.created_at.desc())
    )
    rows = (await db.execute(stmt)).all()
    items: List[StickyNoteResponse] = []
    for note, author_name in rows:
        resp = StickyNoteResponse.model_validate(note)
        resp.author_name = author_name
        items.append(resp)
    return ResponseEnvelope(data=items)


@router.post("", response_model=ResponseEnvelope[StickyNoteResponse], status_code=status.HTTP_201_CREATED)
async def create_sticky_note(
    payload: StickyNoteCreate,
    workspace_id: Annotated[uuid.UUID, Query(...)],
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Pin a new sticky note to a project or competition (any member with read access)."""
    await authz_service.assert_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability=f"{payload.resource_type}.read",
        resource_type=payload.resource_type,
        resource_id=payload.resource_id,
    )

    note = StickyNote(
        workspace_id=workspace_id,
        resource_type=payload.resource_type,
        resource_id=payload.resource_id,
        title=payload.title.strip(),
        description=payload.description,
        links=[lnk.model_dump() for lnk in payload.links],
        attachments=[att.model_dump() for att in payload.attachments],
        color=payload.color,
        created_by=current_user.id,
    )
    db.add(note)
    await db.commit()
    await db.refresh(note)
    resp = StickyNoteResponse.model_validate(note)
    resp.author_name = current_user.display_name
    return ResponseEnvelope(data=resp)


@router.patch("/{note_id}", response_model=ResponseEnvelope[StickyNoteResponse])
async def update_sticky_note(
    note_id: uuid.UUID,
    payload: StickyNoteUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Update a sticky note. Strictly only the creator can edit their sticky note."""
    note = await db.get(StickyNote, note_id)
    if not note:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sticky note not found.")

    if note.created_by != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the creator of this sticky note can edit it.",
        )

    data = payload.model_dump(exclude_unset=True)
    if "links" in data and data["links"] is not None:
        data["links"] = [lnk.model_dump() if hasattr(lnk, "model_dump") else lnk for lnk in data["links"]]
    if "attachments" in data and data["attachments"] is not None:
        data["attachments"] = [
            att.model_dump() if hasattr(att, "model_dump") else att for att in data["attachments"]
        ]

    for field, value in data.items():
        setattr(note, field, value)

    await db.commit()
    await db.refresh(note)
    resp = StickyNoteResponse.model_validate(note)
    resp.author_name = current_user.display_name
    return ResponseEnvelope(data=resp)


@router.delete("/{note_id}", response_model=ResponseEnvelope[dict])
async def delete_sticky_note(
    note_id: uuid.UUID,
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Delete a sticky note (creator or workspace admin)."""
    note = await db.get(StickyNote, note_id)
    if not note:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sticky note not found.")

    is_admin = await authz_service.check_capability(
        user=current_user, workspace_id=note.workspace_id, required_capability="workspace.admin"
    )
    if note.created_by != current_user.id and not is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the creator or workspace admin can delete this sticky note.",
        )

    await db.delete(note)
    await db.commit()
    return ResponseEnvelope(data={"deleted": True, "id": str(note_id)})
