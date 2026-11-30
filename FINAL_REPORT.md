# FORGE Fitness OS v4 acceptance report

30 November 2026 · Feature preview · Application build `f543d90`

**5 of 62 requirements PASS (8.1%).** No page has passed the complete v4
page ledger. The feature preview is protected. No production deployment was made.

[Open the protected feature preview](https://forge-fitness-os-v2-5sj5-k7labsfsl-lokesh-online.vercel.app/gyms)

| Area | Verified evidence |
|---|---|
| Sign-in | Separate client and business screens and their links at 390×844 and 1440×900 in light and dark. |
| Chennai directory | 28 sourced records rendered on the deployed preview. Verified field labels, dates, phone actions, price exclusions and no integrated marketplace controls. |
| Map | 24 approximate Nominatim points and four unconfirmed records. Deployed browser verified search, a clickable pin, attribution, and navigation with tiles blocked and location denied. |
| Eight demo gyms | 40 original stills in 80 WebP files and eight scene configurations. Deployed browser walked all galleries and selected plan and staff views. One 3D walkthrough exercised six zones, the keyboard, reset and disabled-WebGL stills. |
| Browser suite | 14 scoped deployed Chromium cases passed and produced 49 screenshots. A separate fresh clone passed 23 local Chromium cases, 267 app unit tests, and 104 contrast checks. |

[Requirement trace including every non-PASS item](TRACE.md) · [Page ledger](docs/PAGE_LEDGER.md) · [Browser evidence](EVIDENCE/README.md) · [Acceptance walkthrough](ACCEPTANCE.md)

## Open deliverables

- The app still runs SQLite in Preview. Supabase credentials were unavailable to
  the local CLI. PostgreSQL migration, RLS, signed storage, persistent preview
  sessions, realtime chat and a complete role matrix remain open.
- Paid demo bookings, QR staff flow, verified demo reviews, connected staff
  actions and the capped promotion model remain open. Existing operator flows
  are separate and were exercised with isolated local fixture accounts.
- The complete exercise licence and media audit, IFCT authorisation and
  portion audit, private photo and form review, all seven chat cards, and
  scoped personal-training intake and packs remain open.
- The scenes are illustrative cutaways. Full visual review per angle and
  handset and desktop FPS traces are open. The full deployed accessibility,
  interactions, loading/empty/error/offline states, Lighthouse, load testing
  and post-launch improvement cycles are open.
- No scripted conversation or shared full-role demo account set is
  provisioned. The local verifier generates isolated accounts when needed.
- The app runtime dependency audit reported four moderate entries through the
  Drizzle migration tooling and its esbuild chain. Audit recorded zero high
  and zero critical entries in that run.

[Owner actions and exact credential steps](HUMAN_TODO.md)
