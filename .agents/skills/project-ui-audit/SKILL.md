---
name: project-ui-audit
description: >-
  Executes visual, responsiveness, accessibility, and anti-AI-slop audits on completed frontend pages.
  Activate before considering any frontend view or component complete.
---

# Project UI Audit Skill

This skill performs a rigorous design and quality audit on implemented user interfaces.

## Mandatory Audit Questions

1. **Color & Surface Discipline**:
   - Is the palette strictly monochromatic (black, white, zinc/slate grays)?
   - Are borders 1px solid (`#272729` / `#1D1D1F`)?
   - Are there any unauthorized rainbow cards, purple gradients, or colored icon containers?
2. **Typography & Density**:
   - Does headline text use tight tracking (`-0.035em`)?
   - Do tables, dates, and numbers use `tabular-nums`?
   - Is information density high and purposeful (not inflated marketing padding inside application dashboards)?
3. **Responsiveness**:
   - Does the view render cleanly at 375px, 768px, and 1440px?
   - Are tables readable (compact rows or card layout on mobile)?
   - Is there zero accidental horizontal scrolling?
4. **Accessibility (WCAG 2.2 AA)**:
   - Does primary text have >= 4.5:1 contrast against surfaces?
   - Are interactive controls keyboard-navigable with visible focus outlines?
