# DESIGN SYSTEM & UI ARCHITECTURE — VOID

> **Agent Quick-Start**: Read this file alongside [`DESIGN_TOKENS.md`](file:///Users/rijuraj/Abyss/personal%20codes/void/docs/design/DESIGN_TOKENS.md) and [`ANTI_SLOP_CHECKLIST.md`](file:///Users/rijuraj/Abyss/personal%20codes/void/docs/design/ANTI_SLOP_CHECKLIST.md) before modifying any UI, CSS, or component. Never invent ad-hoc colors or gradients.

## 1. Design Philosophy & Aesthetic Foundation

VOID is built for high-output software engineers, technical founders, and competitive hackers. Its interface embodies **operational elegance** inspired by Linear:
- **Information-Dense, Zero Clutter**: Maximizes visible data density without sacrificing readability or typographical hierarchy.
- **Strictly Monochromatic**: Uses `#080809` canvas, neutral dark surfaces (`#101011`–`#222224`), and hairline `1px` borders (`#272729`). Avoids rainbow gradients, purple/blue marketing cards, neon glows, decorative blobs, and gratuitous bounce animations.
- **Semantic State Exception**: Emerald (`#10B981`), Amber (`#F59E0B`), Rose (`#F43F5E`), and Indigo (`#6366F1`) are reserved strictly for functional states (completed, warning, blocked/destructive, active focus) — never decorative branding.
- **Keyboard-First & Predictable**: Global command palette (`Cmd+K`), optimistic mutations, waveform/skeleton loaders, and graceful mobile responsiveness (`320px` to `1920px`).

---

## 2. Core Tri-Pane Application Layout

```
┌────────────────────────────────────────────────────────────────────────┐
│  Workspace Switcher  │  Global Search (Cmd+K)  │ Quick Actions │ Profile │
├──────────────┬───────────────────────────────────────────┬─────────────┤
│              │                                           │             │
│  Navigation  │         Main Application Canvas           │ Contextual  │
│  Sidebar     │                                           │ Inspector / │
│              │  • Command Center / Projects / Tasks      │ AI / Chat   │
│  • Home      │  • Research Canvas (Tiptap Doc Editor)    │             │
│  • Projects  │  • Hackathon Rounds & Submissions         │ • Properties│
│  • Hackathons│  • Discover Feed & Calendar               │ • Members   │
│  • Researches│  • AI Assistant & Usage/Quota Ledger      │ • Share     │
│  • Chat      │                                           │             │
│  (Collapsible│                                           │ (Collapsible│
│   & Mobile)  │                                           │  Drawer)    │
└──────────────┴───────────────────────────────────────────┴─────────────┘
```

---

## 3. Exact Tailwind Design Tokens (`apps/web/tailwind.config.ts`)

Always use these semantic Tailwind classes rather than raw `zinc-*` or arbitrary hex values:

### 3.1 Surfaces & Canvas
- `bg-canvas` (`#080809`) — Root page background
- `bg-surface-primary` (`#101011`) — Sidebars, primary cards, modals
- `bg-surface-secondary` (`#171718`) — Secondary panels, inputs, table headers
- `bg-surface-elevated` (`#1C1C1E`) — Popovers, dropdowns, floating toolbars
- `bg-surface-hover` (`#222224`) — Row hover, button hover, active selection

### 3.2 Borders & Shadows
- `border-border-subtle` (`#1D1D1F`) — Hairline internal dividers, table row separators
- `border-border-primary` (`#272729`) — Default `1px` card, modal, input, and table borders
- `border-border-strong` (`#38383B`) — Focus rings and active element borders
- `shadow-specular-top` — `inset 0 1px 0 0 rgba(255, 255, 255, 0.08)` top edge highlight on cards
- `shadow-elevation-modal` — `inset 0 1px 0 0 rgba(255, 255, 255, 0.1), 0 24px 64px -12px rgba(0, 0, 0, 0.8)`

### 3.3 Typography & Text Hierarchy
- `text-text-primary` (`#F4F4F5`) — Headings, primary labels, active items
- `text-text-secondary` (`#A1A1A5`) — Body copy, descriptions
- `text-text-muted` (`#71717A`) — Metadata, timestamps, keyboard hints
- `font-sans` — Inter / system sans (`letter-spacing: -0.011em`)
- `font-mono` — JetBrains Mono / system monospace (`tabular-nums` for metrics/counts/dates)

### 3.4 Semantic Accents (`text-semantic-*` / `bg-semantic-*`)
- `semantic-success` (`#10B981`) — Completed, saved, healthy
- `semantic-warning` (`#F59E0B`) — Deadlines, quota warnings
- `semantic-danger` (`#F43F5E`) — Blocked, destructive actions, errors
- `semantic-accent` (`#6366F1`) — Active selection indicator

---

## 4. UI Component & Rich-Document Stack

- **Headless Primitives**: Radix UI (`@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu`, `@radix-ui/react-slot`).
- **Icons**: `lucide-react` (crisp 14px–18px stroke icons).
- **Command Palette**: `cmdk` (`Cmd+K`).
- **Research Document Editor (`apps/web/src/components/research/google-docs-editor.tsx`)**:
  - Powered by **Tiptap** (`@tiptap/react`, `StarterKit`, `Table`, `TaskList`, `TaskItem`, `Underline`, `TextAlign`, `Link`, `Image`, `Placeholder`).
  - Sheet background `#0d0d0f`, `1px` `#272729` borders, monochromatic table headers (`#18181b`), code blocks (`#141416`), and `.hljs-*` grayscale syntax tokens.
- **Markdown Viewer (`apps/web/src/components/ui/markdown-editor.tsx`)**:
  - Uses `unified` / `remark-gfm` / `remark-math` / `rehype-highlight` / `rehype-sanitize` / `DOMPurify` + `katex` + `mermaid` (dark monochromatic theme).
