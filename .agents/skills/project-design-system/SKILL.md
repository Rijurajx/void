---
name: project-design-system
description: >-
  Enforces VOID's monochromatic visual identity, design tokens, typography, and anti-AI-slop constraints.
  Activate whenever creating or modifying UI components, page layouts, marketing pages, or CSS styles.
---

# Project Design System Skill

This skill governs all frontend visual implementation in VOID.

## Mandatory Workflow

1. **Check Design Tokens Before Writing CSS**:
   - Canvas: `#080809` (Dark), `#FFFFFF` (Light)
   - Primary Surface: `#101011` (Dark), `#FAFAFA` (Light)
   - Secondary Surface: `#171718` (Dark), `#F4F4F5` (Light)
   - Elevated Surface: `#1C1C1E` (Dark), `#FFFFFF` (Light)
   - Primary Hairline Border: `#272729` (Dark), `#E4E4E7` (Light)
   - Primary Text: `#F4F4F5` (Dark), `#09090B` (Light)
   - Muted Text: `#71717A`
2. **Enforce the Anti-AI-Slop Checklist**:
   - Zero rainbow gradients or purple-blue cards.
   - Zero colored circular/square icon backgrounds.
   - Zero pill containers wrapping ordinary metadata.
   - Zero floating blur blobs or sparkle emojis.
3. **Typography**:
   - Display/Body: `Inter` or `Geist Sans` with tight tracking (`-0.035em` on headlines, `-0.011em` on body).
   - Monospace: `JetBrains Mono` or `Geist Mono` with `tabular-nums` for dates, counters, IDs.
4. **Micro-Interactions**:
   - Duration: 100ms–200ms. Easing: `cubic-bezier(0.16, 1, 0.3, 1)`.
   - Never cause layout thrashing. Animate `transform` and `opacity` only.
