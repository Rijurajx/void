---
name: project-context-management
description: >-
  Maintains persistent repository intelligence, documentation updates, ADRs, and session handoffs.
  Activate at the start and conclusion of every development session or when an architectural decision changes.
---

# Project Context Management Skill

This skill guarantees that project context is never lost across AI sessions.

## Session Startup Routine
1. Read `AGENTS.md`.
2. Read `docs/CONTEXT_INDEX.md` to identify target domain documentation.
3. Read `docs/state/PROJECT_STATE.md` and `docs/state/SESSION_HANDOFF.md`.
4. Inspect existing code to verify current implementation reality.

## Session Completion Routine
1. Verify all modified features against their requirement codes in `docs/state/FEATURE_MATRIX.md`.
2. Update `docs/state/PROJECT_STATE.md` with completed milestones.
3. Update `docs/state/SESSION_HANDOFF.md` with concise, actionable notes for the next session.
4. If an architectural decision was introduced or altered, write an ADR in `docs/decisions/`.
