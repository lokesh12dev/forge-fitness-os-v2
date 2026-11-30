# FORGE Fitness OS — Step Zero Audit (`AUDIT.md`)

**Date:** 2026-11-30  
**Audited Repo:** `lokesh12dev/forge-fitness-os-v2` (master `96635f4`)  
**Live Deployment:** `https://forge-fitness-os-v2-5sj5.vercel.app`

---

## 1. Repository Inventory & Baseline Status

### 1.1 `app/` (Consumer Athlete PWA)
- **Framework:** Next.js 16.4.6, React 19.3.1, TypeScript 5.9.3, Tailwind CSS v4.3.5.
- **Database:** SQLite / Turso (`@libsql/client` + `better-sqlite3`) via Drizzle ORM (`drizzle-orm` 0.45.4).
  - 34 tables including `users`, `session`, `account`, `verification`, `exercises`, `routines`, `routine_days`, `routine_exercises`, `workouts`, `workout_exercises`, `workout_sets`, `personal_records`, `macro_targets`, `nutrition_logs`, `water_logs`, `body_metrics`, `gyms`, `checkins`, `follows`, `posts`, `challenges`, `coach_messages`, `form_check_sessions`, plus 7 AI tables (`ai_conversations`, `ai_plans`, `ai_plan_versions`, `ai_usage`, `coach_memory`, `sync_proposals`, `ai_apply_tokens`, `ai_goals`).
- **Auth:** Better Auth 1.7.28 (`emailAndPassword`, `storeSessionInDatabase: true`, `httpOnly`, `sameSite: "lax"`).
- **Baseline Checks (2026-11-30):**
  - `npm run typecheck`: **PASS** (0 errors).
  - `npm run lint`: **PASS** with warnings (unused vars, `@next/next/no-img-element`).
  - `npm test`: **22 passed, 3 failed** (`foundation-security.test.ts`, `ai/e2e-integration.test.ts`, `form-check/form-check-api.test.ts` — failed because local SQLite DB was unmigrated).
  - `npm run build`: **PASS** (Next.js 16 Turbopack build succeeded).

### 1.2 `crm/` (Gym Operations Portal)
- **Framework:** Next.js 16.4.6, React 19.3.1, TypeScript 5.9.3, Tailwind CSS v4.3.5.
- **Database:** PostgreSQL via Prisma 6.19.3 (`@prisma/client`), BullMQ 5.63.0 + `ioredis` 5.8.2.
  - 55+ models covering `Organization`, `Branch`, `User`, `OrgMembership`, `Session`, `AuditLog`, `Member`, `ConsentRecord`, `Plan`, `Membership`, `Invoice`, `Payment`, `CheckIn`, `Lead`, `InboxThread`, `InboxMessage`, `ClassType`, `ClassSession`, `ClassBooking`, `TrainerProfile`, `PtSession`, `WorkoutDietTemplate`, `AiAssistantLog`, etc.
- **Auth:** Custom `scrypt` + HMAC-SHA256 session cookie (`forge_crm_sid`), RBAC (`OWNER`, `MANAGER`, `FRONTDESK`, `TRAINER`, `ACCOUNTANT`, `MEMBER`).
- **Baseline Checks (2026-11-30):**
  - `npx prisma generate`: **PASS**.
  - `npm run typecheck`: **PASS**.
  - `npm run lint`: **PASS**.
  - `npm test`: **PASS** (5 test files, 28 tests).
  - `npm run build`: **PASS**.

