# Workspace Rule: Context Maintenance Protocol

## Persistent Project Context Discipline

1. **Durable Repository Memory**:
   - The primary source of truth is the repository files (`docs/`, `AGENTS.md`, `.agents/`), NOT the transient AI context window.
   - Any agent modifying architecture, schemas, or requirements must update the corresponding canonical document in `docs/`.
2. **Traceability in `FEATURE_MATRIX.md`**:
   - Every requirement has a stable identifier (e.g., `AUTH-001`, `PERM-001`, `PROJ-001`, `DESIGN-001`).
   - Implementation progress must update the status column (`Proposed`, `Approved`, `Planned`, `In Progress`, `Implemented`, `Verified`).
   - Never mark a feature as `Verified` without real test execution or rendered browser inspection.
3. **Architecture Decision Records (ADRs)**:
   - When introducing or altering a foundational technical choice (database, auth, merge strategy, queue), create an ADR in `docs/decisions/`.
   - Never overwrite an accepted ADR without creating a superseding record.
4. **Session Handoff Discipline**:
   - At the conclusion of any major turn or session, update `docs/state/SESSION_HANDOFF.md` with:
     - Completed deliverables.
     - Files modified or created.
     - Current blockers or open questions.
     - Exact recommended next steps.
