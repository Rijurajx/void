# ACCESSIBILITY SPECIFICATION (WCAG 2.2 AA) — VOID

## 1. Accessibility Standards & Targets

VOID targets full compliance with **WCAG 2.2 Level AA**:
- **Contrast Ratios**:
  - Normal text (under 18px): Minimum contrast ratio of **4.5:1** against underlying surface.
  - Large text (>= 18px bold or >= 24px regular): Minimum contrast ratio of **3.0:1**.
  - UI components and borders: Minimum contrast ratio of **3.0:1**.
- **Keyboard Navigation**:
  - 100% of interactive controls (buttons, inputs, tabs, table rows, command palette) are operable via standard keyboard (`Tab`, `Shift+Tab`, `Enter`, `Space`, `Esc`, Arrow keys).
- **Focus Rings**:
  - Focus indicators must never be removed (`outline: none` without replacement is strictly prohibited).
  - Standard focus ring: `outline: 2px solid #38383B; outline-offset: 2px;`.

---

## 2. Non-Color State Indicators

In accordance with our strict monochromatic visual system:
- **Never rely on color alone to communicate state**.
- Every status pill or indicator pairs with:
  - An explicit text label (`Completed`, `In Progress`, `Blocked`).
  - A distinctive geometric icon or line pattern (hollow circle for Todo, half-filled for In Progress, solid checkmark for Done, diagonal hash for Blocked).
