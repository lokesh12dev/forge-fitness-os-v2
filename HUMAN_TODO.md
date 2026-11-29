# Human Action Checklist (`HUMAN_TODO.md`)

Items below require human credentials, legal review, or licensed media assets. All features work locally/in preview behind sandbox/test adapters until these are supplied.

## 1. Production Environment & Secrets
- [ ] **PostgreSQL + PostGIS:** Provision Neon or Supabase Postgres with `postgis` extension enabled; set `DATABASE_URL` in Vercel.
- [ ] **Auth Secret:** Generate a 32+ byte random secret (`openssl rand -hex 32`) and set `BETTER_AUTH_SECRET` in Vercel (required in production; fallback is blocked).
- [ ] **App URLs:** Set `NEXT_PUBLIC_APP_URL` and `BETTER_AUTH_URL` to the production domain.
- [ ] **Redis (Upstash):** Provision Upstash Redis for distributed rate limiting and queues; set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.

## 2. External Service Credentials (Sandbox active when omitted)
- [ ] **Payments (Razorpay / Stripe):** Add `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` (and optional `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`).
- [ ] **Storage / CDN (Cloudflare R2 or S3):** Set `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` for signed-URL uploads (chat media, form clips, progress photos, 3D GLB assets).
- [ ] **Video Transcoding (Mux or Cloudflare Stream):** Set `VIDEO_PROVIDER_KEY` / `VIDEO_PROVIDER_SECRET` for HLS transcoding of exercise demos and form clips.
- [ ] **Realtime (Ably or Pusher):** Set `ABLY_API_KEY` (or Pusher keys) for production multi-instance realtime chat.
- [ ] **Email / SMS / Push:** Set `RESEND_API_KEY` (email magic links & reminders), `NEXT_PUBLIC_VAPID_PUBLIC_KEY` & `VAPID_PRIVATE_KEY` (Web Push).
- [ ] **OAuth (Google / Apple):** Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `APPLE_CLIENT_ID`, `APPLE_CLIENT_SECRET`.
- [ ] **Maps Tiles (Optional):** Set `NEXT_PUBLIC_MAP_STYLE_URL` (e.g., MapTiler free/paid key) for production map tiles.
- [ ] **Observability:** Set `SENTRY_DSN` and `NEXT_PUBLIC_POSTHOG_KEY`.
- [ ] **WhatsApp Business Cloud API (Flag-gated, OFF by default):** Set `WHATSAPP_CLOUD_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`, and submit Meta-approved utility templates before enabling `FEATURE_WHATSAPP_REMINDERS=true`.

## 3. Content & Media Assets
- [ ] **Licensed Exercise Demo Videos:** Upload owned/licensed exercise demo MP4/HLS videos via the Admin Video Pipeline (`/business/admin/exercises`). Exercises without licensed video currently display `"Video soon"`.
- [ ] **Gym 3D Tours (`.glb` / 360° panoramas):** Gym owners upload their own GLB/360 assets via the Owner Portal. A dev-only procedural sample scene is shipped for testing.

## 4. Legal & Compliance Review
- [ ] **Privacy Policy, Terms, Refund Policy, Ad-Disclosure, Coach Code of Conduct:** Drafts in `apps/web` / `/legal/*` are marked `"DRAFT — requires legal review"`. Have counsel review before launch.
- [ ] **India DPDP Act 2023 & DPDP Rules 2025:** Verify compliance dates (consent manager Nov 2026, full rules May 2027), Grievance Officer details, and minor/parental-consent policy with legal counsel (`docs/compliance/dpdp.md`).
- [ ] **AGPL-3.0 Data Audit:** Confirm removal/non-use of `opengym-full-catalog.json` (AGPL-3.0) in commercial builds; MIT `exercisedb-catalog.json` is used instead.
