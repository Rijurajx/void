# RESPONSIVE DESIGN SPECIFICATION — VOID

## 1. Responsive Viewport Matrix

VOID is engineered to adapt gracefully across the entire device spectrum:

| Viewport Category | Width Range | Target Devices | Primary Layout Adaptation |
| :--- | :--- | :--- | :--- |
| **Mobile Compact** | `320px–374px` | iPhone SE, small Android | Single-column view, bottom navigation, full-screen dialogs, collapsed tables. |
| **Mobile Standard** | `375px–428px` | iPhone 14/15, Pixel, Galaxy | Standard mobile: slide-over navigation drawer, card-based tasks, bottom sheets. |
| **Tablet Portrait** | `768px–1023px` | iPad, tablet portrait | Collapsed icon-only sidebar (64px), full content canvas, slide-over inspector. |
| **Desktop Standard**| `1024px–1439px`| Laptops, small monitors | Complete Tri-Pane layout: resizable left nav, main canvas, resizable right panel. |
| **Desktop Ultra** | `>= 1440px` | 4K / Pro displays | Tri-Pane layout with content max-width cap (`1320px`) to prevent unreadable line lengths. |

---

## 2. Component-Level Responsive Rules

1. **Data Tables on Mobile (<768px)**:
   - Data tables do not horizontally scroll off-screen by accident.
   - On screens < 768px, table rows transform into compact stacked cards displaying Issue ID, Priority, Title, and Status.
2. **Sidebars & Panels**:
   - Left navigation collapses into a left drawer triggered by a minimal hamburger icon.
   - Right inspector panel opens as a full-screen or 90vw bottom sheet.
3. **Touch Targets**:
   - All interactive controls maintain a minimum touch target of `44x44px` on touch viewports.
