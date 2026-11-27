import uuid
from typing import Annotated, List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from src.api.deps import get_authorization_service, get_current_user
from src.core.database import get_db
from src.models.ingestion import SourceRecord
from src.models.user import User
from src.schemas.common import ResponseEnvelope
from src.schemas.ingestion import (
    ApplyProposalRequest,
    ApplyProposalResponse,
    IngestUrlRequest,
    SourceRecordProposalResponse,
)
from src.services.authorization_service import AuthorizationService
from src.services.ingestion_service import IngestionService

router = APIRouter(prefix="/competitions", tags=["AI Ingestion"])


@router.post(
    "/ingest-url",
    response_model=ResponseEnvelope[SourceRecordProposalResponse],
    status_code=status.HTTP_201_CREATED,
)
async def ingest_competition_url(
    payload: IngestUrlRequest,
    workspace_id: Annotated[uuid.UUID, Query(...)],
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Fetch a public URL (SSRF-guarded) or parse pasted text into a staged proposal."""
    if payload.competition_id:
        await authz_service.assert_capability(
            user=current_user,
            workspace_id=workspace_id,
            required_capability="competition.update",
            resource_type="competition",
            resource_id=payload.competition_id,
        )
    else:
        await authz_service.assert_capability(
            user=current_user,
            workspace_id=workspace_id,
            required_capability="competition.create",
        )

    service = IngestionService(db)
    record = await service.ingest(
        user=current_user,
        workspace_id=workspace_id,
        url=payload.url,
        raw_text=payload.raw_text,
        competition_id=payload.competition_id,
    )
    return ResponseEnvelope(data=SourceRecordProposalResponse.model_validate(record))


@router.get(
    "/proposals",
    response_model=ResponseEnvelope[List[SourceRecordProposalResponse]],
)
async def list_proposals(
    workspace_id: Annotated[uuid.UUID, Query(...)],
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """List staged AI ingestion proposals in the workspace."""
    await authz_service.assert_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability="competition.create",
    )
    res = await db.execute(
        select(SourceRecord)
        .options(selectinload(SourceRecord.facts))
        .where(
            SourceRecord.workspace_id == workspace_id,
            SourceRecord.status == "staged",
        )
        .order_by(SourceRecord.retrieved_at.desc())
        .limit(20)
    )
    items = [SourceRecordProposalResponse.model_validate(r) for r in res.scalars().all()]
    return ResponseEnvelope(data=items)


@router.post(
    "/proposals/{source_record_id}/apply",
    response_model=ResponseEnvelope[ApplyProposalResponse],
)
async def apply_proposal(
    source_record_id: uuid.UUID,
    payload: ApplyProposalRequest,
    workspace_id: Annotated[uuid.UUID, Query(...)],
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Approve selected extracted facts and commit them to a new or existing competition."""
    if payload.competition_id:
        await authz_service.assert_capability(
            user=current_user,
            workspace_id=workspace_id,
            required_capability="competition.update",
            resource_type="competition",
            resource_id=payload.competition_id,
        )
    else:
        await authz_service.assert_capability(
            user=current_user,
            workspace_id=workspace_id,
            required_capability="competition.create",
        )

    service = IngestionService(db)
    comp, applied_fields = await service.apply_proposal(
        user=current_user,
        workspace_id=workspace_id,
        source_record_id=source_record_id,
        approved_fact_ids=payload.approved_fact_ids,
        overrides=payload.overrides,
        competition_id=payload.competition_id,
    )
    return ResponseEnvelope(
        data=ApplyProposalResponse(
            competition_id=comp.id,
            competition_name=comp.name,
            applied_fields=applied_fields,
            source_record_id=source_record_id,
        )
    )


@router.post(
    "/proposals/{source_record_id}/reject",
    response_model=ResponseEnvelope[dict],
)
async def reject_proposal(
    source_record_id: uuid.UUID,
    workspace_id: Annotated[uuid.UUID, Query(...)],
    current_user: Annotated[User, Depends(get_current_user)],
    authz_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Reject and dismiss a staged AI ingestion proposal."""
    await authz_service.assert_capability(
        user=current_user,
        workspace_id=workspace_id,
        required_capability="competition.create",
    )
    res = await db.execute(
        select(SourceRecord).where(
            SourceRecord.id == source_record_id,
            SourceRecord.workspace_id == workspace_id,
        )
    )
    sr = res.scalar_one_or_none()
    if not sr:
        raise HTTPException(status_code=404, detail="Proposal not found.")
    sr.status = "rejected"
    await db.commit()
    return ResponseEnvelope(data={"rejected": True, "id": str(source_record_id)})
