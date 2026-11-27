# ANTI-AI-SLOP DESIGN AUDIT CHECKLIST — VOID

Every interface in VOID must pass this checklist before it is considered production-ready.

## 1. Visual Aesthetics & Palette Discipline
- [ ] **Monochromatic Foundation**: Is the palette built strictly on neutral luminance steps (`#080809`, `#101011`, `#171718`, `#272729`) rather than random dark grays?
- [ ] **NO Rainbow Cards**: Are there zero multi-colored cards (blue, green, purple, orange containers)?
- [ ] **NO Gradients**: Are there zero purple-to-blue or rainbow mesh gradients?
- [ ] **NO Colored Icon Containers**: Are icons rendered inline without bright colored rounded background squares?
- [ ] **NO Pill Proliferation**: Are metadata fields formatted with clean text and icons rather than wrapped inside rounded pills?
- [ ] **Controlled Semantic Colors**: Are colors (emerald, amber, rose) reserved strictly for functional status (completed, warning, blocked) and never used as decorative branding?
- [ ] **Hairline Inset Borders**: Do cards and panels use 1px solid borders (`#272729` / `rgba(255,255,255,0.07)`) with subtle specular top highlights instead of muddy drop shadows?

## 2. Layout & Information Density
- [ ] **Purposeful Containers**: Is every border and container justified by functional grouping rather than decorative nesting?
- [ ] **High Information Density**: Is the application workspace information-dense like an engineering instrument (Linear, VS Code) rather than an inflated SaaS marketing template?
- [ ] **Zero Decorative Blobs**: Are there zero floating blur spheres, glassmorphism blobs, or sparkle emojis?
- [ ] **Meaningful Layout Variation**: Does the page use varied editorial and structural composition rather than repeating identical icon-title-description cards?

## 3. Typography & Microcopy
- [ ] **Tight Display Tracking**: Do display headings use negative letter spacing (`-0.035em`) with moderate weights (500–600, never 800/900)?
- [ ] **Tabular Figures**: Do numerical data, issue IDs, and dates use `font-variant-numeric: tabular-nums` to prevent layout jitter?
- [ ] **Action-Oriented Microcopy**: Are buttons labeled with specific active verbs ("Save changes", "Create branch") rather than vague words ("Submit", "Click here")?
- [ ] **No Fake Text**: Is all copy realistic and grounded in engineering workflows, with zero generic AI marketing clichés?

## 4. Motion & Micro-Interactions
- [ ] **Fast Mechanical Timing**: Are interactions instant (80ms–200ms) with purposeful deceleration (`cubic-bezier(0.16, 1, 0.3, 1)`)?
- [ ] **Zero Layout Thrashing**: Do hover and focus transitions animate only `transform` and `opacity`?
- [ ] **Zero Gratuitous Celebrations**: Are routine operations clean and immediate, with zero confetti or bouncing animations?

## 5. Responsiveness & Accessibility
- [ ] **Mobile Usability**: Does the layout render cleanly at 375px/390px with zero horizontal scroll bleed?
- [ ] **WCAG 2.2 AA Contrast**: Does primary text maintain >= 4.5:1 contrast against surfaces?
- [ ] **Visible Focus Outlines**: Are all interactive elements keyboard-focusable with visible focus rings?
