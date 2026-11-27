# DESIGN SYSTEM & UI ARCHITECTURE — VOID

## 1. Design Philosophy & Aesthetic Foundation

VOID is built for high-output software engineers, technical founders, and competitive hackers. Its interface embodies **operational elegance**:
- **Information-Dense, Zero Clutter**: Maximizes visible data density without sacrificing readability or typographical hierarchy.
- **Subtle & Disciplined**: Uses monochromatic palettes (Zinc/Slate) with 1px border definitions (`border-zinc-800`). Avoids oversized marketing cards, decorative gradients, and gratuitous bounce animations.
- **Keyboard-First**: Every common operation has a global or contextual keyboard shortcut, orchestrated through a Linear/Raycast-grade command palette (`Cmd+K`).
- **Predictable & Responsive**: Instant optimistic mutations for tasks and fields; skeleton loading states; graceful degradation on mobile.

---

## 2. Core Tri-Pane Application Layout

```
┌────────────────────────────────────────────────────────────────────────┐
│  Workspace Switcher  │  Global Search (Cmd+K)  │ Quick Actions │ Profile │
├──────────────┬───────────────────────────────────────────┬─────────────┤
│              │                                           │             │
│  Navigation  │         Main Application Canvas           │ Contextual  │
│  Sidebar     │                                           │ Inspector / │
│              │  • Project Overview / Kanban / Table      │ AI Panel    │
│  • Home      │  • Document Editor (Tiptap Block Canvas)  │             │
│  • My Work   │  • Competition Dashboard                  │ • Properties│
│  • Projects  │  • Unified Calendar (Day/Week/Month)      │ • Diffs     │
│  • Hackathons│  • Three-Way Merge Diff Visualizer        │ • Chat / AI │
│  • Calendar  │                                           │ • Activity  │
│  • Settings  │                                           │             │
│  (Collapsible│                                           │ (Collapsible│
│   & Resizable│                                           │  & Resizable│
└──────────────┴───────────────────────────────────────────┴─────────────┘
```

---

## 3. Design Tokens & Component Hierarchy

### 3.1 Color Palette
- **Backgrounds**: `bg-zinc-950` (Primary canvas), `bg-zinc-900` (Cards & panels), `bg-zinc-900/50` (Elevated modals).
- **Borders**: `border-zinc-800` (Structural dividers), `border-zinc-700` (Hover state).
- **Typography**:
  - `font-sans`: Geist Sans / Inter for clear interface labels.
  - `font-mono`: Geist Mono / JetBrains Mono for commit hashes, code blocks, and dates.
- **Semantic Accents**:
  - Indigo (`#6366f1`): Active selection, primary buttons.
  - Emerald (`#10b981`): Completed tasks, merged branches, winning hackathons.
  - Amber (`#f59e0b`): Imminent deadlines, warning risks, merge conflicts.
  - Rose (`#f43f5e`): Blocked tasks, overdue items, destructive actions.

### 3.2 UI Component Stack
- **Headless Primitives**: Radix UI (Dialog, DropdownMenu, Popover, Tooltip, Select, Tabs, ScrollArea).
- **Icons**: Lucide React (crisp 16px/18px stroke icons).
- **Data Tables**: TanStack Table v8 with TanStack Virtual for virtualized row scrolling.
- **Block Editor**: Tiptap v2 with custom NodeViews for code, LaTeX math, and Mermaid diagrams.
