import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field, ConfigDict


class IngestUrlRequest(BaseModel):
    url: Optional[str] = None
    raw_text: Optional[str] = None
    competition_id: Optional[uuid.UUID] = None


class ExtractedFactResponse(BaseModel):
    id: uuid.UUID
    source_record_id: uuid.UUID
    target_field: str
    extracted_value: Any
    confidence_score: float
    evidence_quote: str
    status: str
    is_verified: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class SourceRecordProposalResponse(BaseModel):
    id: uuid.UUID
    workspace_id: uuid.UUID
    competition_id: Optional[uuid.UUID] = None
    source_url: Optional[str] = None
    source_title: Optional[str] = None
    fetch_tier: str
    retrieved_at: datetime
    content_hash: str
    raw_snippet: Optional[str] = None
    status: str
    facts: List[ExtractedFactResponse] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)


class ApplyProposalRequest(BaseModel):
    competition_id: Optional[uuid.UUID] = None
    approved_fact_ids: List[uuid.UUID] = Field(default_factory=list)
    overrides: Dict[str, Any] = Field(default_factory=dict)


class ApplyProposalResponse(BaseModel):
    competition_id: uuid.UUID
    competition_name: str
    applied_fields: List[str]
    source_record_id: uuid.UUID
