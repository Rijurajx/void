import html
import ipaddress
import json
import re
import socket
import time
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urljoin, urlparse

import httpx
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from src.core.config import settings
from src.services.ai_usage_service import log_gemini_usage
from src.core.security import hash_token_sha256
from src.models.access_grant import ResourceAccessGrant
from src.models.competition import Competition, CompetitionRound, CompetitionTrack
from src.models.ingestion import ExtractedFact, SourceRecord
from src.models.user import User

BLOCKED_IP_RANGES = [
    ipaddress.ip_network("127.0.0.0/8"),
    ipaddress.ip_network("10.0.0.0/8"),
    ipaddress.ip_network("172.16.0.0/12"),
    ipaddress.ip_network("192.168.0.0/16"),
    ipaddress.ip_network("169.254.0.0/16"),
    ipaddress.ip_network("0.0.0.0/8"),
    ipaddress.ip_network("::1/128"),
    ipaddress.ip_network("fc00::/7"),
    ipaddress.ip_network("fe80::/10"),
]

MAX_PAYLOAD_BYTES = 5 * 1024 * 1024  # 5MB hard cap for HTML/text
MAX_REDIRECTS = 3


def _is_blocked_ip(ip_str: str) -> bool:
    ip = ipaddress.ip_address(ip_str)
    if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved or ip.is_multicast:
        return True
    return any(ip in net for net in BLOCKED_IP_RANGES)


def validate_public_url(url: str) -> str:
    """Validate URL scheme, hostname, and resolved IPs against SSRF rules."""
    parsed = urlparse(url.strip())
    if parsed.scheme.lower() not in ("http", "https"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only http and https URLs are permitted.",
        )
    if not parsed.hostname:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid URL: missing hostname.",
        )
    if parsed.username or parsed.password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Credentials in URL are not permitted.",
        )

    host = parsed.hostname.lower()
    if host in ("localhost", "localhost.localdomain") or host.endswith((".local", ".internal")):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Private or internal hostnames are blocked by SSRF policy.",
        )

    # Direct IP literal check
    try:
        ipaddress.ip_address(host)
        if _is_blocked_ip(host):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Target IP address is blocked by SSRF policy.",
            )
        return url.strip()
    except ValueError:
        pass

    # Pre-flight DNS resolution
    try:
        addr_info = socket.getaddrinfo(host, parsed.port or (443 if parsed.scheme == "https" else 80))
    except socket.gaierror as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Could not resolve hostname '{host}': {exc}",
        )

    if not addr_info:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"No DNS records found for '{host}'.",
        )

    for info in addr_info:
        ip_addr = info[4][0]
        if _is_blocked_ip(ip_addr):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Resolved IP {ip_addr} is blocked by SSRF policy.",
            )

    return url.strip()


def extract_text_from_html(raw_html: str) -> Tuple[str, Dict[str, str]]:
    """Strip scripts/styles and extract clean text + OpenGraph/meta tags."""
    meta: Dict[str, str] = {}
    title_match = re.search(r"<title[^>]*>(.*?)</title>", raw_html, re.IGNORECASE | re.DOTALL)
    if title_match:
        meta["title"] = html.unescape(re.sub(r"\s+", " ", title_match.group(1)).strip())

    for m in re.finditer(
        r'<meta\s+[^>]*?(?:property|name)=["\']([^"\']+)["\'][^>]*?content=["\']([^"\']*)["\']',
        raw_html,
        re.IGNORECASE,
    ):
        meta[m.group(1).lower()] = html.unescape(m.group(2).strip())

    cleaned = re.sub(r"<(script|style|noscript|svg)[^>]*>.*?</\1>", " ", raw_html, flags=re.IGNORECASE | re.DOTALL)
    cleaned = re.sub(r"<(br|p|div|li|h[1-6]|tr)[^>]*>", "\n", cleaned, flags=re.IGNORECASE)
    cleaned = re.sub(r"<[^>]+>", " ", cleaned)
    cleaned = html.unescape(cleaned)
    lines = [re.sub(r"[ \t]+", " ", ln).strip() for ln in cleaned.splitlines()]
    normalized = "\n".join(ln for ln in lines if ln)
    return normalized, meta


