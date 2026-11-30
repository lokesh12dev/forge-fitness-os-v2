# Architecture & Product Decisions (`DECISIONS.md`)

## ADR-001: Incremental Monorepo Migration (`pnpm` + `Turborepo`)
- **Context:** The repo currently has `app/` (Next.js 16) and `crm/` (Next.js 16) as independent npm projects. Moving both folders into `apps/web` and `apps/portal` in one shot risks breaking Vercel root-directory config and existing relative paths.
- **Options:** (A) Hard move to `apps/web` + `apps/portal` immediately; (B) Add root `pnpm-workspace.yaml` + `turbo.json` referencing `app`, `crm`, and `packages/*` incrementally.
- **Choice:** Option B — keep `app/` and `crm/` in place while extracting shared packages (`packages/ui`, `packages/config`, `packages/validators`, `packages/db`, `packages/auth`, `packages/chat`) consumed via workspace protocol.
- **Reason:** Keeps the app deployable at every commit (Part A4) while achieving full monorepo benefits.

## ADR-002: Removal of All AI/ML Features & MediaPipe
- **Context:** `app/` includes `@mediapipe/tasks-vision`, `src/lib/ai/*`, `src/components/ai/*`, `src/app/api/ai/*`, and `crm/` includes `src/app/app/ai/*` and `reports-ai.ts`.
- **Choice:** Delete all AI/ML dependencies, routes, components, and env vars; enforce via `scripts/check-no-ai.mjs` in CI and pre-commit. Replace MediaPipe form-check with Human Form Review (video upload -> coach timestamped annotations -> verdict card in chat). Replace AI meal scanner with IFCT manual logging + Meal Photo to Coach -> Meal Feedback Card -> Client Confirm.
- **Reason:** Part C (No-AI Rule, absolute).

## ADR-003: Brand Line & Accent Colour Token Alignment
- **Context:** Existing `tokens.css` uses Electric Blue (`#0A84FF`) and `Inter` weights `400, 600, 700`. Part D8 specifies **Forge Ember `#FF5A1F`**, Dark `#000000`/`#0F0F10`/`#1C1C1E`/`#2C2C2E`, Light `#FFFFFF`/`#F5F5F7`/`#FFFFFF`/`#E5E5EA`, and `Inter` weights `400, 500, 600`.
- **Choice:** Adopt **Forge Ember `#FF5A1F`** (with AA-compliant `#D9410A` / `#FFFFFF` on fill where needed for 4.5:1 contrast) and Part D8 surface/text tokens in `packages/ui` and `app/src/styles/tokens.css`. Keep brand line "FORGE — The Adaptive Training OS" strictly with the meaning: coach-adapted plans + deterministic, visible progression rules.
- **Reason:** Binding Design Constitution (Part D8) and Part B.

## ADR-004: Unified Database Choice — PostgreSQL + PostGIS with Drizzle ORM
- **Context:** `app/` uses SQLite/Turso + Drizzle; `crm/` uses PostgreSQL + Prisma.
- **Options:** (A) Standardize on Drizzle + PostgreSQL/PostGIS; (B) Standardize on Prisma + PostgreSQL/PostGIS.
- **Choice:** Option A — Drizzle ORM (`drizzle-orm/node-postgres`) in `packages/db` for all unified/new domain tables (auth, chat, workouts, nutrition, marketplace, PostGIS gym locations, bookings, reviews, 1:1 PT, consent ledger, audit log), with a reversible SQLite-to-Postgres migration script (`packages/db/scripts/migrate-sqlite-to-pg.ts`). Keep `crm/` Prisma operational during incremental transition until routes migrate to `packages/db`.
- **Reason:** Drizzle has zero cold-start binary engine overhead on Vercel serverless, native PostGIS SQL expression support, and matches `app/`'s existing schema conventions.

## ADR-005: Map Provider — MapLibre GL JS behind MapsAdapter
- **Context:** Gym marketplace needs interactive map + list with radius search and markers.
- **Choice:** MapLibre GL JS (MIT, zero per-load licensing fee) with OpenStreetMap/MapTiler tiles behind a `MapsAdapter` interface, with a deterministic offline/sandbox tile & geocoding fallback.
- **Reason:** Zero mandatory per-1000-map-load cost vs Google Maps Platform, while `MapsAdapter` allows swapping to Google Maps Platform if desired later.

## ADR-006: Exercise Dataset Licensing
- **Context:** `opengym-full-catalog.json` is AGPL-3.0, whereas `exercisedb-catalog.json` (1,323 exercises) and `MuscleMap` (`body-paths.ts`) are MIT.
- **Choice:** Seed the exercise library from MIT-licensed `exercisedb-catalog.json` + IFCT public-domain Indian nutrition data (`food-db.ts`), avoiding AGPL-3.0 runtime data dependencies.
- **Reason:** Protects commercial licensing clarity (Part A4 / Part H4).

