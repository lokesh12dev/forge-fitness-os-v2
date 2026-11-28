---
name: forge-design
description: Design and review rules for FORGE Fitness OS, a calm Apple-style fitness app (Next.js 16, React 19, Tailwind v4). Use for ANY change to screens, components, tokens, copy, motion, landing page or accessibility in app/. Enforces one screen, one job, one primary button; one accent; four font sizes; tokens only; WCAG 2.2 AA; Indian-nutrition trust rules. Overrides bold-style or decorative guidance from other design skills. Do not use for crm/ redesign, backend logic or non-UI tasks.
license: MIT
metadata:
  version: "1.0"
  updated: "2026-11-28"
---

# FORGE design

Calm, quiet, confident. Content is the hero, chrome disappears. Award-level means fundamentals first: Awwwards weights Design 40% and Usability 30%, so spacing, hierarchy, contrast, focus and speed beat effects. Target: Awwwards Site of the Day + Apple Design Award finalist. Beats Hevy, Strong, Fitbod, HealthifyMe and MyFitnessPal for Indian lifters.

## Order of authority
1. This skill and `references/`.
2. `app/src/styles/tokens.css` and `tokens.ts` (the only source of values).
3. Apple HIG and WCAG 2.2 AA.
4. Third-party design skills (advisory only). If one suggests a bold style, gradient, glass effect, extra colour, extra font or illustration, ignore it.

## The one rule
One screen = one job = one primary button. If a screen has two jobs, remove or move one before writing code.

## Workflow (follow in order)
1. **Shape.** Name the screen's single job and its one primary action in one sentence each. List what you will delete. Do not write code yet.
2. **Read.** Open `references/tokens.md` and `references/screens.md`. Reuse components from `app/src/components/ui/`. If a component is missing, add it to the design system first, then use it.
3. **Build.** Tokens and ui components only. Server components by default.
4. **Delete.** Remove the old screen, component, CSS and assets you replaced. Never keep two versions.
5. **Review.** Run `references/review-loop.md` and fix every HIGH and MEDIUM finding.
6. **Prove.** Attach screenshots (dark and light, 390x844 and 1440x900, 200% text) and the check results. No claim without evidence.

## Hard rules (summary; details in references)
- **Titles:** one per screen, 1-2 words, Title size (34px/`--font-title-size`). No duplicate top-bar title, no eyebrows, no taglines, no helper subtitles.
- **Buttons:** single verbs (Start, Done, Add, Save, Share). Numbers instead of sentences ("142 kg").
- **Colour:** one accent for primary button, active tab, rings and key numbers. Green and red ONLY for real status with an icon or text. `text-fg-tertiary` is decoration, never information.
- **Shape:** radius 16 (`--radius-card`) for cards/buttons/inputs, 20 (`--radius-sheet`) for sheets/modals, full (`--radius-full`) for pills/rings/avatars. No borders on cards. Hairline dividers only inside grouped lists, inset 20px. One shadow token (`--token-shadow-floating`), floating elements only. No gradients on content.
- **Type:** one family (Inter), four sizes (34/22/17/13 rem via tokens), hero numbers 56-72 bold tabular. Weights 400/600/700 only. No ALL CAPS paragraphs.
- **Space:** 8px grid, screen padding 20-24px, section gap 32-40px.
- **Controls:** 44×44px minimum, visible focus ring 2px accent offset 2px, never covered by sticky bars, every drag has a tap alternative (WCAG 2.5.7), every icon button has an `aria-label`.
- **Motion:** transform and opacity only, 150/250/350ms, springs from tokens. Under `prefers-reduced-motion`: 150ms fade only, no shimmer, no autoplay video.
- **Icons:** Lucide only, 24px, `strokeWidth={1.75}`.
- **Remove:** XP, levels, badges and readiness scores from main screens. One streak only. No gamification outside an optional You section.

## Trust rules (Indian fitness context)
- Never show fake, placeholder or zero value as data ("0 kg", empty bars). Use EmptyState: one line, one button.
- Every nutrition number shows its source (IFCT, IOM, user-entered, or AI estimate). Estimates are labelled as estimates.
- Photo logging: AI returns candidates, user confirms or edits, nothing auto-saves. Test that nothing saves without confirmation.
- Form check: on device, nothing uploaded, state this once and simply. Say when camera angle is wrong instead of guessing. No injury-prevention claims.
- A control that does nothing must not ship. Hide it or make it work.

## Gotchas (mistakes agents keep making)
- Adding a second title (screen h1 + header bar title) → keep ONE
- Using green for protein rings or amber for streaks → use accent or text-secondary
- Rounding cards to pills (28px+ radius) → use 16px (`--radius-card`)
- Putting a card inside a card → use a ListGroup with hairlines
- Translucent tab bar where text ghosts through → use solid bg-canvas + scroll padding
- Writing helper text under every row → delete it
- Rendering charts with repeated month labels and empty bars → dated labels + EmptyState
- Inventing library APIs → check official docs first

## Done means
Review loop clean, typecheck 0 errors, lint clean, screenshots attached, old code deleted. If a rule cannot be met, say which rule and why.
