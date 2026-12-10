# CLAUDE.md / Agent Entrypoint — VOID

This repository uses [`AGENTS.md`](file:///Users/rijuraj/Abyss/personal%20codes/void/AGENTS.md) as the canonical root context and instruction router for all AI coding agents (Claude Code, Codex, Antigravity, Cursor).

## Mandatory Reading Order
1. [`AGENTS.md`](file:///Users/rijuraj/Abyss/personal%20codes/void/AGENTS.md) — Product foundations, non-negotiable monochromatic design constraints, session protocols.
2. [`docs/CONTEXT_INDEX.md`](file:///Users/rijuraj/Abyss/personal%20codes/void/docs/CONTEXT_INDEX.md) — Task-to-context mapping matrix.
3. [`docs/state/PROJECT_STATE.md`](file:///Users/rijuraj/Abyss/personal%20codes/void/docs/state/PROJECT_STATE.md) & [`docs/state/SESSION_HANDOFF.md`](file:///Users/rijuraj/Abyss/personal%20codes/void/docs/state/SESSION_HANDOFF.md) — Current implementation status and active architecture.
4. Domain-specific specs:
   - Design & Theme: [`docs/design/DESIGN_SYSTEM.md`](file:///Users/rijuraj/Abyss/personal%20codes/void/docs/design/DESIGN_SYSTEM.md), [`docs/design/DESIGN_TOKENS.md`](file:///Users/rijuraj/Abyss/personal%20codes/void/docs/design/DESIGN_TOKENS.md), [`docs/design/ANTI_SLOP_CHECKLIST.md`](file:///Users/rijuraj/Abyss/personal%20codes/void/docs/design/ANTI_SLOP_CHECKLIST.md)
   - Markdown & Researches: [`docs/features/MARKDOWN_AND_RESEARCH.md`](file:///Users/rijuraj/Abyss/personal%20codes/void/docs/features/MARKDOWN_AND_RESEARCH.md)

## Quick Commands
- **Backend Tests**: `apps/api/.venv/bin/pytest apps/api/tests -q`
- **Frontend Build**: `pnpm --filter @void/web build`
- **Frontend Markdown Pipeline Check**: `node apps/web/scripts/test-markdown-pipeline.mjs`
- **Repair Legacy Research Tables (dry-run)**: `apps/api/.venv/bin/python apps/api/scripts/repair_research_markdown.py --dry-run`
