# APPLICATION LAYOUT & WORKSPACE INTERFACE — VOID

## 1. Tri-Pane Desktop Workspace Layout

The authenticated application is structured around a **Tri-Pane Desktop Workspace**:

```
┌────────────────────────────────────────────────────────────────────────┐
│ Workspace Switcher │ Global Search (Cmd+K) │ Quick Action │ Notifications│
├──────────────┬───────────────────────────────────────────┬─────────────┤
│              │                                           │             │
│  Navigation  │         Main Application Canvas           │ Contextual  │
│  Sidebar     │                                           │ Inspector / │
│              │  • Project Overview / Kanban / Table      │ AI Panel    │
│  • Personal  │  • Document Editor (Tiptap Canvas)        │             │
│  • Workspace │  • Competition Dashboard                  │ • Properties│
│  • Config    │  • Three-Way Merge Diff Visualizer        │ • Comments  │
│              │  • Projected Calendar                     │ • AI Chat   │
│  (Collapsible│                                           │ (Collapsible│
│   & Resizable│                                           │  & Resizable│
│   220-280px) │                                           │   280-380px)│
└──────────────┴───────────────────────────────────────────┴─────────────┘
```

---

## 2. Navigation Sidebar Architecture (Left)

### Personal Scope
- **Home**: Personal command center (Today, Overdue, Upcoming Deadlines).
- **Inbox**: Notifications, mentions, review requests.
- **My Work**: Assigned tasks, personal drafts, active branches.
- **Calendar**: Unified scheduler.
- **Reviews**: Pending merge request approvals.

### Workspace Scope
- **Projects**: List, grid, and timeline of active projects.
- **Hackathons**: Competition lifecycle dashboard.
- **Tasks**: Workspace-wide task board.
- **Knowledge**: Native document wiki and backlinks.
- **Analytics**: Workload distribution, velocity, hackathon outcomes.

### Configuration Scope
- **Templates**: Reusable project and competition setups.
- **Automations**: Trigger -> Condition -> Action rules.
- **Members**: Team roster, permissions, private member provisioning.
- **Settings**: Workspace policies, custom fields, timezones.

---

## 3. Contextual Inspector / AI Panel (Right)

- **Default State**: Collapsed to maximize canvas width; opens automatically when an item is selected or `Cmd+I` is pressed.
- **Tabs**:
  - **Properties**: Inline custom field editor with instant auto-save.
  - **Activity & Comments**: Chronological audit feed and discussion.
  - **AI Assistant**: Scoped context assistant with typed proposal tools.
  - **Branch Diff**: Visual before/after diff for branchable items.

---

## 4. Responsive Viewport Adaptations

| Breakpoint | Layout Transformation |
| :--- | :--- |
| **Mobile (< 768px)** | Sidebar collapses into a slide-over navigation drawer. Right inspector opens as a full-screen sheet. Tables collapse into card views. |
| **Tablet (768px–1024px)** | Sidebar icon-only mode (64px). Inspector opens as an overlay drawer. |
| **Desktop (1024px–1440px)**| Full tri-pane layout with resizable splitters. |
| **Ultra-Wide (> 1440px)** | Content canvas is constrained to max `1320px` to maintain optimal line-lengths. |
