# Reject in Review

The following patterns are rejected on sight — fix immediately if found:

## Colour
- More than one accent colour in the same screen
- Green used for protein (use accent)
- Amber/brown used for streaks (use text-secondary)
- Trophy in a unique colour (use text-secondary)
- Colour as the sole means of conveying information
- Raw hex values or rgb() outside tokens.css
- Gradients on content (hero gradient is the one exception)

## Typography
- A fifth font size (only 34/22/17/13 + hero display allowed)
- ALL CAPS paragraphs or section labels
- Helper subtitle under every list row
- Duplicate title (top bar + screen h1)
- Font family other than Inter (Noto for Indic scripts only)

## Shape
- Border on a card (`border border-*`)
- Card inside a card (use ListGroup with hairlines instead)
- Pill radius on card or button (28px+; use 16px = `--radius-card`)
- Shadow on a flat card (shadow only on floating elements)
- Divider running edge-to-edge (inset 20px from left)

## Controls
- Hit area under 44×44px
- Icon button without `aria-label`
- Focus ring covered by a sticky bar
- Drag interaction with no tap/keyboard alternative
- Control that does nothing (fake/stub)

## Content
- "0 kg", empty placeholder bars, or fake data charts
- Placeholder-only form labels
- Readiness or score on main screens
- XP, levels, badges on main screens
- More than one streak
- Duplicate Coach entry points (keep only Today + You)
- Stubbed features with no effect

## Motion
- Animation on properties other than transform and opacity
- Duration longer than 350ms (outside landing)
- Autoplay video under reduced motion
- Shimmer skeleton under reduced motion

## Code
- `any` type assertion in components
- API invented from memory without checking docs
- Two versions of the same component or screen
- localhost URL in source code
- Hardcoded user IDs or demo credentials
