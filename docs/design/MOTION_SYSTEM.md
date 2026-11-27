# MOTION SYSTEM SPECIFICATION — VOID

## 1. Motion Philosophy: Purposeful Mechanical Velocity

VOID uses motion to provide spatial orientation, continuity, and tactile feedback—never for decorative spectacle. 

### Core Motion Principles
- **Mechanical & Immediate**: Transitions feel crisp and instantaneous (80ms to 240ms). The user never waits on an animation to begin working.
- **Zero Layout Thrashing**: Animations are strictly limited to compositor-friendly CSS properties: `transform` and `opacity`.
- **Deceleration Curve**: Modeled on Linear's signature deceleration curve (`cubic-bezier(0.16, 1, 0.3, 1)`), providing a natural spring deceleration without bouncy oscillations.

---

## 2. Motion Duration Tokens

| Token | Duration | Usage |
| :--- | :--- | :--- |
| `--duration-instant` | `80ms` | Button active press, checkbox toggle |
| `--duration-fast` | `120ms` | Hover fades, tooltip reveals, active pill swap |
| `--duration-normal` | `180ms` | Dropdown menus, popovers, tab indicator slides |
| `--duration-moderate`| `220ms` | Modal dialog reveals, inspector panel slides |
| `--duration-slow` | `280ms` | Sidebar collapse / expand, full canvas shifts |

---

## 3. Easing Curves

```css
:root {
  /* Linear standard smooth deceleration */
  --ease-smooth: cubic-bezier(0.16, 1, 0.3, 1);
  /* Standard exit curve */
  --ease-in: cubic-bezier(0.4, 0, 1, 1);
  /* Standard entrance curve */
  --ease-out: cubic-bezier(0, 0, 0.2, 1);
}
```

---

## 4. Key Micro-Interaction Choreography

### 4.1 Task Completion
- User clicks task status circle.
- Instant checkmark icon scale-in (`transform: scale(0.8) -> scale(1)`, 100ms, `--ease-smooth`).
- Row title color transitions from `#F4F4F5` to `#71717A` with a clean strikethrough sweep (150ms).
- Zero confetti, zero fireworks.

### 4.2 Tab Indicator Slide (Shared Layout Animation)
- When switching tabs (Overview -> Tasks -> Milestones), the active background indicator smoothly slides to the new tab using Framer Motion / CSS `layoutId`.

### 4.3 Inspector Panel Drawer
- Enters from the right edge: `transform: translateX(100%) -> translateX(0)` (220ms, `--ease-smooth`).
- Content fades in simultaneously (`opacity: 0 -> 1`).

### 4.4 Reduced Motion Support
```css
@media (prefers-reduced-motion: reduce) {
  *, ::before, ::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```
