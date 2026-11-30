# Requirement trace

The acceptance percentage counts only full v4 PASS rows. Local browser results are labelled synthetic fixture or local production build.

| ID | Requirement | Status | Remaining proof or implementation |
|---|---|---|---|
| R-A1 | Separate /login and /business/login with distinct copy and branding | PASS | Separate login pages and cross-links in both themes and viewports. [Deployed Playwright](EVIDENCE/R-A1/playwright.txt) |
| R-A2 | Client sign-up, sign-in, sign-out, sign-out-everywhere, session | PARTIAL | Sign-up and local session revocation exist. Sign-out everywhere and persistent preview sessions are open. |
| R-A3 | Password reset and email verification end to end (sandbox email | NOT-BUILT | Password reset and email verification delivery are absent. |
| R-A4 | Magic link and email+password fully working; phone OTP, Google, Apple | PARTIAL | Credential login exists. Magic links, provider adapters and delivery proof are open. |
| R-A5 | Guest demo: isolated 24-hour workspace, labelled, cannot touch real | PARTIAL | Guest isolation covered locally. Preview storage and expiry evidence are open. |
| R-A6 | Roles CLIENT, TRAINER, NUTRITIONIST, STAFF, OWNER, ADMIN; a client | PARTIAL | Role distinctions exist. Full role matrix and both login directions need coverage. |
| R-A7 | Owner/admin TOTP MFA enforced server-side; URL/API bypass attempts | PARTIAL | Server-side owner and admin TOTP covered with local accounts. Deployed test pending. |
| R-A8 | Generated route x role matrix with 200/401/403 expectations | NOT-BUILT | Route inventory exists. Expected and actual response matrix is unbuilt. |
| R-A9 | Data isolation: client A cannot read client B's workouts, food, photos, | PARTIAL | Local coaching and booking isolation exist. Supabase RLS and full resource matrix are open. |
| R-A10 | Rate limiting and lockout backoff on login/OTP/reset; breached-password | PARTIAL | Auth throttling and cookies exist. Breached-password check and device management are open. |
| R-A11 | Business verification: owner submits registration/GST/phone/location | PARTIAL | Admin listing review exists. Registration, GST and proof workflow are open. |
| R-A12 | Audit log of sensitive actions (role changes, verification, refunds, | NOT-BUILT | Complete sensitive-action audit and admin history are absent. |
| D-C1 | Inbox and thread screens; thread types client-trainer, | PARTIAL | Client and coach threads exist. Gym and staff-group journeys are open. |
| D-C2 | Realtime delivery between two separate browser sessions in under 2 | NOT-BUILT | Supabase Realtime adapter is absent. Local delivery uses the existing transport. |
| D-C3 | REPLAY CORRECTNESS: server-assigned per-thread sequence number plus | PARTIAL | Replay and idempotency exist for text. Full transcript, media and round-trip import are open. |
| D-C4 | Text, emoji, image, video, voice note (record, waveform, playback speed | PARTIAL | Text exists. Attachments, reactions, edits, search, mute and other media functions are open. |
| D-C5 | Sent/delivered/read receipts correct across two contexts; typing | PARTIAL | Local text queue exists. Receipts, typing, last seen and signed media lifecycle are open. |
| D-C6 | SCRIPTED DEMO: a clearly labelled "Scripted demo" plays a pre-written, | NOT-BUILT | Scripted demo conversation is absent. |
| D-C7 | The 7 structured cards, each created by a coach and actioned by the | PARTIAL | Meal and workout workflows exist. All seven card actions need coverage. |
| D-C8 | Coach Desk: unified inbox sorted by needs-reply; filters (unread, meals | PARTIAL | Coach inbox exists. Filters, private notes, variables and reply metrics are open. |
| D-C9 | Block and report; reports reach an admin moderation queue; admin thread | NOT-BUILT | Moderation queues and audited admin thread access are absent. |
| D-C10 | Web push (sandbox if keys missing) and unread badge accuracy; spam and | PARTIAL | Existing send limits are partial. Push, attachment scanning and full badge proof are open. |
| D-MAP1 | Leaflet/OSM map with a pin for every Tier R and Tier D record that has | PARTIAL | Leaflet and both tiers available in Demo mode. Complete deployed interaction matrix is open. |
| D-MAP2 | <MapAttribution> on every map view; test fails if missing | PARTIAL | Attribution mounted across marketplace maps. Final deployed proof and negative check are open. |
| D-MAP3 | Coordinate Directions links and locality filter (Thoraipakkam, | PARTIAL | Coordinate directions and locality form exist. Full deployed filter walkthrough is open. |
| D-MAP4 | Offline/blocked tiles degrade cleanly | PASS | Blocked map tiles and denied location preserve the list and attribution. [Deployed failure injection](EVIDENCE/D-MAP4/playwright.txt) |
| D-MAP5 | Claim/Suggest flow into the ADMIN queue, no auto-approval | PARTIAL | Claim and suggestion forms insert pending rows. Deployed admin workflow requires durable storage. |
| D-MAP6 | Terms of Use and Privacy Policy (DRAFT, "requires legal review") | PARTIAL | Terms and privacy drafts are linked. Deployed settings and legal review are open. |
| D-DIR1 | All 28 Tier R records seeded and rendered exactly per 4.5, with source | PASS | 28 live directory records checked against the source and captured. [Deployed Playwright](EVIDENCE/D-DIR1/playwright.txt) |
| D-DIR2 | Tier R pages contain no booking, plan, sponsor, FORGE review, FORGE | PASS | All 28 live listings exclude integrated marketplace controls. [Deployed Playwright](EVIDENCE/D-DIR2/playwright.txt) |
| D-DIR3 | scripts/geocode-directory.mjs and scripts/verify-map.mjs: coordinates | PASS | 24 sourced approximate points and four unconfirmed records. [Source checks and deployed Playwright](EVIDENCE/D-DIR3/source-validation.txt) |
| D-M1 | Search by name/locality/near me; filters price, rating (Tier D), | PARTIAL | Search, locality, near me, type, price, open now and tour filters exist. Rating, amenity and distance radius are open. |
| D-M2 | Tier D detail tabs Overview, Plans, Reviews, Staff; owned generated | PARTIAL | Demo overview, plans, staff and owned gallery exist. Reviews, structured data and sitemap are open. |
| D-M3 | Pricing versioned (old bookings keep old price); full price (plan + | PARTIAL | Demo totals are published. Versioned pricing, itemised taxes and checkout equality are open. |
| D-M4 | Ambience tags and crowd-by-hour from owner input plus verified-member | PARTIAL | Demo ambience and three sample crowd times are shown. Owner edits, member feedback and hourly data are open. |
| D-M5 | FORGE reviews: only from verified booking/check-in; one per member per | PARTIAL | Operator check-in reviews exist. Tier D review journey, category ratings, votes, replies and reports are open. |
| D-M6 | Ranking (Tier D only), using the FORGE-owned rating | PARTIAL | Existing operator ranking uses verified spend. The Tier D weighted formula and score vectors are open. |
| D-M7 | "Sponsored" on every boosted Tier D gym in list, map, search and detail | PARTIAL | Existing paid operator list labels exist. All Tier D promotion placements and ranking explanations are open. |
| D-M8 | Bookings (trial, day pass, membership, class, trainer session): capacity | PARTIAL | Operator reservations, cancellation and .ics exist. Tier D commerce, QR scanning and recovery cases are open. |
| D-M9 | Staff/trainer cards with Message (opens a real thread) and Book 1:1 | PARTIAL | Tier D staff profiles exist. Staff-to-thread and Book 1:1 paths are open. |
| D-M10 | Owner portal: listing editor (draft/preview/publish), asset manager, | PARTIAL | Existing draft and review surfaces exist. Tier D owner asset, schedule, billing and analytics flows are open. |
| D-M11 | Payments: sandbox adapter labelled "Demo payment — no money moves", | PARTIAL | Signature and replay fixture verification exist. Sandbox checkout, provider keys, refunds and reconciliation are open. |
| D-3D1 | Every Tier D gym has an interactive @react-three/fiber scene generated | PARTIAL | Eight instanced layouts with original renders exist. Full deployed human-style review is open. |
| D-3D2 | Orbit/zoom by mouse and touch, keyboard operable (arrows, +/-), "Reset | PARTIAL | Local camera controls, six zones and reset are covered for one gym. Each deployed gym needs review. |
| D-3D3 | Lazy-loaded only when the 3D tab opens; WebGL detection with fallback | PARTIAL | Lazy load, asset budgets, lost-context handler and still fallback exist. 60/30 fps and full deployed evidence are open. |
| D-3D4 | Owner upload for GLB (Draco/Meshopt) and 360 panorama with format and | PARTIAL | Rights-checked GLB uploads exist. Private Storage, panoramas, compression and real rights-cleared scans are open. |
| D-F1 | Workout builder for a date (exercises, sets, reps, weight, effort, rest, | PARTIAL | Dated workouts and local logging exist. All builder controls, offline durability and PR evidence are open. |
| D-F2 | Exercise library from Free Exercise DB (verify licence; keep LICENSE and | PARTIAL | Existing catalogue and four original clips exist. Source commit/licence audit, exact counts and full fallback coverage are open. |
| D-F3 | Human form review: client uploads a set clip (private), coach reviews | NOT-BUILT | Private form clip upload and coach timestamped review are absent. |
| D-F4 | Eat: manual logging with Indian portion units (katori, roti, ladle) with | PARTIAL | Manual meals and human confirmation exist. IFCT approval, private photo workflow and full portion audit are open. |
| D-F5 | Progress: metrics, measurements, private photos (signed URLs; test an | PARTIAL | Progress UI and exports exist. Private photos, signed access, deletion and full metric proof are open. |
| D-F6 | 1:1 training: request/accept (gym page, marketplace, invite link) with | PARTIAL | 1:1 invitation, workout assignment and revoke exist. Consented intake, packs, timeline and red-flag flow are open. |
| D-Q1 | Design gate passes on every screen (PART 6) | PARTIAL | Scoped local axe and responsive checks exist. Full product design ledger is open. |
| D-Q2 | Lighthouse on the deployed preview for key pages: Performance >= 90, | NOT-BUILT | Deployed Lighthouse thresholds and screen-reader audit are unproven. |
| D-Q3 | Consumer protection (India dark patterns, 13 practices): docs/compliance/ | PARTIAL | Some pricing, sponsorship and cancellation tests exist. The 13-practice audit is open. |
| D-Q4 | Privacy (DPDP-ready): notice, consent ledger, grievance contact in-app, | PARTIAL | Draft privacy and official dates are documented. Grievance, retention, rights and minors enforcement are open. |
| D-Q5 | Security: Zod validation on all inputs; parameterised queries; headers | PARTIAL | Existing permissions, validators and secret scan cover some paths. Full CSP, storage and audit gates are open. |
| D-Q6 | Coverage >= 80% on business logic; k6 load tests on chat send, search, | NOT-BUILT | Coverage and isolated k6 thresholds are unproven. |
| D-Q7 | Playwright e2e covers ALL: sign-up and both logins; guest demo; log a | PARTIAL | Existing local journey suite plus new marketplace scenarios. Full v4 deployed suite is open. |
| D-Q8 | Loading, empty, error and offline states for every feature with | PARTIAL | Existing PWA and chat queue plus map fallback. Full route states and offline workout tests are open. |
| D-Q9 | i18n scaffold (English complete; Hindi and Tamil catalogues present), | PARTIAL | Existing localized labels and units. Catalogue completeness for English, Hindi and Tamil is unproven. |
| D-Q10 | Optional WhatsApp Cloud API reminders (session, payment due, booking | NOT-BUILT | Opt-in Cloud API reminders and sandbox transport are absent. |
