# COMPONENT STANDARDS SPECIFICATION — VOID

## 1. Component Architectural Philosophy

All components in VOID follow a **Headless + Monochromatic Token** architecture:
- Built on top of accessible, unstyled primitives (Radix UI).
- Styled using strict monochromatic Tailwind CSS classes linked to our design tokens.
- Fully typed with TypeScript interfaces.
- Keyboard-accessible with explicit focus indicators.

---

## 2. Interactive Primitives Standards

### 2.1 Buttons (`Button`)
- **Primary Button**:
  - Background: `#F4F4F5` (Dark) / `#18181B` (Light)
  - Text: `#09090B` (Dark) / `#FFFFFF` (Light), `font-weight: 500`, `font-size: 13px`
  - Border radius: `rounded-[6px]`
  - Height: `32px` (Standard) / `28px` (Compact) / `40px` (Large)
  - Hover: Opacity `0.92`, top specular reflection. Zero scale expansion.
- **Secondary / Subtle Button**:
  - Background: `#171718`
  - Border: `1px solid #272729`
  - Text: `#F4F4F5`
  - Hover: Background `#222224`, Border `#38383B`
- **Ghost Button**:
  - Background: Transparent
  - Text: `#A1A1A5`
  - Hover: Background `#171718`, Text `#F4F4F5`

### 2.2 Text Inputs & Textareas (`Input`, `Textarea`)
- Background: `#101011`
- Border: `1px solid #272729`
- Text: `#F4F4F5`, `font-size: 13px`
- Placeholder: `#71717A`
- Focus: `border-color: #38383B; outline: none; box-shadow: 0 0 0 1px #38383B;`
- Error: `border-color: #F43F5E; box-shadow: 0 0 0 1px #F43F5E;`

### 2.3 Data Tables (`Table`)
- Row Height: `38px` (Standard compact)
- Header: `font-size: 12px`, `font-weight: 500`, `color: #71717A`, `border-bottom: 1px solid #1D1D1F`
- Cell: `font-size: 13px`, `color: #F4F4F5`, `border-bottom: 1px solid #171718`
- Row Hover: `background-color: #171718` (Instant 100ms fade)
- Numerical Columns: `font-variant-numeric: tabular-nums; text-align: right;`

### 2.4 Command Palette (`cmdk`)
- Overlay: `background: rgba(0, 0, 0, 0.65); backdrop-filter: blur(8px);`
- Container: `background: #101011; border: 1px solid #272729; border-radius: 12px; max-width: 640px;`
- Search Input: Height `48px`, `font-size: 14px`, borderless with bottom divider.
- Item: `height: 36px`, `font-size: 13px`, selected background `#1C1C1E`.
- Shortcut Glyphs: Styled keycap badges (`kbd`) with `border: 1px solid #272729; background: #171718; font-size: 11px;`.

### 2.5 Modals & Dialogs (`Dialog`)
- Max Widths: `480px` (Confirm), `640px` (Standard), `880px` (Detail/Diff)
- Background: `#101011`
- Border: `1px solid #272729`
- Radii: `rounded-[12px]`
- Top Highlight: `box-shadow: inset 0 1px 0 0 rgba(255, 255, 255, 0.1), 0 24px 64px -12px rgba(0, 0, 0, 0.8)`
