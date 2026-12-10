# MARKDOWN & RESEARCH DOCUMENT PIPELINE — VOID

This document specifies VOID's centralized Markdown ingestion, parsing, sanitization, persistence, Tiptap rich-text editing, KaTeX/Mermaid rendering, export, and data-repair architecture.

---

## 1. End-to-End Pipeline

```
  [MCP create/update_research | REST API | Paste | MarkdownViewer]
                                │
          ┌─────────────────────┴─────────────────────┐
          ▼                                           ▼
   Backend (Python)                           Frontend (TypeScript)
   markdown_service.py                        markdown-to-html.ts
   • markdown-it-py (gfm-like)                • unified + remark-parse
   • tasklists, footnote, dollarmath          • remark-gfm + remark-math
   • \(...\) / \[...\] normalization          • rehype-highlight + rehype-sanitize
   • nh3 HTML sanitization                    • DOMPurify (sanitizeHtml)
          │                                   • turndown + gfm (htmlToMarkdown)
          ▼                                           │
   PostgreSQL researches.pages (JSONB)                ▼
   { id, title, html, markdown? }             GoogleDocsEditor (Tiptap) / MarkdownViewer
                                              • render-rich-markdown.ts (KaTeX, Mermaid, hljs)
```

---

## 2. Supported Markdown Syntax

Both backend (`apps/api/src/services/markdown_service.py`) and frontend (`apps/web/src/lib/markdown-to-html.ts`) support:
- **CommonMark**: Headings (`#`–`######`), paragraphs, soft/hard line breaks, bold, italic, bold+italic, inline code, links, images (`![alt](url)`), blockquotes (including nested), ordered/unordered lists, horizontal rules (`---`, `***`, `___`), escaped characters (`\*`, `\|`, `\\`), and Unicode (`—`, `–`, `’`, `→`, emoji).
- **GFM Tables**: Pipe tables with column alignment (`:---`, `:---:`, `---:`), preserved as `style="text-align:left|center|right"` on `<th>` and `<td>`.
- **Task Lists & Nested Lists**: `- [ ]` / `- [x]` / `- [X]` and arbitrarily nested lists.
- **Strikethrough**: `~~text~~`.
- **Fenced Code Blocks & Syntax Highlighting**: ` ```lang ` and `~~~lang ` blocks emit `<pre><code class="language-lang">...</code></pre>` and are highlighted via `highlight.js` with monochromatic `.hljs-*` tokens.
- **LaTeX Mathematics**: Inline `$...$` / `\(...\)` and block `$$...$$` / `\[...\]` rendered via KaTeX (`katex/dist/katex.min.css`).
- **Footnotes**: `[^1]` references and `[^1]: definition` sections.
- **Mermaid Diagrams**: ` ```mermaid ` blocks are stored as `<pre><code class="language-mermaid">...</code></pre>` and rendered on view into monochromatic dark-theme SVGs via `mermaid` (`securityLevel: "strict"`).

---

## 3. Security & HTML Sanitization

- **Backend (`nh3`)**: `sanitize_html()` allows only semantic document tags (`p`, `br`, `h1`–`h6`, `strong`, `em`, `u`, `s`, `del`, `code`, `pre`, `blockquote`, `ul`, `ol`, `li`, `input[type=checkbox]`, `label`, `table`, `thead`, `tbody`, `tfoot`, `tr`, `th`, `td`, `hr`, `a`, `img`, `div`, `span`, `sup`, `sub`, `section`). `style` is restricted via `_attribute_filter` strictly to `text-align:(left|center|right|justify)`. `javascript:` URLs, `<script>`, and `on*` handlers are stripped.
- **Frontend (`rehype-sanitize` + `DOMPurify`)**: `markdownToHtml()` uses `rehype-sanitize` with `VOID_SANITIZE_SCHEMA`, and `sanitizeHtml()` runs `DOMPurify.sanitize()` before passing HTML to Tiptap or `dangerouslySetInnerHTML`.
- **API Enforcement**: `POST /api/v1/researches`, `PATCH /api/v1/researches/{id}`, and MCP `create_research` / `update_research` all sanitize HTML and preserve `markdown` source in `pages` JSONB when Markdown is supplied.

---

## 4. Rich-Text Editor & Export

- **Tiptap Schema (`apps/web/src/components/research/google-docs-editor.tsx`)**:
  - Uses `StarterKit` (H1–H6), `Underline`, `TextAlign`, `Table`, `TableRow`, `VoidTableHeader` (`textAlign`), `VoidTableCell` (`textAlign`), `VoidTaskList` (`ul[data-type="taskList"]` & `ul.contains-task-list`), `VoidTaskItem` (`nested: true`), `Link`, `Image`, and `Placeholder`.
  - Pasting plain text matching `looksLikeMarkdown()` converts Markdown into structured Tiptap nodes automatically.
  - Toolbar includes table insertion and row/column/table deletion controls plus `.md` copy and download export via `htmlToMarkdown()`.
- **Unified Viewer (`apps/web/src/components/ui/markdown-editor.tsx`)**:
  - `MarkdownViewer` (used in Projects, Hackathons, AI Assistant, Sticky Notes, and Shared Briefs) uses `markdownToHtml()` + `enhanceMarkdownContainer()`.

---

## 5. Legacy Data Repair Utility

For research papers created before the parser upgrade containing `<p>| ... |<br />...</p>` blocks:
```bash
# 1. Inspect affected records without writing
apps/api/.venv/bin/python apps/api/scripts/repair_research_markdown.py --dry-run

# 2. Apply repairs safely (preserves page IDs, titles, inline formatting, and metadata)
apps/api/.venv/bin/python apps/api/scripts/repair_research_markdown.py --apply
```
