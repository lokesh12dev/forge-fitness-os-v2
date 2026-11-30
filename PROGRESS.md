# Verification Progress Log (`PROGRESS.md`)

## Phase 0 — Baseline Audit & Foundation (2026-11-30)

- `curl -sSI https://forge-fitness-os-v2-5sj5.vercel.app/login` -> `HTTP/2 200`; `og:image` fixed in `app/src/app/layout.tsx` to prefer `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL`.
- `node scripts/check-no-ai.mjs` -> **PASS** (0 AI/ML dependencies, imports, or hostnames).
- `node scripts/check-secrets.mjs` -> **PASS**.
- `cd app && npm run db:migrate && npm run db:seed && npm run typecheck && npm run lint && npm test && npm run build` -> **PASS** (19 test files, 267 tests passed; Next.js build succeeded).
- `cd crm && npx next typegen && npm run typecheck && npm run lint && npm test && npm run build` -> **PASS** (5 test files, 28 tests passed; Next.js build succeeded).
## Phase 1 — Design System & Client Restyle (2026-11-30)

- `node scripts/check-copy.mjs` -> **PASS**.
- `npx --prefix app vitest run packages/ui/src/contrast.test.ts` -> **PASS** (2 tests).
- `cd app && npm run test:contrast` -> **PASS** (104/104 token pairs, 0 failures).
- `cd app && npm run typecheck && npm test && npm run build` -> **PASS** (19 test files, 267 tests passed; Next.js build succeeded).

## Human-first workspace increment — 30 November 2026

| Verification | Observed result |
| --- | --- |
| `cd app && FORGE_CAPTURE_DESIGN=1 bash scripts/verify-human-first.sh --all` | SQLite migration and seed, production build, 262 unit tests, and 9 Chromium tests passed. App ESLint reported zero errors and legacy warnings. |
| `npm exec --prefix app -- vitest run packages/auth/src/auth.test.ts packages/ui/src/contrast.test.ts` | 8 shared-package tests passed. |
| `cd crm && npx prisma generate && npx next typegen && npm run typecheck && npm run lint && npm test && npm run build` | Passed. 28 CRM tests passed. ESLint reported zero errors and one warning. |
| Clean detached checkout of `7fb1fd5` | `npm ci` passed in each package directory. Athlete migration, seed, type generation, typecheck and production build passed. CRM typecheck and 28 tests passed. |
| Upgrade rehearsal | A migration-0000 fixture with one existing user was backed up and upgraded with `npm run db:migrate`. One user and four migration entries remained. SQLite integrity and foreign-key checks passed. A PostgreSQL cutover was not exercised. |
| `node scripts/check-no-ai.mjs`, `node scripts/check-copy.mjs`, `node scripts/check-secrets.mjs`, `git diff --check` | Passed. The three project gates also ran through the repository pre-commit hook. |
| Contrast and axe | 104 token pairs passed. The selected browser flows had zero critical or serious axe violations. The design system test covered 200% text and keyboard interaction. |

The feature browser test exercised separate accounts, invalid passwords and
TOTP, unauthorized threads and calendar access, role changes, revoked
assignments, queued and replayed message delivery, explicit meal
confirmation, admin publication, booking capacity, owner check-in, reviews,
and starting the intended saved-day workout. The `docs/design/` captures
show five screens in both themes at 390×844 and 1440×900.

Branch-level security, media, privacy, live payment, load and performance
acceptance for the full brief is still open.

### Lighthouse 13.6.0

Local production build, Chromium mobile simulation. The reproducible
command used `npm exec --yes --package=lighthouse -- lighthouse URL
--only-categories=performance,accessibility,best-practices,seo
--output=json`.

| Route | Performance | Accessibility | Best Practices | SEO | LCP | CLS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `/login` | 100 | 100 | 100 | 100 | 0.91 s | 0 |
| `/business/login` | 100 | 100 | 100 | 100 | 0.91 s | 0 |
| `/gyms` | 100 | 100 | 100 | 100 | 0.91 s | 0 |

The first run overlapped browser tests and scored 62 on login performance
and 97 on gym discovery. The table is a later standalone run against the
clean build. These are local lab scores for public routes. Real-device INP,
authenticated pages and production traffic remain unmeasured.

### Protected Vercel preview and dependency audit

- `vercel inspect` reported **Ready** for feature commit `d091b2d` after the
  app-specific Vercel configuration pinned the npm install command.
- Chrome verified `/login`, `/business/login`, `/gyms`, and `/api/health`
  through the existing Vercel session. The health route returned
  `{"ok":true,"db":"sqlite","tablesReady":true}`. A call to the guest demonstration
  route returned to sign-in. The deploy uses instance-local storage.
  [Protected feature preview](https://forge-fitness-os-v2-5sj5-riykf40zs-lokesh-online.vercel.app/login)
- `cd app && bash scripts/verify-human-first.sh` from the detached clean
  checkout passed the full feature browser journey against local SQLite.
- `npm audit --omit=dev` reported four moderate entries in the athlete
  Drizzle tooling dependency chain and four high entries in the CRM Prisma
  dependency chain. npm offered major dependency changes. Those upgrades
  and their compatibility checks remain open.

## Five-item acceptance follow-up — 30 November 2026

The expanded local journey covers distinct client and business sessions,
trainer sign-in, owner and admin authenticator checks, manual and coach meal
confirmation, date-specific custom workouts, logged sets, and gym discovery
through a checked-in visitor review. It also exercises trainer invitations
and client acceptance, individualized prescriptions, calendar adoption,
and access revocation. Marketplace cases cover GLB upload and review,
interactive rotation, owner-supplied map pins, price/tour filtering, verified-spend ranking, and
rejection of test and expired campaigns from sponsored results.

The payment integration uses Razorpay hosted Payment Links and verifies
successful events against the expected provider ID, campaign reference,
currency and amount. Local tests use signed fixtures and do not use external
checkout. A live merchant account and credentials are required for live
activation. [Razorpay payment link events](https://razorpay.com/docs/webhooks/payment-links)

- `cd app && FORGE_E2E_PORT=3103 FORGE_CAPTURE_DESIGN=1 bash scripts/verify-human-first.sh --all`
  passed on the final build. 267 athlete unit tests, 9 Playwright tests and
  104 contrast pairs passed. ESLint reported zero errors and 77 legacy
  warnings. Next.js production build and type checking passed.
- The expanded Chromium run played the original bench press video from
  Exercise Library, confirmed signed webhook replay idempotency, observed
  sponsored ordering, and rotated the published 3D model. Local preview
  smoke checks separately verified client password sign-in and business
  route isolation, the live OpenStreetMap embed mounting, and interactive
  3D on the sample listing.
- The No-AI, copy and secret gates passed. Browser sign-in and payments used
  synthetic accounts and local payment fixtures.

## v4 Chennai marketplace

- Application preview `f543d90` is live as a protected Vercel Preview.
- Nine marketplace scenarios and five sign-in/image scenarios passed in
  Chromium against that deployment. Evidence is indexed in
  [EVIDENCE/README.md](EVIDENCE/README.md).
- The initial local browser pass exposed a correlated SQL expression and a
  map marker accessibility issue. Both were corrected. An additional test
  pass corrected route-transition timing and intrinsic-image-size assertions.
- The Vercel CLI automatically provisioned a project automation credential.
  Revoked the credential after the deployed checks. The credential count
  returned to zero and Vercel authentication remained enabled.
- Full v4 trace and page ledger remain open. See [STATE.md](STATE.md).