## ADR-007: Realtime Chat Transport — SSE + PostgreSQL Polling/Notify + Ably/Pusher Adapter
- **Context:** Chat needs reliable delivery, receipts, typing indicators, and offline queue without vendor lock-in.
- **Choice:** `ChatTransport` adapter supporting (a) Ably/Pusher in production, (b) SSE + Postgres/Redis pubsub for self-hosted/local dev, and (c) in-memory fake for tests. Client uses IndexedDB/localStorage outbox queue with idempotency keys and sequence ordering.
- **Reason:** Works zero-config locally and in sandbox without external keys, and scales cleanly on Vercel serverless with Ably/Pusher.

## ADR-008 — Verify business access with the live account store

The Phase 2 placeholder accepted credentials without checking a password or
authenticator and trusted the requested role. Replace it with Better Auth
credential and TOTP endpoints, a separately provisioned business role, and a
short-lived grant on the database session. The existing PostgreSQL schema is
a target. New features use the active SQLite/Turso identity and data store
until an authenticated cutover is implemented and rehearsed.

## ADR-009 — Start with consented 1:1 coaching and pay-at-gym day passes

Text, read receipts, polling and the local outbox cover the first coaching
workflow without requiring a vendor. A catalog-backed meal estimate stores
the portion and nutrients selected by the coach, and the client must confirm
before logging. Marketplace owners create slots with a fixed price and
capacity, with onsite payment. This avoids representing a booking as paid
before a payments adapter and reconciliation are implemented. Razorpay's
integration should verify the raw request body, deduplicate event IDs and
handle out-of-order delivery. [Razorpay webhook documentation](https://razorpay.com/docs/webhooks/validate-test)

## ADR-010 — Require explicit media provenance

Remove the default GitHub Pages video feed because the media repository does
not establish asset-level redistribution rights. Keep the library and anatomy
view usable and show “Video soon” when there is no approved exercise media
origin. The legacy OpenGym data and existing nutrition attribution still
require release review.


## ADR-011 — Isolate and pin the Vercel feature preview

The existing Vercel project assigns the same Turso and Redis variables to
Preview and Production. The feature preview uses a fresh deployment auth
secret and an instance-local SQLite database. Live provider values are
overridden at deployment scope. Hosted guest sessions did not survive
routing with this storage. Durable preview storage must be provisioned
separately. The app-specific Vercel config uses the committed npm lockfile
because the inferred pnpm installer failed in the hosted build.

## ADR-012 — Complete the five named feature paths

- Meal analysis asks the user to choose ingredients and quantities, calculates
  nutrients from the existing food catalog, and requires an explicit save.
  Cal AI and photo recognition conflict with the adopted no-AI architecture.
- Four original illustrated technique clips ship with the first library
  expansion. Each is an opt-in video with its own source diagram.
- The gym directory reserves three labeled sponsored positions on its first
  page of relevant results. Only unexpired live payments count. Organic
  results remain available independently of paid placement. The owner uses
  a 30-day, one-off Razorpay Payment Link. Signed webhooks or a server-side
  check activate the campaign once. Live keys and a live delivery test are
  prerequisites for collecting payments.
- 3D mode currently accepts self-contained, untextured GLB 2.0 files up to
  700 KiB. Owner upload returns the listing to staff review. A failed viewer
  leaves the booking and listing usable. Larger and textured assets need a
  separate storage pipeline. [Khronos GLB specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html)
- An invitation is accepted inside the client's own account. The trainer
  can assign dated exercise prescriptions per client. The client can start
  a prescription, copy it into the workout calendar or end the relationship.
  Calendar copies remain the client's own workout data.

- A verified gym with an owner-supplied pin can show its location on demand
  using the OpenStreetMap embed. Directions remain accessible as a link.
  [OpenStreetMap attribution and licensing](https://www.openstreetmap.org/copyright)

## v4 Chennai data and preview isolation

- Put the PDF transcription and reviewed geocodes in separate versioned
  data files. Seed the app's existing database additively. Store each public
  record independently of the operator marketplace. The preview's SQLite
  schema keeps real branch data, operator records, and demo content separate.
- Adopt the latest quality law for listing imagery. The seven directory
  illustrations are original isometric diagrams exported to WebP. Each of the
  eight demo gyms has a different palette and zone arrangement. An offline
  Playwright render pipeline exports five angles from the same scene used by
  the interactive viewer.
- The one-time OpenStreetMap lookup found locality centroids. Every published
  Tier R point is approximate. Leave four disputed or historic locations
  unpinned. Group co-located listings under one map marker with separate links.
- Preview compute keeps the existing isolated SQLite adapter unless a separate
  persistent integration is built. The project currently has no accessible
  Supabase credentials on this host. Record that dependency before migrations
  and keep live storage outside all browser fixtures.
- Resolve the v4 Demo tier as a gated catalogue for this increment. The eight
  fictional gym pages contain rendered tours and programme information. Demo
  commerce, scheduling, real staff links and review history remain open.
