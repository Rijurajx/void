# Workspace Rule: Design Constraints (Strict Anti-AI-Slop)

## Mandatory Monochromatic Visual System

The design system is modeled on the discipline and craftsmanship of **Linear** (`https://linear.app`).

### 1. Color Palette Tokens
- **Canvas (Background)**: `#080809` (Dark), `#FFFFFF` (Light)
- **Primary Surface**: `#101011` (Dark), `#FAFAFA` (Light)
- **Secondary Surface**: `#171718` (Dark), `#F4F4F5` (Light)
- **Elevated Surface**: `#1C1C1E` (Dark), `#FFFFFF` (Light)
- **Hover Surface**: `#222224` (Dark), `#EFEFF0` (Light)
- **Primary Border**: `#272729` (Dark), `#E4E4E7` (Light)
- **Subtle Border**: `#1D1D1F` (Dark), `#EEEEF0` (Light)
- **Strong Border**: `#38383B` (Dark), `#D4D4D8` (Light)
- **Text Primary**: `#F4F4F5` (Dark), `#09090B` (Light)
- **Text Secondary**: `#A1A1A5` (Dark), `#52525B` (Light)
- **Text Muted**: `#71717A` (Dark), `#71717A` (Light)

### 2. Prohibited Design Patterns (Strict Anti-AI-Slop)
- **NO Rainbow / Colored Cards**: Do not place cards in colored boxes (blue, purple, orange, green, pink).
- **NO Purple-to-Blue Gradients**: Do not use neon or colorful gradient backgrounds.
- **NO Colored Icon Backgrounds**: Icons must not be enclosed in bright colored rounded squares.
- **NO Pill Containers for Every Property**: Avoid wrapping every metadata field in a rounded pill.
- **NO Excessive Card Nesting**: Avoid card inside card inside card without functional necessity.
- **NO Floating Gradient Blobs or Sparkle Emojis**: Do not add decorative floating spheres, glassmorphism blur blobs, or AI sparkle badges.
- **NO Bouncing or Excessive Animations**: Avoid bouncy buttons, slow entrance fades, and scroll hijacking.

### 3. Allowed Semantic Accents (Controlled & Functional Only)
- Semantic colors are permitted strictly for functional state:
  - `emerald-500` (`#10b981`): Completed task, merged branch.
  - `amber-500` (`#f59e0b`): Imminent deadline warning, merge conflict.
  - `rose-500` (`#f43f5e`): Blocked task, overdue deadline, destructive deletion.
  - `indigo-500` (`#6366f1`): Active selection indicator, primary action highlight.
- Never rely on color alone to communicate state. Always pair with text labels and iconography.
