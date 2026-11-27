# DESIGN REFERENCES & BENCHMARKS — VOID

## 1. Primary Reference: Linear (https://linear.app)

During our visual deconstruction of Linear's public website, product demonstrations, and interaction models, we identified the specific architectural and aesthetic patterns that define its quality.

### 1.1 Key Deconstructed Attributes
- **Surface Luminance Steps**:
  - Base canvas: `#080809` (never pitch `#000000`, preventing OLED smearing).
  - Cards & containers: `#0F1012` to `#16171A`.
  - Inset top specular highlight: `box-shadow: inset 0 1px 0 0 rgba(255, 255, 255, 0.08)`.
- **Typographic Precision**:
  - Inter with negative tracking (`-0.035em`) on headlines packed with authority.
  - Tabular numerals (`font-variant-numeric: tabular-nums`) across all tables and dates.
  - JetBrains Mono for task keys (`LIN-1024`), git branches, and keyboard glyphs (`⌘K`).
- **Interactive Product Demonstrations**:
  - Linear showcases actual live HTML/CSS interface components rather than canned promotional videos or static PNGs.
  - Authentic software density is maintained: tables have a 38px row height; lists are compact and scannable.
- **Motion & Mechanical Velocity**:
  - Custom deceleration curve: `cubic-bezier(0.16, 1, 0.3, 1)`.
  - Micro-interactions complete in 100ms–200ms. Hovering rows illuminates with zero layout shift.
  - Cursor-tracking radial border highlights illuminate the border segment nearest to the pointer.

---

## 2. What VOID Adopts & How VOID Differentiates

| Dimension | Linear (Inspiration) | VOID (Our Implementation) |
| :--- | :--- | :--- |
| **Domain Scope** | Issue tracking & software sprint planning | Unified OS for projects, hackathons, knowledge, Git branching & personal schedules |
| **Visual Discipline** | Monochromatic dark foundation with violet brand accent | Strictly monochromatic grayscale with semantic functional accents (emerald, amber, rose) |
| **Collaboration** | Workspace-wide team membership | Two-tier identity: Standard Users + Workspace-Scoped Private Identities with CapBAC |
| **Versioning** | Linear does not branch specifications | Git-inspired 3-way merging, diffs, and review gates for project specifications and documents |
| **AI Integration** | Linear Asks (triage & summaries) | Scoped autonomous ingestion with SSRF guards, provenance tracking, and staged proposal diffs |