def _heuristic_extract_facts(
    text: str, meta: Dict[str, str], source_url: Optional[str] = None
) -> List[Dict[str, Any]]:
    """Deterministic fallback extractor producing structured facts with verbatim quotes."""
    facts: List[Dict[str, Any]] = []
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]

    title = meta.get("og:title") or meta.get("title") or (lines[0][:140] if lines else None)
    if title:
        facts.append(
            {
                "target_field": "name",
                "extracted_value": title[:180],
                "confidence_score": 0.9 if meta.get("og:title") else 0.72,
                "evidence_quote": title[:220],
            }
        )

    desc = meta.get("og:description") or meta.get("description")
    if not desc and len(lines) > 1:
        desc = " ".join(lines[1:4])[:400]
    if desc:
        facts.append(
            {
                "target_field": "short_description",
                "extracted_value": desc[:600],
                "confidence_score": 0.85 if meta.get("og:description") else 0.65,
                "evidence_quote": desc[:240],
            }
        )

    # Organizer
    org_match = re.search(
        r"(?:organized by|hosted by|presented by|organizer[:\s]+)([A-Za-z0-9 &.,'-]{2,80})",
        text,
        re.IGNORECASE,
    )
    if org_match:
        org = org_match.group(1).strip().rstrip(".,")
        facts.append(
            {
                "target_field": "organizer",
                "extracted_value": org,
                "confidence_score": 0.78,
                "evidence_quote": org_match.group(0)[:200],
            }
        )
    elif source_url:
        host = (urlparse(source_url).hostname or "").replace("www.", "")
        if host:
            facts.append(
                {
                    "target_field": "organizer",
                    "extracted_value": host.split(".")[0].capitalize(),
                    "confidence_score": 0.55,
                    "evidence_quote": f"Derived from source domain: {host}",
                }
            )

    # Prize pool
    prize_match = re.search(
        r"(?:prize(?:\s+pool)?[:\s]*)?((?:\$|₹|€|£|USD\s*|INR\s*)[0-9,]+(?:\s*(?:k|K|M|\+|in prizes|worth))?(?:[^\n]{0,40}))",
        text,
        re.IGNORECASE,
    )
    if prize_match:
        facts.append(
            {
                "target_field": "prize_pool",
                "extracted_value": prize_match.group(1).strip()[:120],
                "confidence_score": 0.8,
                "evidence_quote": prize_match.group(0).strip()[:200],
            }
        )

    # Format
    lower = text.lower()
    fmt = "online"
    fmt_quote = "Defaulted to online format"
    if "hybrid" in lower:
        fmt = "hybrid"
        fmt_quote = "Detected 'hybrid' format in page text"
    elif "in-person" in lower or "in person" in lower or "offline" in lower:
        fmt = "offline"
        fmt_quote = "Detected in-person/offline format in page text"
    elif "online" in lower or "virtual" in lower:
        fmt = "online"
        fmt_quote = "Detected online/virtual format in page text"
    facts.append(
        {
            "target_field": "format",
            "extracted_value": fmt,
            "confidence_score": 0.75,
            "evidence_quote": fmt_quote,
        }
    )

    # Deadline / date pattern (ISO or Month DD, YYYY)
    date_match = re.search(
        r"(?:submission\s+deadline|deadline|submit\s+by|ends\s+on)[:\s-]*([A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4}(?:\s+\d{1,2}:\d{2})?|\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2})?)",
        text,
        re.IGNORECASE,
    )
    if date_match:
        raw_dt = date_match.group(1).strip()
        parsed_iso = None
        for pattern in ("%Y-%m-%dT%H:%M", "%Y-%m-%d %H:%M", "%Y-%m-%d", "%B %d, %Y", "%B %d %Y", "%b %d, %Y", "%b %d %Y"):
            try:
                dt = datetime.strptime(raw_dt, pattern).replace(tzinfo=timezone.utc)
                parsed_iso = dt.isoformat()
                break
            except ValueError:
                continue
        if parsed_iso:
            facts.append(
                {
                    "target_field": "submission_deadline",
                    "extracted_value": parsed_iso,
                    "confidence_score": 0.82,
                    "evidence_quote": date_match.group(0).strip()[:200],
                }
            )

    return facts