### 1.3 Live Deployment Inspection (`https://forge-fitness-os-v2-5sj5.vercel.app`)
- `GET /login` -> `HTTP/2 200`, security headers present (`CSP`, `HSTS`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`).
- `GET /api/health` -> `{"ok":true,"db":"turso","tablesReady":true}`.
- **Issue found:** `og:image` and `twitter:image` resolve to `https://forgefitness.app/icons/icon-512.png` because `app/src/app/layout.tsx` falls back to `https://forgefitness.app` when `NEXT_PUBLIC_APP_URL` and `BETTER_AUTH_URL` are unset (ignores `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL`).

---

## 2. Critical Problems & Security / Compliance Findings

1. **Two Disconnected Databases & Auth Systems:**
   - `app/` uses SQLite/Turso + Drizzle + Better Auth.
   - `crm/` uses PostgreSQL + Prisma + custom `scrypt` sessions.
   - No shared identity, no shared client-trainer relationship, no unified RBAC.
2. **Hardcoded / Deterministic Auth Secrets:**
   - `app/src/lib/auth-server.ts` derives a deterministic secret from `VERCEL_PROJECT_PRODUCTION_URL` when `BETTER_AUTH_SECRET` is unset (critical in production).
   - `crm/src/lib/auth.ts` falls back to literal `"forge-crm-dev-secret-change-in-production-32bytes"`.
   - `crm/.env.example` contains literal secret values instead of empty placeholders.
3. **Prohibited AI/ML Dependencies & Code (Part C Violation):**
   - `@mediapipe/tasks-vision` in `app/package.json` + `app/src/lib/form-check/pose.worker.ts`.
   - `app/src/lib/ai/*`, `app/src/components/ai/*`, `app/src/app/api/ai/*`, `app/src/app/app/coach/page.tsx` (AI coach).
   - `crm/src/app/app/ai/page.tsx`, `crm/src/components/ai-client.tsx`, `crm/src/lib/reports-ai.ts`, `AiAssistantLog` model.
   - `app/.env.example` lists `GEMINI_API_KEY`, `OPENAI_API_KEY`, `AI_PROVIDER_ORDER`.
   - No CI gate (`check-no-ai`) or secret scan exists.
4. **Licensing Risk in Exercise Catalog:**
   - `app/src/data/opengym-full-catalog.json` is AGPL-3.0 (`docs/LICENSES.md`), while `app/src/data/exercisedb-catalog.json` is MIT (`hasaneyldrm/exercises-dataset`) and `body-paths.ts` (`MuscleMap`) is MIT. AGPL-3.0 data/code creates copyleft exposure for a commercial SaaS; must switch primary catalog to MIT ExerciseDB v1 + original metadata or log legal review in `HUMAN_TODO.md`.
5. **Missing Core Product Surfaces:**
   - `app/src/app/app/gym/page.tsx` is a 6-line redirect to `/crm`. No public gym marketplace, no map, no PostGIS radius search, no sponsored ranking, no 3D/360 viewer, no verified reviews, no bookings/QR check-in, no WhatsApp click-to-chat.
   - No WhatsApp-style real-time Chat layer (`threads`, `messages`, `voice notes`, `receipts`, `offline queue`, `structured cards`) or Coach Desk.
   - No `/business/login` with mandatory MFA (TOTP/passkey) for `OWNER`/`ADMIN`.
   - No 1:1 personal training intake (red-flag medical screen, granular consent scopes, session packs).
6. **Design Constitution (Part D) Debt:**
   - Accent colour in `app/src/styles/tokens.css` is Electric Blue (`#0A84FF` / `#0066CC`), whereas Part D8 specifies **Forge Ember `#FF5A1F`** with Dark (`#000000` / `#0F0F10` / `#1C1C1E` / `#2C2C2E` / `#F5F5F7` / `#8E8E93`) and Light (`#FFFFFF` / `#F5F5F7` / `#FFFFFF` / `#E5E5EA` / `#1D1D1F` / `#6E6E73`).
   - `app/src/app/layout.tsx` loads Inter `400, 600, 700` instead of `400, 500, 600`.
   - `Today` (`home-client.tsx`), `Train`, `Eat`, `Progress`, `You` have excess cards, copy >12 words, missing persistent top-right Chat inbox icon with unread badge.
   - No `scripts/check-copy.mjs`, no Storybook, no `docs/design-checklist.md`.

---

## 3. Gap Analysis & Target Architecture

- **Monorepo:** Root `pnpm-workspace.yaml` + `turbo.json` managing `apps/web` (`app/`), `apps/portal` (`crm/`), and `packages/` (`ui`, `config`, `validators`, `db`, `auth`, `chat`). Migrate incrementally so both apps remain deployable at every commit.
- **Database:** Unified PostgreSQL 16 + PostGIS (`pgvector` not needed — No AI). Use **Drizzle ORM** for the unified `packages/db` schema (lighter serverless footprint on Vercel, strict TypeScript SQL, PostGIS support) while preserving `crm/` Prisma schema during incremental migration, with a tested, reversible SQLite -> Postgres migration script (`packages/db/scripts/migrate-sqlite-to-pg.ts`).
- **Adapters (`packages/config` / `packages/adapters`):** Payments (Razorpay + Stripe + Sandbox/Fake), Maps (MapLibre GL JS + OSM/Maptiler + Fake), Storage/CDN (S3/R2 + Local/Fake), Video (Mux/Cloudflare Stream HLS + Local/Fake), Realtime (Ably/Pusher/SSE-WebSocket + In-Memory Fake), Messaging/WhatsApp (Meta Cloud API + Email/Push + Sandbox/Fake). Startup guard forbids fakes/sandboxes when `NODE_ENV === "production"` and `ALLOW_SANDBOX_IN_PROD !== "true"` (and `HUMAN_TODO.md` tracks production keys).

---

## 4. Risk Register

| Risk | Severity | Mitigation |
|------|----------|------------|
| Hardcoded/fallback auth secrets in prod | Critical | Fail-fast env validation at boot (`packages/config/env.ts`); forbid fallback in production. |
| AI/ML dependency reintroduction | High | `scripts/check-no-ai.mjs` in CI + pre-commit hook scanning `package.json`, lockfiles, imports, hostnames. |
| AGPL-3.0 catalog exposure (`opengym-full-catalog.json`) | High | Use MIT `exercisedb-catalog.json` as primary exercise seed; flag AGPL removal/review in `DECISIONS.md` & `HUMAN_TODO.md`. |
| Unverified gym listings or fake reviews | High | Admin verification gate before `published=true`; reviews require verified `Booking`/`CheckIn`. |
| Cross-user / cross-coach data leaks | Critical | Server-side RBAC + consent-scope checks on every query/mutation + automated authorization test suite. |
| Chat message loss/reordering on flaky networks | High | Client-side outbox queue with idempotency keys, sequence numbers, and Playwright offline/throttle tests. |

## Resume audit — 30 November 2026

The attached briefs were identical. The final embedded human-first brief is
the active specification. The sibling ApexForge prototype is a separate
codebase. FORGE's integration branch ended at Phase 2 and the checked-out
feature branch had no Phase 3 implementation.

Phase 2's placeholder accepted a client-selected role and did not verify the
password or authenticator code. The business portal decoded an unsigned
payload as proof of privilege. Those paths were replaced with Better Auth
and server-owned role checks. Further inspection found the athlete chat link
had no route, form video submission reported success without uploading, the
meal scanner simulated detection and the workout preview could differ from
the routine it started. The current increment addresses those paths.

The active athlete database remains SQLite/Turso and the CRM stays on Prisma.
The PostgreSQL schema is a migration target. The old public Vercel login is
separate from the local build. The linked Vercel project assigns the same Turso variables to Preview and
Production. The feature preview uses deployment-scoped storage isolation
and a separate auth secret.

## v4 baseline audit

The branch started at `511075e`. The athlete app runs Next.js with
SQLite/Turso and Drizzle. CRM still uses Prisma. The Drizzle PostgreSQL
schema is disconnected. The authenticated Supabase CLI has no session on
this host. No migration or backup was performed against the owner project.

The previous catalogue lacked all Chennai directory rows and Tier D scenes.
The new database seed contains both tiers. The public directory excludes
marketplace-only features. The demo catalogue requires `DEMO_MODE=true` and
has no test account seed. The private role suites require durable, isolated
staging storage before their deployed pass.

The remaining architecture, feature and evidence gaps are ordered in
[TRACE.md](TRACE.md). Generated route, database and environment inventories
are in [docs/INVENTORY.md](docs/INVENTORY.md). Source and map provenance are
in [docs/data/README.md](docs/data/README.md).
