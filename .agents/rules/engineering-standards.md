# Workspace Rule: Engineering Standards

## Mandatory Code Quality & Architectural Discipline

1. **Strict Type Safety**:
   - **Frontend**: TypeScript strict mode enabled (`noImplicitAny`, `strictNullChecks`). No `any` types allowed without documented justification.
   - **Backend**: Python 3.12+ with full type annotations. Pydantic v2 schemas for all API payloads and responses.
2. **Database Integrity & Concurrency**:
   - UUIDv7 primary keys for time-ordered index locality.
   - Strict foreign keys and cascade constraints on all relational tables.
   - Atomic 3-way branch merges must use PostgreSQL transaction-level advisory locks (`pg_advisory_xact_lock`).
   - Custom property formulas must use a sandboxed AST parser (`simpleeval`); never execute raw Python `eval()`.
3. **Component Architecture**:
   - Atomic, headless primitives using Radix UI and Tailwind CSS v4.
   - Clean separation of Server Components (data fetching/shell) and Client Components (interactive boards, Tiptap editor, command palette).
   - High-performance data tables must use TanStack Table v8 with TanStack Virtual for datasets exceeding 100 rows.
4. **Job Scheduling Discipline**:
   - Background jobs and reminders must commit to `scheduled_jobs` in the exact same database transaction as the entity mutation.
   - All scheduled tasks must be idempotent with deterministic deduplication keys.
5. **Testing Expectations**:
   - Backend routes must have corresponding Pytest integration tests with transactional rollback.
   - Critical merge algorithms, task DAG dependency checks, and SSRF guards must have 100% unit test coverage.
