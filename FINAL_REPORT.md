# FORGE Fitness OS release report

30 November 2026 · Human-first workspace increment

The active codebase is `forge-fitness-os/`. The two attachments are identical.
This increment advances the human-first specification while retaining the
live athlete datastore and separate CRM. Production launch and the full
master brief remain open.

[Open the protected Vercel feature preview](https://forge-fitness-os-v2-5sj5-riykf40zs-lokesh-online.vercel.app/login)

The preview deploys feature commit `d091b2d` with deployment-scoped secrets
and temporary SQLite. Chrome verified both sign-in screens, the gym
directory and initialized SQLite. The guest demo returned to sign-in in
the hosted preview. The authenticated workflows were verified locally on a
shared SQLite file. A durable integration preview requires separate storage.

## Delivered

| Area | Working scope |
| --- | --- |
| Sign-in | Client email/password and isolated guest demo. Business credentials checked by Better Auth. Server-provisioned roles and authenticator MFA for owners and admins. |
| Coaching | Operator-assigned trainer or nutritionist conversations. Participant access checks, revocation, text retries, read receipts and an unread badge. |
| Food | Manual catalog logging and coach-selected portions with calculated nutrients. A meal estimate enters the client's log only after confirmation. |
| Training | Choose a date and set a workout or rest override. Today and Train start the same scheduled routine they display. The existing workout logger remains in use. |
| Marketplace | Owner-submitted listings with independent admin publishing, searchable detail pages, prices, ambience, staff text, directions and optional WhatsApp contact. |
| Visits | Capacity-checked day-pass bookings, cancellation, calendar download, owner check-in and one review per verified member per gym. Payment is onsite. |
| Claims and media | Removed the simulated meal scanner and the UI that reported video delivery without uploading. Exercise videos require a configured HTTPS origin with cleared media. |

## Evidence

See [PROGRESS.md](PROGRESS.md) for exact verification commands and results.
See the design captures for [coaching](docs/design/coaching-390-dark.png),
[gym detail](docs/design/gym-detail-390-dark.png), and
[workout planning](docs/design/train-plan-390-dark.png).

The browser workflow uses separate real accounts in an isolated local
database. It exercises invalid credentials, TOTP, unauthorized access,
revocation, offline text delivery, replay, meal confirmation, owner
submission, separate admin publishing, day-pass reservation, calendar
access, check-in, reviews and launching a saved-day workout.

## Remaining work

- Migrate active identities and records to unified PostgreSQL/PostGIS and
  complete the production auth, logging and moderation controls.
- Implement first-class client consent, trainer onboarding and 1:1 plans,
  private meal-photo and form-video review, richer chat and push delivery.
- Implement map search and filters, 3D/360 media, sponsored placement,
  online payments, GST invoices, owner analytics, QR visit check-in, and
  the approved WhatsApp reminder integration.
- Establish exercise and nutrition data provenance, complete the media
  pipeline, and finish the legal and production acceptance gates.
- Provision a durable Vercel integration preview after the remaining release
  gates pass. Resolve the dependency-audit findings before production.

The [runbook](docs/human-first-runbook.md) covers local setup, role
provisioning, operations and API behavior. [HUMAN_TODO.md](HUMAN_TODO.md)
orders the account, asset and legal work for launch.
