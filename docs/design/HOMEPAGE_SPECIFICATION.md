# MARKETING HOMEPAGE SPECIFICATION — VOID

## 1. Homepage Design Objective

The public homepage communicates the technical maturity, precision, and elegance of VOID. Inspired by **Linear's marketing composition**, it acts as an authentic product showcase rather than a generic promotional landing page.

---

## 2. Global Navigation Bar (Sticky Glassmorphism)
- **Position**: `sticky top-0 z-50`
- **Height**: `56px`
- **Background**: `rgba(8, 8, 9, 0.8)` with `backdrop-filter: blur(12px)`
- **Border**: `border-b border-[#1D1D1F]`
- **Structure**:
  - Left: Minimal VOID logomark + wordmark.
  - Center: Nav links (`Features`, `Method`, `Workflow`, `Changelog`).
  - Right: `Sign in` (ghost button) + `Get Started` (high-contrast primary action `#F4F4F5` on `#080809`).

---

## 3. Ten-Section Narrative Structure

### Section 1: Hero Section
- **Announcement Capsule**: Subtle pill tag: `VOID 1.0 · The Operating System for Builders →`.
- **Headline**: "Everything you build. In one place." (`64px`, tight tracking `-0.035em`, weight 500).
- **Sub-headline**: "A unified workspace for projects, competitions, knowledge, schedules, and the people you build with."
- **CTAs**: Primary `Get Started` with keyboard hint `↵`, secondary `Explore Features`.
- **Interactive Product Demo Widget**: An authentic interactive representation of the application shell (see Section 4).

### Section 2: A Single Source of Truth
- Demonstrates how professional engineering, startup research, hackathons, and personal tasks coexist with zero cross-tenant contamination.

### Section 3: Manage Everything You Build
- Showcases the Project Engine: typed task dependencies, milestones, multi-view boards, and dynamic custom properties.

### Section 4: Never Miss a Deadline
- Visualizes the Scheduling Intelligence: calendar projections, timezones, and automatic conflict detection between hackathon submissions and work sprints.

### Section 5: Research Becomes Structure (AI Ingestion)
- Step-by-step visual sequence:
  `URL -> SSRF Guard -> Extraction -> Normalized Fields -> Staged Diff Proposal -> Approved Entity`.
- Displays real evidence snippets and source provenance records.

### Section 6: Collaboration Without Compromise
- Demonstrates Workspace-Scoped Private Identities and CapBAC: inviting collaborators to an isolated project with zero visibility into unrelated workspaces.

### Section 7: Work Independently. Merge Confidently.
- Demonstrates Git-inspired branching: side-by-side three-way diff (Base vs. Main vs. Branch), reviewer approvals, and atomic merge execution.

### Section 8: Make It Your Own
- Flexible schemas, custom formulas, and reusable hackathon/project templates.

### Section 9: Final Call to Action
- Large, restrained typography: "Built for engineers. Designed for focus." Monochromatic CTA button directing users to create their personal workspace.

### Section 10: Footer
- Monochromatic site links, documentation, privacy policy, and system status indicator.

---

## 4. Interactive Hero Product Demo Widget Specification

The hero demo is a live, interactive CSS/React component (not a static image):
- **Window Frame**: `rounded-[16px]`, `border border-[#272729]`, top specular highlight.
- **Left Sidebar**: Workspace list, active projects (`AntarikXplorer`, `Void OS`), active hackathons (`NASA Space Apps`).
- **Main Canvas**: Table/Kanban toggle with realistic tasks (`Implement CapBAC DAG inheritance`, `SSRF DNS pre-flight verification`).
- **Interactive Toggles**: Clicking tasks opens the contextual inspector drawer on the right.
