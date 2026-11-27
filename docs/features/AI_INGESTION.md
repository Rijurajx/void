# AI INGESTION & ORCHESTRATION ARCHITECTURE — VOID

## 1. Multi-Tier Ingestion Pipeline

The competition ingestion engine extracts structured metadata, rules, tracks, and deadlines from external URLs, documents, or raw text while guaranteeing zero server vulnerability and zero data corruption.

```mermaid
flowchart TD
    URL["User Submits Competition URL"] --> VAL["1. URL Validation & SSRF Guard\n(Block Private IPs, DNS Rebinding, Max 3 Redirects)"]
    VAL --> TIER{"2. Tier Selection"}

    TIER -- Standard HTML --> T1["Tier 1: Fast HTTP Fetcher (httpx)\n+ Trafilatura / Readability Content Extraction"]
    TIER -- JS-Rendered / SPA --> T2["Tier 2: Headless Browser (Playwright)\nLightweight DOM snapshot (Cap: 15MB, 10s Timeout)"]
    TIER -- Blocked / Private --> T3["Tier 3: User Document Upload\n(PDF / Markdown / Manual Paste)"]

    T1 & T2 & T3 --> NORM["3. Content Normalization\nStrip Scripts, Extract Structured Text & Tables"]
    NORM --> LLM["4. AI Extraction Engine (Gemini / Claude / GPT)\nStructured Extraction via Strict Pydantic Schema"]
    LLM --> TZ["5. Date & Timezone Normalizer\n(Preserve Source TZ, Compute UTC Timestamps)"]
    TZ --> PROPOSAL["6. Change Proposal Generator\n(Diff against existing entity fields)"]
    PROPOSAL --> UI["7. Staged Proposal Preview in UI\n(User Approves / Rejects / Edits)"]
    UI --> COMMIT["8. Transactional Commit\n(Saves fields + source provenance records)"]
```

---

## 2. Ingestion Security & SSRF Defense

```python
# Hardened URL Validation Rules
BLOCKED_IP_RANGES = [
    ipaddress.ip_network("127.0.0.0/8"),      # Loopback
    ipaddress.ip_network("10.0.0.0/8"),       # Private Class A
    ipaddress.ip_network("172.16.0.0/12"),    # Private Class B
    ipaddress.ip_network("192.168.0.0/16"),   # Private Class C
    ipaddress.ip_network("169.254.0.0/16"),   # Link-Local (AWS/GCP metadata)
    ipaddress.ip_network("::1/128"),          # IPv6 Loopback
    ipaddress.ip_network("fc00::/7"),         # IPv6 Unique Local
]
```
1. **Pre-Flight DNS Resolution**: Resolve hostname to IP prior to connection. Reject immediately if IP falls in private/cloud-metadata CIDR blocks.
2. **Strict Protocol Whitelist**: Allow only `http` and `https`. Block `file://`, `ftp://`, `gopher://`, `dict://`.
3. **Payload Capping & Timeouts**: Maximum response size = 15MB. Connection timeout = 5s; Read timeout = 10s. Max redirects = 3.

---

## 3. Provenance & Evidence Tracking

AI extractions must never be black boxes. Every extracted fact saves a verifiable audit trail:

```sql
CREATE TABLE source_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    competition_id UUID NOT NULL REFERENCES competitions(id) ON DELETE CASCADE,
    source_url TEXT NOT NULL,
    source_title VARCHAR(255),
    retrieved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    content_hash VARCHAR(64) NOT NULL,
    raw_snippet TEXT
);

CREATE TABLE extracted_facts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_record_id UUID NOT NULL REFERENCES source_records(id) ON DELETE CASCADE,
    target_field VARCHAR(100) NOT NULL, -- e.g. 'submission_deadline'
    extracted_value JSONB NOT NULL,
    confidence_score FLOAT CHECK (confidence_score BETWEEN 0.0 AND 1.0),
    evidence_quote TEXT NOT NULL, -- Exact text excerpt from the page
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    verified_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 4. Context-Aware Assistants & Tool Architecture

AI is embedded natively across four distinct context scopes:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        AI ASSISTANT SCOPES                             │
├─────────────────────┬──────────────────────────────────────────────────┤
│ 1. Global AI        │ Operates across all user-authorized workspaces.  │
│                     │ "What deadlines do I have across all work this   │
│                     │  week? Are any hackathons in conflict?"          │
├─────────────────────┼──────────────────────────────────────────────────┤
│ 2. Workspace AI     │ Operates strictly within single workspace scope. │
│                     │ "Summarize unassigned tasks in the Startup area."│
├─────────────────────┼──────────────────────────────────────────────────┤
│ 3. Project AI       │ Operates inside project specifications, tasks,   │
│                     │ milestones, and branches.                        │
│                     │ "Generate an API test plan for our auth module." │
├─────────────────────┼──────────────────────────────────────────────────┤
│ 4. Competition AI   │ Operates on rules, tracks, judging criteria,     │
│                     │ deliverables, and submission checklists.         │
│                     │ "Compare Track 1 and Track 3 requirements."      │
└─────────────────────┴──────────────────────────────────────────────────┘
```

### Typed Tool Contracts
All AI actions execute through typed, capability-checked tools:
- `get_project(project_id: UUID) -> ProjectContext`
- `search_resources(query: str, workspace_id: UUID) -> List[ResourceSnippet]`
- `fetch_public_url(url: HttpUrl) -> ParsedPageContent`
- `propose_task_creation(project_id: UUID, tasks: List[TaskDraft]) -> ProposalID`
- `propose_field_updates(competition_id: UUID, updates: Dict[str, Any]) -> ProposalID`

**Safety Rule**: Tools can only produce **Proposals**. Only explicit user approval in the UI commits changes to the database.
