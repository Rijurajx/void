# DESIGN TOKENS SPECIFICATION — VOID

## 1. Color Palette Tokens

### Dark Theme (Default)
| Token Name | Hex Value | Semantic Role |
| :--- | :--- | :--- |
| `--color-canvas` | `#080809` | Root background canvas |
| `--color-surface-primary` | `#101011` | Primary navigation sidebar, static panels |
| `--color-surface-secondary` | `#171718` | Main content canvas, card containers |
| `--color-surface-elevated` | `#1C1C1E` | Modals, popovers, floating inspectors |
| `--color-surface-hover` | `#222224` | Row hover, button hover, active selection |
| `--color-border-subtle` | `#1D1D1F` | Faint dividers, inactive tabs |
| `--color-border-primary` | `#272729` | Default 1px card and table borders |
| `--color-border-strong` | `#38383B` | Active element borders, focus states |
| `--color-text-primary` | `#F4F4F5` | Primary headings, high-contrast labels |
| `--color-text-secondary` | `#A1A1A5` | Body copy, secondary descriptions |
| `--color-text-muted` | `#71717A` | Metadata, task IDs, keyboard hints |
| `--color-action-primary` | `#F4F4F5` | Primary button background |
| `--color-action-primary-text`| `#09090B` | Primary button label text |

### Light Theme
| Token Name | Hex Value | Semantic Role |
| :--- | :--- | :--- |
| `--color-canvas` | `#FFFFFF` | Root background canvas |
| `--color-surface-primary` | `#FAFAFA` | Primary navigation sidebar, static panels |
| `--color-surface-secondary` | `#F4F4F5` | Main content canvas, card containers |
| `--color-surface-elevated` | `#FFFFFF` | Modals, popovers, floating inspectors |
| `--color-surface-hover` | `#EFEFF0` | Row hover, button hover, active selection |
| `--color-border-subtle` | `#EEEEF0` | Faint dividers, inactive tabs |
| `--color-border-primary` | `#E4E4E7` | Default 1px card and table borders |
| `--color-border-strong` | `#D4D4D8` | Active element borders, focus states |
| `--color-text-primary` | `#09090B` | Primary headings, high-contrast labels |
| `--color-text-secondary` | `#52525B` | Body copy, secondary descriptions |
| `--color-text-muted` | `#71717A` | Metadata, task IDs, keyboard hints |
| `--color-action-primary` | `#18181B` | Primary button background |
| `--color-action-primary-text`| `#FFFFFF` | Primary button label text |

### Semantic State Accents (Functional Only)
| State | Token | Value | Role |
| :--- | :--- | :--- | :--- |
| Success | `--color-semantic-success` | `#10B981` | Completed tasks, merged branches |
| Warning | `--color-semantic-warning` | `#F59E0B` | Imminent deadlines, merge conflicts |
| Destructive | `--color-semantic-danger` | `#F43F5E` | Blocked tasks, deletions, errors |
| Active Accent | `--color-semantic-accent` | `#6366F1` | Active navigation indicator |

---

## 2. Spacing Scale

Based on a strict 4px base modular scale:
- `space-1`: `4px`
- `space-2`: `8px`
- `space-3`: `12px`
- `space-4`: `16px`
- `space-5`: `20px`
- `space-6`: `24px`
- `space-8`: `32px`
- `space-10`: `40px`
- `space-12`: `48px`
- `space-16`: `64px`
- `space-20`: `80px`
- `space-24`: `96px`
- `space-32`: `128px`

---

## 3. Border Radii Tokens

- Controls & Badges: `rounded-[4px]` (`4px`)
- Buttons & Inputs: `rounded-[6px]` (`6px`)
- Popovers & Context Menus: `rounded-[8px]` (`8px`)
- Dialogs & Modals: `rounded-[12px]` (`12px`)
- Large Product Demos: `rounded-[16px]` (`16px`)
- Avatars & Toggles: `rounded-full` (`9999px`)
*(Zero arbitrary pill shapes on standard cards or content boxes).*