async def _gemini_extract_facts(
    text: str,
    source_url: Optional[str],
    user_id: Optional[uuid.UUID] = None,
    db: Optional[AsyncSession] = None,
) -> Optional[List[Dict[str, Any]]]:
    """Use Gemini API when GEMINI_API_KEY is configured to extract structured competition facts."""
    if not settings.GEMINI_API_KEY:
        return None

    prompt = (
        "Extract structured hackathon/competition metadata from the following page text.\n"
        "Return a JSON array of objects, where each object has:\n"
        '- "target_field": one of ["name", "organizer", "short_description", "prize_pool", "format", "location", "submission_deadline", "registration_deadline", "rules_summary", "judging_criteria", "tracks", "rounds"]\n'
        '- "extracted_value": string (ISO-8601 UTC string for deadlines; "online"|"offline"|"hybrid" for format; array of strings for tracks; array of {"name": str, "deadline": str|null} for rounds)\n'
        '- "confidence_score": float between 0.0 and 1.0\n'
        '- "evidence_quote": exact short quote from the text supporting this value\n\n'
        f"Source URL: {source_url or 'manual_paste'}\n"
        f"Page Text:\n{text[:12000]}"
    )

    model_name = "gemini-3-flash-preview"
    endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={settings.GEMINI_API_KEY}"
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            t0 = time.monotonic()
            resp = await client.post(
                endpoint,
                json={
                    "contents": [{"parts": [{"text": prompt}]}],
                    "generationConfig": {"responseMimeType": "application/json"},
                },
            )
            latency_ms = int((time.monotonic() - t0) * 1000)
            if resp.status_code != 200:
                await log_gemini_usage(
                    model=model_name,
                    feature="ingestion",
                    status_code=resp.status_code,
                    latency_ms=latency_ms,
                    error_message=resp.text[:250],
                    user_id=user_id,
                    db=db,
                )
                return None
            data = resp.json()
            await log_gemini_usage(
                model=model_name,
                feature="ingestion",
                status_code=200,
                latency_ms=latency_ms,
                resp_json=data,
                user_id=user_id,
                db=db,
            )
            raw_json = data["candidates"][0]["content"]["parts"][0]["text"]
            parsed = json.loads(raw_json)
            if isinstance(parsed, list):
                return [item for item in parsed if isinstance(item, dict) and item.get("target_field")]
    except Exception:
        return None
    return None


def _to_slug(name: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower().strip()).strip("-")
    return slug[:160] or f"comp-{uuid.uuid4().hex[:8]}"


