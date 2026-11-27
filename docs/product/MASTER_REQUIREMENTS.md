# SYSTEM REQUIREMENTS SPECIFICATION — VOID

## 1. Functional Requirements by Domain

### 1.1 Identity & Authentication
- **FR-ID-01**: Support standard authentication via Google OAuth, GitHub OAuth, and Email Magic Links / Argon2id-hashed passwords.
- **FR-ID-02**: Support Workspace-Scoped Private Identities. A workspace owner/admin can provision an isolated credential (username/ID + temporary high-entropy secret). The invitee activates credentials through a dedicated portal, sets their display profile, and accesses only the issuing workspace.
- **FR-ID-03**: Private members must have unique IDs, audit logs, and rate-limited credential regeneration/revocation. They must be prevented from discovering other workspaces or converting to global accounts without explicit admin approval.
- **FR-ID-04**: Issue cryptographically signed, short-lived JWT access tokens (15 mins) paired with rotating refresh tokens stored in HTTP-only, SameSite=Strict cookies.

### 1.2 Workspaces & Tenancy
- **FR-WS-01**: Users can create, switch between, and manage multiple workspaces (e.g., Engineering, Startup, Hackathons, Freelance).
- **FR-WS-02**: Workspaces act as physical tenant boundaries for custom properties, templates, private members, and default policies.
- **FR-WS-03**: Workspace invitations must not grant implicit resource access. Members join with base role permissions (defaulting to zero resource read capabilities).

### 1.3 Authorization, Access Control & Inheritance
- **FR-AUTH-01**: Dual-layer authorization: Workspace Roles (Owner, Admin, Member, Guest) and Resource-Level Access Grants (Maintainer, Editor, Contributor, Reviewer, Commenter, Viewer).
- **FR-AUTH-02**: Capability resolution: All API operations evaluate fine-grained capability checks (e.g., `project.read`, `task.complete`, `branch.merge`, `ai.apply_changes`).
- **FR-AUTH-03**: Relational Permission Inheritance: Explicit, directed parent-to-child permission propagation (e.g., Hackathon membership grants inherited project access).
- **FR-AUTH-04**: Inheritance Provenance & Revocation: Every inherited capability stores its `source_entity_type` and `source_entity_id`. Disconnecting a project from a hackathon or revoking hackathon membership immediately severs all inherited access lacking an independent direct grant.
- **FR-AUTH-05**: Zero indirect data leakage: Search queries, notifications, file download URLs, AI tool queries, and relational lookups must enforce backend permission filters.

### 1.4 Projects & Resource Repositories
- **FR-PRJ-01**: Projects are first-class, independent entities supporting status, priority, dates, tags, purpose, tech stack, and rich descriptions.
- **FR-PRJ-02**: Dedicated resource repository per project: GitHub/GitLab links, live deployment URLs, demo videos, pitch decks, architecture diagrams, Figma links, research papers, and uploaded files.
- **FR-PRJ-03**: Configurable project tabs (Overview, Tasks, Board, Timeline, Milestones, Documents, Resources, Branches, Reviews, Activity, AI).
- **FR-PRJ-04**: Progress calculation strategies: Manual (0-100%), Completed Task Ratio, Weighted Task Effort, Milestone Completion, or Custom Formula.

### 1.5 Custom Properties & Flexible Schemas
- **FR-PROP-01**: Users can define dynamic custom fields scoped to resources, types, templates, or workspaces.
- **FR-PROP-02**: Supported data types: Short text, Long text, Rich text, Integer, Decimal, Currency, Percentage, Boolean, Date, DateTime, DateRange, Duration, Single/Multi-Select, Status, Priority, URL, User Reference, Entity Relation, Formula, Rollup.
- **FR-PROP-03**: Custom fields support validation rules, required/optional flags, ordering, default values, and schema versions.
- **FR-PROP-04**: Custom properties must support sorting, filtering, grouping, and full-text search without requiring DDL alterations on core tables.
- **FR-PROP-05**: Soft deprecation: Deleting a custom field archives definitions and preserves historical data until explicitly purged.

### 1.6 Tasks, Issues & Workflow Engine
- **FR-TSK-01**: Tasks support title, markdown description, status, priority, assignees, creator, reviewers, estimated/actual effort, due dates, checklists, and tags.
- **FR-TSK-02**: Typed task dependencies: `blocks`, `blocked_by`, `depends_on`, `related_to`, `duplicate_of`, and parent/child subtask trees. Circular dependencies are rejected on creation.
- **FR-TSK-03**: Multiple synchronized views over the same task dataset: List, Kanban Board, Table, Calendar, Timeline/Gantt. Drag-and-drop status and scheduling updates.
- **FR-TSK-04**: Real-time operational synchronization: Task updates, checklist toggles, and status transitions reflect immediately across all connected clients.

