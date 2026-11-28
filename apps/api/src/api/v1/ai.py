import uuid
from typing import Annotated, List
from fastapi import APIRouter, Depends, Query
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
from src.services.ai_service import VoidAiService, get_available_gemini_models

router = APIRouter(prefix="/ai", tags=["Void AI Companion"])


@router.get("/models", response_model=ResponseEnvelope[List[GeminiModelInfo]])
async def list_ai_models(
    current_user: Annotated[User, Depends(get_current_user)],
):
    """Return available Gemini models for the configured API key."""
    models = await get_available_gemini_models()
    return ResponseEnvelope(data=models)


@router.get("/context-options", response_model=ResponseEnvelope[AiContextOptionsResponse])
async def get_ai_context_options(
    workspace_id: Annotated[uuid.UUID, Query(...)],
    current_user: Annotated[User, Depends(get_current_user)],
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
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Chat with Void AI using optional CapBAC-filtered RAG workspace context."""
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
