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
