# SESSION HANDOFF PROTOCOL — VOID

## Current Handoff State
- **Session Timestamp**: 2026-12-10
- **Active Phase**: Active Production Workspace OS + MCP + Chat/Push + Centralized Markdown/Tiptap Pipeline
- **Target Database**: Supabase PostgreSQL 16 (Configured via `DATABASE_URL` in `apps/api/.env`).

---

## 1. Completed in Recent Sessions
1. **Centralized Markdown, Sanitization & Rich Editor Infrastructure**:
   - **Backend (`apps/api/src/services/markdown_service.py`)**: Replaced legacy regex parser with `markdown-it-py` (`gfm-like`, `tasklists`, `footnote`, `dollarmath`) + `nh3` sanitization (`sanitize_html()`), plus `repair_broken_markdown_html()`.
   - **API & MCP (`apps/api/src/api/v1/researches.py`, `mcp.py`, `schemas/research.py`)**: Added `markdown` source preservation in `researches.pages` JSONB, REST `markdown`/`markdown_pages` support, and HTML sanitization on all REST/MCP writes.
   - **Frontend (`apps/web/src/lib/markdown-to-html.ts`, `render-rich-markdown.ts`)**: Centralized `unified` (`remark-parse`, `remark-gfm`, `remark-math`, `rehype-highlight`, `rehype-sanitize`), `DOMPurify`, `turndown` + `turndown-plugin-gfm` (`htmlToMarkdown`), KaTeX math, and monochromatic Mermaid rendering.
   - **Editors (`apps/web/src/components/research/google-docs-editor.tsx`, `apps/web/src/components/ui/markdown-editor.tsx`)**: Upgraded `GoogleDocsEditor` to Tiptap (tables with alignment, task lists, paste auto-parse, table row/col controls, `.md` export) and upgraded `MarkdownViewer` to the centralized pipeline.
   - **Legacy Data Repair (`apps/api/scripts/repair_research_markdown.py`)**: Executed `--dry-run` and `--apply` against Supabase PostgreSQL, repairing 9 pages across `AEGIS` (4 pages) and `FORMULA` (5 pages) into semantic `<table>` HTML.
2. **Documentation & Agent Onboarding**:
   - Added [`CLAUDE.md`](file:///Users/rijuraj/Abyss/personal%20codes/void/CLAUDE.md) and [`docs/features/MARKDOWN_AND_RESEARCH.md`](file:///Users/rijuraj/Abyss/personal%20codes/void/docs/features/MARKDOWN_AND_RESEARCH.md).
   - Updated [`docs/design/DESIGN_SYSTEM.md`](file:///Users/rijuraj/Abyss/personal%20codes/void/docs/design/DESIGN_SYSTEM.md) to match exact `tailwind.config.ts` tokens (`bg-canvas`, `bg-surface-*`, `border-border-*`, `text-text-*`, `semantic-*`).
3. **Verification**:
   - `apps/api/.venv/bin/pytest apps/api/tests -q`: **30 passed**.
   - `node apps/web/scripts/test-markdown-pipeline.mjs`: **Passed**.
   - `pnpm --filter @void/web build`: **28 routes compiled cleanly**.

---

## 2. Notes for Next Agent (Codex / Claude Code / Antigravity)
- Always check `AGENTS.md` (or `CLAUDE.md`) and `docs/design/DESIGN_SYSTEM.md` + `docs/design/DESIGN_TOKENS.md` before modifying UI.
- Never use raw `zinc-*` colors or arbitrary gradients; use `bg-canvas`, `bg-surface-primary`, `border-border-primary`, `text-text-primary`, etc.
- Both backend (`markdown_service.py`) and frontend (`markdown-to-html.ts`) sanitize HTML before storage and rendering — keep `nh3` and `DOMPurify`/`rehype-sanitize` allowlists in sync if adding new editor extensions.
