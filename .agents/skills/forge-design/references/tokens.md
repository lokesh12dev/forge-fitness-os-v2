# FORGE Tokens (mirror of app/src/styles/tokens.css — the CSS file wins if they differ)

## Colours
**Light theme:**
- bg: `#F5F5F7` (`--token-bg`)
- surface: `#FFFFFF` (`--token-surface`)
- raised: `#EAEAEE` (`--token-surface-raised`)
- divider: `rgba(0,0,0,.08)` (`--token-divider`)
- text: `#000000` / `rgba(0,0,0,.62)` / `rgba(0,0,0,.35)` (100%/62%/35%)

**Dark theme:**
- bg: `#000000`
- surface: `#1C1C1E`
- raised: `#2C2C2E`
- divider: `rgba(255,255,255,.08)`
- text: `#FFFFFF` / `rgba(255,255,255,.62)` / `rgba(255,255,255,.35)`

**Accent (system blue):**
- `--token-accent`: `#0A84FF` (dark) / `#007AFF` (light)
- `--token-accent-fill`: `#0066CC` (button fill, 4.5:1 on white at 17px)
- `--token-accent-pressed`: `#0052A3`
- `--token-accent-subtle`: `rgba(10,132,255,.10)`
- `--token-accent-on-fill`: `#FFFFFF`

**Status (use with icon or text, never colour alone):**
- success: `#146328` / `#30D158` (dark)
- danger: `#B21E1E` / `#FF453A` (dark)
- warning: `#8C4A00` / `#FF9F0A` (dark)

## Typography
| Token | Size | Leading | Weight | Tracking |
|-------|------|---------|--------|----------|
| `--font-title-*` | 2.125rem (34px) | 1.18 | 700 | -0.02em |
| `--font-heading-*` | 1.375rem (22px) | 1.27 | 600 | -0.01em |
| `--font-body-*` | 1.0625rem (17px) | 1.41 | 400 | 0 |
| `--font-caption-*` | 0.8125rem (13px) | 1.38 | 400 | 0 |
| Display (hero numbers) | 3.5–4.5rem | 1 | 700 | -0.03em |

**Rule:** no raw hex, rgb(), px font sizes or arbitrary Tailwind values outside the tokens files.

## Spacing (8px grid)
`--space-1: 4px` | `--space-2: 8px` | `--space-3: 12px` | `--space-4: 16px`
`--space-5: 20px` | `--space-6: 24px` | `--space-8: 32px` | `--space-10: 40px`

Screen padding: 20px mobile / 24px tablet+. Section gap: 32–40px.

## Shape
- `--radius-card: 16px` — cards, buttons, inputs, list groups
- `--radius-sheet: 20px` — sheets, modals, dialogs
- `--radius-full: 9999px` — pills, rings, avatars, tags
- One shadow: `--token-shadow-floating` — only on floating elements

## Motion
- Durations: `--duration-fast: 150ms` | `--duration-base: 250ms` | `--duration-slow: 350ms`
- Enter: `cubic-bezier(0.2,0,0,1)` | Exit: `cubic-bezier(0.4,0,1,1)`
- Springs: gentle `{stiffness:260, damping:28}` | snappy `{stiffness:420, damping:32}`
- Animate only: `transform` and `opacity`
- Under `prefers-reduced-motion`: 150ms fade only
