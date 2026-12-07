from typing import Annotated, Optional
from fastapi import APIRouter, Depends, Header
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from src.api.deps import get_current_user
from src.core.database import get_db
from src.models.user import User
from src.schemas.common import ResponseEnvelope
from src.services.push_service import PushService

router = APIRouter(prefix="/push", tags=["Web Push"])


class PushKeysInput(BaseModel):
    p256dh: str = Field(..., min_length=10)
    auth: str = Field(..., min_length=6)


class PushSubscribeRequest(BaseModel):
    endpoint: str = Field(..., min_length=10)
    keys: PushKeysInput


class PushUnsubscribeRequest(BaseModel):
    endpoint: str = Field(..., min_length=10)


@router.get("/vapid-public-key", response_model=ResponseEnvelope[dict])
async def get_vapid_public_key(
    _current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    svc = PushService(db)
    pub_key, _ = await svc.get_or_create_vapid_keys()
    return ResponseEnvelope(data={"public_key": pub_key})


@router.post("/subscribe", response_model=ResponseEnvelope[dict])
async def subscribe_push(
    payload: PushSubscribeRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    user_agent: Annotated[Optional[str], Header()] = None,
):
    svc = PushService(db)
    sub = await svc.subscribe(
        user=current_user,
        endpoint=payload.endpoint,
        p256dh=payload.keys.p256dh,
        auth=payload.keys.auth,
        user_agent=user_agent,
    )
    return ResponseEnvelope(data={"subscribed": True, "id": str(sub.id)})


@router.post("/unsubscribe", response_model=ResponseEnvelope[dict])
async def unsubscribe_push(
    payload: PushUnsubscribeRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    svc = PushService(db)
    await svc.unsubscribe(user=current_user, endpoint=payload.endpoint)
    return ResponseEnvelope(data={"unsubscribed": True})


@router.post("/test", response_model=ResponseEnvelope[dict])
async def send_test_push(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    svc = PushService(db)
    sent = await svc.send_push_to_user(
        user_id=current_user.id,
        title="VOID Push Active",
        body="Real-time hackathon & chat push notifications are enabled on this device.",
        url="/dashboard",
        tag="void-test-push",
    )
    return ResponseEnvelope(data={"sent_devices": sent})