### 1.7 Hackathons & Competitions Management
- **FR-COMP-01**: Competitions are first-class entities with independent lifecycles (Discovered, Registered, Building, Submitted, Finalist, Winner, etc.).
- **FR-COMP-02**: Capture organizer info, official links, eligibility rules, prize pools, tracks, problem statements, and judging rubrics.
- **FR-COMP-03**: Support multi-phase competition rounds (Idea Phase, Prototype, Mentorship, Final Submission) with independent deadlines.
- **FR-COMP-04**: Frozen Submission Snapshots: When submitting, generate an immutable cryptographic snapshot capturing exact repo commit hashes, live links, video URLs, pitch decks, and document versions at submission time. Subsequent project edits do not mutate the snapshot.

### 1.8 AI Ingestion & Context-Aware Assistants
- **FR-AI-01**: Ingestion Engine: Given a competition URL or uploaded PDF/text, retrieve content securely, parse structure, extract tracks/deadlines/rules, and normalize timezones to UTC while preserving source timezone.
- **FR-AI-02**: Provenance & Evidence: Extracted values must record source URL, snippet context, extraction timestamp, and confidence score.
- **FR-AI-03**: Change Proposals: AI extractions and suggestions are staged as proposed changesets with visual diffs. Manual user confirmation is strictly required prior to database mutation.
- **FR-AI-04**: Scoped AI Tools: AI assistants operate across four context tiers (Global, Workspace, Project, Competition) with strictly typed, permission-checked tools.

### 1.9 Git-Inspired Project Branching & Merging
- **FR-VC-01**: Enable branch-based review mode on project specifications, architecture documents, pitch content, and custom schemas.
- **FR-VC-02**: Storage efficiency: Branches maintain a base revision pointer and an ordered delta changeset; unchanged assets and blocks remain shared references.
- **FR-VC-03**: Diffs & Reviews: Provide visual three-way comparisons (Base vs. Main vs. Branch) for structured fields and document blocks.
- **FR-VC-04**: Merge Policies: Configurable policies per project (Owner-only, Assigned Reviewer, N Approvals, Unanimous). Merges are transactional and concurrency-safe; stale approvals are invalidated when branch revisions update.

### 1.10 Native Knowledge Base & Documents
- **FR-KB-01**: Native block-based document editor supporting Markdown, headings, callouts, tables, code blocks, KaTeX math, Mermaid diagrams, and asset embeds.
- **FR-KB-02**: Bidirectional linking: Support `@` mentions and internal resource links with automated backlink index calculation.
- **FR-KB-03**: Version history: Track immutable document revisions with restore and diff capabilities.

### 1.11 Unified Calendar & Scheduling Intelligence
- **FR-CAL-01**: Global unified calendar projecting project deadlines, task due dates, hackathon registrations/submissions, milestones, and personal events.
- **FR-CAL-02**: Timezone normalization: Preserves original organizer timezone metadata while displaying accurate local offsets.
- **FR-CAL-03**: Scheduling Intelligence: Detects overlapping hackathons, conflicting milestone deadlines, workload spikes, and incomplete dependency chains.

### 1.12 Background Reminders & Notifications
- **FR-REM-01**: Server-side job scheduler executing independently of client sessions.
- **FR-REM-02**: Multi-channel delivery: In-app real-time notifications, Web Push (VAPID), and transactional Email.
- **FR-REM-03**: Idempotency and retry guarantees: Scheduled reminders guarantee at-least-once delivery with deduplication keys.

### 1.13 Global Search & Linear-Style Command Palette
- **FR-SEARCH-01**: Fast, permission-filtered search across projects, hackathons, tasks, docs, and custom fields.
- **FR-SEARCH-02**: Global command palette accessible via `Cmd+K` / `Ctrl+K` for rapid navigation, action execution, and search.

---

## 2. Non-Functional Requirements

### 2.1 Security & Data Integrity
- **NFR-SEC-01**: Zero-Trust Tenant Isolation: Every query and transaction must enforce `workspace_id` and capability checks.
- **NFR-SEC-02**: SSRF Hardening: The AI ingestion engine must validate all target URLs against DNS rebinding, block private CIDR blocks (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16, 127.0.0.0/8, 169.254.0.0/16), and enforce redirect limits (max 3) and payload caps (15MB).
- **NFR-SEC-03**: Cryptographic Hygiene: Passwords hashed with Argon2id; session secrets generated using cryptographically secure random bytes (256-bit entropy).

### 2.2 Performance & Responsiveness
- **NFR-PERF-01**: Core API P95 latency < 100ms for read operations; < 200ms for mutations.
- **NFR-PERF-02**: Initial dashboard load Time-to-Interactive (TTI) < 1.2s on standard broadband.
- **NFR-PERF-03**: Cursor-based pagination on all infinite-scroll lists and large tabular datasets. Virtualized DOM rendering for tables over 100 rows.

### 2.3 Reliability & Recoverability
- **NFR-REL-01**: Transactional Merge Operations: Branch merges must execute inside atomic PostgreSQL transactions with serializable or optimistic locking to eliminate race conditions.
- **NFR-REL-02**: Soft-delete pattern for all core entities with a 30-day recovery retention window.

### 2.4 Maintainability & Extensibility
- **NFR-MAINT-01**: Strict typing across the stack: TypeScript strict mode on frontend; Python type annotations with Pydantic v2 validation on backend.
- **NFR-MAINT-02**: Full OpenAPI 3.1 specification auto-generated from backend routes to drive type-safe client SDK generation.
