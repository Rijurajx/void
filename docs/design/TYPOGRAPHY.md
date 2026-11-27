# TYPOGRAPHY SPECIFICATION — VOID

## 1. Font Families & Typography Stack

- **Primary Interface & Display**: `Inter, Geist Sans, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
  - OpenType Feature Flags:
    `font-feature-settings: "cv02", "cv03", "cv04", "cv11", "tnum"`
- **Monospace & Metadata**: `JetBrains Mono, Geist Mono, SFMono-Regular, Menlo, Monaco, Consolas, monospace`
  - Used for: Task identifiers (`TSK-104`), commit hashes (`sha256`), branch names, keyboard shortcuts (`⌘K`), and dates.

---

## 2. Application Typography Scale

| Element Role | Font Size | Line Height | Tracking | Font Weight |
| :--- | :--- | :--- | :--- | :--- |
| **Micro Metadata** | `11px` | `14px` (`1.27`) | `+0.01em` | `400` / `500` |
| **Labels & Badges** | `12px` | `16px` (`1.33`) | `0` | `500` (Medium) |
| **Body Small** | `13px` | `18px` (`1.38`) | `-0.006em` | `400` (Regular) |
| **Body Regular** | `14px` | `20px` (`1.43`) | `-0.011em` | `400` (Regular) |
| **Navigation Items**| `13px` | `18px` (`1.38`) | `-0.006em` | `450` |
| **Section Titles** | `16px` | `22px` (`1.38`) | `-0.015em` | `500` (Medium) |
| **Page Title** | `24px` | `28px` (`1.17`) | `-0.025em` | `600` (Semi-bold) |
| **Modal Heading** | `18px` | `24px` (`1.33`) | `-0.018em` | `500` (Medium) |

---

## 3. Marketing Homepage Typography Scale

| Element Role | Font Size | Line Height | Tracking | Font Weight |
| :--- | :--- | :--- | :--- | :--- |
| **Hero Headline** | `64px` (Desktop) / `36px` (Mobile) | `1.08` | `-0.035em` | `500` / `600` |
| **Hero Subtitle** | `18px` (Desktop) / `16px` (Mobile) | `1.55` | `-0.012em` | `400` |
| **Section Heading**| `40px` (Desktop) / `28px` (Mobile) | `1.15` | `-0.025em` | `500` |
| **Feature Lead** | `20px` | `1.35` | `-0.015em` | `500` |
| **Marketing Body** | `16px` | `1.6` | `-0.011em` | `400` |

---

## 4. Typographical Golden Rules

1. **Tight Display Tracking**: Headings above 20px must always use negative letter spacing (`-0.025em` to `-0.035em`) to pack the glyphs tight and authoritative.
2. **Tabular Numerals**: Every table row, date string, sprint number, and counter must specify `font-variant-numeric: tabular-nums` to guarantee columns never jitter during data re-renders.
3. **No Heavy Boldness**: The maximum font weight in the product is `600` (Semi-bold). We never use `800` (Extra Bold) or `900` (Black) weights.