class IngestionService:
    """SSRF-guarded multi-tier fetcher, structured extractor, and staged proposal engine."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def fetch_public_url(self, url: str) -> Tuple[str, Dict[str, str], str]:
        """Fetch URL safely with pre-flight DNS SSRF checks, redirect validation, and payload cap."""
        current_url = validate_public_url(url)
        async with httpx.AsyncClient(
            timeout=httpx.Timeout(10.0, connect=5.0),
            follow_redirects=False,
            headers={"User-Agent": "VOID-Ingestion/1.0 (+https://void.app)"},
        ) as client:
            for _ in range(MAX_REDIRECTS + 1):
                resp = await client.get(current_url)
                if resp.status_code in (301, 302, 303, 307, 308):
                    location = resp.headers.get("location")
                    if not location:
                        raise HTTPException(status_code=400, detail="Redirect missing Location header.")
                    current_url = validate_public_url(urljoin(current_url, location))
                    continue

                if resp.status_code >= 400:
                    raise HTTPException(
                        status_code=400,
                        detail=f"Remote URL returned HTTP {resp.status_code}. Use Manual Paste fallback if the site blocks automated fetchers.",
                    )

                raw_bytes = resp.content[:MAX_PAYLOAD_BYTES]
                decoded = raw_bytes.decode(resp.encoding or "utf-8", errors="replace")
                text, meta = extract_text_from_html(decoded)
                return text, meta, current_url

        raise HTTPException(status_code=400, detail="Too many redirects while fetching URL.")

    async def ingest(
        self,
        user: User,
        workspace_id: uuid.UUID,
        url: Optional[str] = None,
        raw_text: Optional[str] = None,
        competition_id: Optional[uuid.UUID] = None,
    ) -> SourceRecord:
        if not url and not raw_text:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Provide either a public URL or raw text to ingest.",
            )

        meta: Dict[str, str] = {}
        fetch_tier = "manual_paste"
        final_url = None
        if url:
            fetch_tier = "http"
            normalized_text, meta, final_url = await self.fetch_public_url(url)
        else:
            normalized_text = (raw_text or "").strip()

        if not normalized_text:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No readable text could be extracted from the source.",
            )

        content_hash = hash_token_sha256(normalized_text)
        source_record = SourceRecord(
            workspace_id=workspace_id,
            competition_id=competition_id,
            source_url=final_url or url,
            source_title=meta.get("og:title") or meta.get("title") or "Ingested Competition Source",
            fetch_tier=fetch_tier,
            content_hash=content_hash,
            raw_snippet=normalized_text[:1500],
            status="staged",
            created_by=user.id,
        )
        self.db.add(source_record)
        await self.db.flush()

        extracted = await _gemini_extract_facts(normalized_text, final_url or url, user_id=user.id, db=self.db)
        if not extracted:
            extracted = _heuristic_extract_facts(normalized_text, meta, final_url or url)

        for item in extracted:
            val = item.get("extracted_value")
            if val is None or val == "":
                continue
            fact = ExtractedFact(
                source_record_id=source_record.id,
                target_field=str(item["target_field"])[:100],
                extracted_value=val,
                confidence_score=float(item.get("confidence_score", 0.75)),
                evidence_quote=str(item.get("evidence_quote", "Extracted from source"))[:500],
                status="pending",
                is_verified=False,
            )
            self.db.add(fact)

        await self.db.commit()
        res = await self.db.execute(
            select(SourceRecord)
            .options(selectinload(SourceRecord.facts))
            .where(SourceRecord.id == source_record.id)
        )
        return res.scalar_one()

    async def apply_proposal(
        self,
        user: User,
        workspace_id: uuid.UUID,
        source_record_id: uuid.UUID,
        approved_fact_ids: List[uuid.UUID],
        overrides: Dict[str, Any],
        competition_id: Optional[uuid.UUID] = None,
    ) -> Tuple[Competition, List[str]]:
        res = await self.db.execute(
            select(SourceRecord)
            .options(selectinload(SourceRecord.facts))
            .where(
                SourceRecord.id == source_record_id,
                SourceRecord.workspace_id == workspace_id,
            )
        )
        sr = res.scalar_one_or_none()
        if not sr:
            raise HTTPException(status_code=404, detail="Proposal source record not found.")

        approved_set = set(approved_fact_ids)
        field_values: Dict[str, Any] = {}
        for fact in sr.facts:
            if approved_set and fact.id not in approved_set:
                fact.status = "rejected"
                continue
            val = overrides.get(fact.target_field, fact.extracted_value)
            field_values[fact.target_field] = val
            fact.status = "approved"
            fact.is_verified = True
            fact.verified_by = user.id

        target_comp_id = competition_id or sr.competition_id
        comp: Optional[Competition] = None
        if target_comp_id:
            comp = await self.db.get(Competition, target_comp_id)
            if not comp or comp.workspace_id != workspace_id or comp.is_deleted:
                raise HTTPException(status_code=404, detail="Target competition not found.")
        else:
            name = str(field_values.get("name") or sr.source_title or "Imported Competition")[:200]
            base_slug = _to_slug(name)
            slug = f"{base_slug}-{uuid.uuid4().hex[:6]}"
            comp = Competition(
                workspace_id=workspace_id,
                name=name,
                slug=slug,
                official_website=sr.source_url,
                created_by=user.id,
            )
            self.db.add(comp)
            await self.db.flush()
            self.db.add(
                ResourceAccessGrant(
                    workspace_id=workspace_id,
                    user_id=user.id,
                    resource_type="competition",
                    resource_id=comp.id,
                    role="maintainer",
                    is_inherited=False,
                    granted_by=user.id,
                )
            )

        scalar_fields = {
            "name",
            "organizer",
            "short_description",
            "prize_pool",
            "format",
            "location",
            "rules_summary",
            "judging_criteria",
        }
        datetime_fields = {"submission_deadline", "registration_deadline"}

        applied_fields: List[str] = []
        for k, v in field_values.items():
            if k in scalar_fields and v is not None:
                setattr(comp, k, str(v))
                applied_fields.append(k)
            elif k in datetime_fields and v:
                try:
                    dt = datetime.fromisoformat(str(v).replace("Z", "+00:00"))
                    setattr(comp, k, dt)
                    applied_fields.append(k)
                except ValueError:
                    pass
            elif k == "tracks" and isinstance(v, list):
                for tr_name in v:
                    if isinstance(tr_name, str) and tr_name.strip():
                        self.db.add(
                            CompetitionTrack(competition_id=comp.id, name=tr_name.strip()[:150])
                        )
                applied_fields.append("tracks")
            elif k == "rounds" and isinstance(v, list):
                for idx, rnd in enumerate(v, start=1):
                    if isinstance(rnd, dict) and rnd.get("name"):
                        dl = None
                        if rnd.get("deadline"):
                            try:
                                dl = datetime.fromisoformat(str(rnd["deadline"]).replace("Z", "+00:00"))
                            except ValueError:
                                dl = None
                        self.db.add(
                            CompetitionRound(
                                competition_id=comp.id,
                                name=str(rnd["name"])[:150],
                                round_order=idx,
                                deadline=dl,
                            )
                        )
                applied_fields.append("rounds")

        sr.competition_id = comp.id
        sr.status = "applied"
        await self.db.commit()
        return comp, applied_fields
