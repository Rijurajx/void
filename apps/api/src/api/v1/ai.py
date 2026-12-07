import uuid
from typing import Annotated, List, Optional
from fastapi import APIRouter, Depends, Header, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from src.api.deps import get_authorization_service, get_current_user
from src.core.database import get_db
from src.models.user import User
from src.schemas.ai import (
    AiChatRequest,
    AiChatResponse,
    AiContextOptionsResponse,
    GeminiModelInfo,
)
from src.schemas.common import ResponseEnvelope
from src.services.ai_gate_service import AiGateService, verify_void_agent_token
from src.services.ai_service import VoidAiService, get_available_gemini_models
from src.services.ai_usage_service import AiUsageService
from src.services.authorization_service import AuthorizationService

router = APIRouter(prefix="/ai", tags=["Void Agent"])


class VoidGateUnlockRequest(BaseModel):
    password: str = Field(min_length=1, max_length=256)


async def require_void_agent_unlock(
    current_user: Annotated[User, Depends(get_current_user)],
    x_void_agent_token: Annotated[Optional[str], Header(alias="X-Void-Agent-Token")] = None,
) -> User:
    if not verify_void_agent_token(x_void_agent_token, str(current_user.id)):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Void Agent is locked. Password required.",
        )
    return current_user


@router.get("/gate/status", response_model=ResponseEnvelope[dict])
async def get_void_gate_status(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    x_void_agent_token: Annotated[Optional[str], Header(alias="X-Void-Agent-Token")] = None,
):
    """Check whether Void Agent is unlocked or in cooldown for the current user."""
    gate = AiGateService(db)
    data = await gate.get_status(current_user, x_void_agent_token)
    return ResponseEnvelope(data=data)


@router.post("/gate/unlock", response_model=ResponseEnvelope[dict])
async def unlock_void_gate(
    payload: VoidGateUnlockRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Verify Void Agent password (enforces 5 wrong attempts -> 1-hour cooldown)."""
    gate = AiGateService(db)
    token = await gate.unlock(current_user, payload.password)
    return ResponseEnvelope(data={"unlocked": True, "agent_token": token})


@router.get("/models", response_model=ResponseEnvelope[List[GeminiModelInfo]])
async def list_ai_models(
    _unlocked_user: Annotated[User, Depends(require_void_agent_unlock)],
):
    """Return available Gemini models for the configured API key."""
    models = await get_available_gemini_models()
    return ResponseEnvelope(data=models)


@router.get("/context-options", response_model=ResponseEnvelope[AiContextOptionsResponse])
async def get_ai_context_options(
    workspace_id: Annotated[uuid.UUID, Query(...)],
    current_user: Annotated[User, Depends(require_void_agent_unlock)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Return CapBAC-authorized projects, competitions, and tasks with relationship links."""
    service = VoidAiService(db)
    options = await service.get_context_options(user=current_user, workspace_id=workspace_id)
    return ResponseEnvelope(data=options)


@router.post("/chat", response_model=ResponseEnvelope[AiChatResponse])
async def chat_with_void(
    payload: AiChatRequest,
    workspace_id: Annotated[uuid.UUID, Query(...)],
    current_user: Annotated[User, Depends(require_void_agent_unlock)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Chat with Void Agent using optional CapBAC-filtered RAG workspace context."""
    service = VoidAiService(db)
    reply, used_rag, context_summary = await service.chat(
        user=current_user,
        workspace_id=workspace_id,
        model=payload.model,
        mode=payload.mode,
        messages=payload.messages,
        context=payload.context,
    )
    return ResponseEnvelope(
        data=AiChatResponse(
            reply=reply,
            model=payload.model,
            used_rag=used_rag,
            context_summary=context_summary,
        )
    )


@router.get("/usage", response_model=ResponseEnvelope[dict])
async def get_ai_usage_dashboard(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    auth_service: Annotated[AuthorizationService, Depends(get_authorization_service)],
    tier: str = Query(default="free", pattern="^(free|tier1)$"),
    period: str = Query(default="today", pattern="^(today|date|month)$"),
    date: Optional[str] = Query(default=None, description="YYYY-MM-DD"),
    month: Optional[str] = Query(default=None, description="YYYY-MM"),
    workspace_id: Optional[uuid.UUID] = Query(default=None),
    filter_user_id: Optional[uuid.UUID] = Query(default=None),
    feature: Optional[str] = Query(default=None),
    model: Optional[str] = Query(default=None),
    sort: str = Query(default="date_desc", pattern="^(date_desc|date_asc|tokens_desc|tokens_asc)$"),
):
    """Return per-model Gemini token/request usage, daily/monthly quota estimates, and logs."""
    svc = AiUsageService(db)
    data = await svc.get_dashboard(
        user_id=current_user.id,
        tier=tier,
        period=period,
        target_date=date,
        target_month=month,
        workspace_id=workspace_id,
        filter_user_id=filter_user_id,
        feature_filter=feature,
        model_filter=model,
        log_sort=sort,
        current_user=current_user,
        auth_service=auth_service,
    )
    return ResponseEnvelope(data=data)


@router.post("/usage/probe", response_model=ResponseEnvelope[dict])
async def probe_gemini_api_key(
    _current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Verify configured GEMINI_API_KEY against Google AI Studio models endpoint."""
    svc = AiUsageService(db)
    data = await svc.probe_key()
    return ResponseEnvelope(data=data)
