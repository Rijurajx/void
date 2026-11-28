import uuid
from typing import Annotated, List, Optional
from fastapi import APIRouter, Depends, Header, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from src.api.deps import get_current_user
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
