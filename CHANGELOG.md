# Changelog (`CHANGELOG.md`)

## [Unreleased] — `integration/human-first-os`
### Phase 0 — Audit, Monorepo, CI, No-AI Gates
- Completed Step Zero audit (`AUDIT.md`), ADRs (`DECISIONS.md`), and `HUMAN_TODO.md`.
- Removed `@mediapipe/tasks-vision`, `app/src/lib/ai/*`, `app/src/components/ai/*`, `app/src/app/api/ai/*`, `pose.worker.ts`, and `crm/src/app/app/ai/*`.
- Replaced MediaPipe client form check with Human Form Review submission UI (`app/src/components/form-check-client.tsx`).
- Added `scripts/check-no-ai.mjs`, `scripts/check-copy.mjs`, `scripts/check-secrets.mjs`, `.github/workflows/ci.yml`, `pnpm-workspace.yaml`, `turbo.json`, and `packages/config/src/env.ts`.
- Fixed `resolveMetadataBase()` in `app/src/app/layout.tsx` and sanitized `.env.example` files.

### Phase 1 — Design System & Minimal Restyle
- Created `packages/ui` with Part D8 tokens (`#FF5A1F` Forge Ember, OLED Dark & Light), `copy-catalogue.json`, `contrast.test.ts`, and `docs/design-checklist.md`.
- Updated `app/src/styles/tokens.css` to Part D8 palette and verified 104/104 WCAG 2.2 AA contrast pairs.
- Added persistent top-right Chat inbox icon with unread badge in `AppShell` (`app/src/components/app-shell.tsx`).
- Restyled `Today` (`app/src/components/home-client.tsx`) to Part D10 minimal spec.

## 2026-11-30 — Human-first workspace increment

- Replaced the provisional business sign-in with Better Auth credential
  checks, database role assignments, and required authenticator verification
  for owners and admins.
- Added shared private coaching conversations, unread counts, read receipts,
  offline text retries and coach-created meal estimates with client confirmation.
- Added per-date workout overrides and made Today and Train start the
  scheduled routine they display.
- Added verified gym listings, pay-at-gym day passes, calendar export, owner
  check-in and reviews from checked-in visitors.
- Removed the simulated meal scanner, misleading clip submission and default
  exercise-media feed pending licensed content.

### Five-item follow-up

- Added a multi-ingredient meal analyzer and four original exercise videos.
- Added direct creation of dated workouts and client-approved 1:1 training
  invites, assignments and calendar adoption.
- Added price and tour filters, owner-uploaded GLB tours with admin review,
  and confirmed-spend sponsored ranking with Razorpay integration.

## v4 Chennai marketplace

- Seeded 28 directory listings with source-labelled rates, hours, conflict
  handling and reviewed approximate OpenStreetMap coordinates.
- Added Chennai search, map, map-aware filters, claims and suggestions, and a
  pending-request queue for MFA-authenticated administrators.
- Added a gated catalogue for eight FORGE Demo gyms with 40 original scene
  stills, responsive images and lazy keyboard-operable 3D views.
- Added source and geocode checks, marketplace browser tests and a generated
  route inventory and page ledger.
