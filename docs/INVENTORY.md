# Repository inventory

Baseline commit `511075e`. The active feature branch adds the Chennai marketplace. Routes below are generated from the working tree.

Node v26.13.0. pnpm 10.33.0. Routes 89, including 27 API entries. See [page ledger](PAGE_LEDGER.md).

## Storage

- Athlete SQLite/Drizzle (52) · account, ai_apply_tokens, ai_conversations, ai_goals, ai_plan_versions, ai_plans, ai_usage, body_metrics, business_accounts, business_sessions, challenges, checkins, coach_memory, coach_messages, coaching_invites, coaching_messages, coaching_threads, coaching_workouts, demo_gym_directory, directory_requests, exercises, follows, form_check_sessions, gym_directory, gym_listings, gym_promotions, gym_reviews, gym_tours, gym_visit_slots, gym_visits, gyms, macro_targets, nutrition_logs, personal_records, post_comments, post_likes, posts, routine_days, routine_exercises, routines, runtime_kv, session, sync_proposals, two_factor, user_challenges, user_schedule_states, users, verification, water_logs, workout_exercises, workout_sets, workouts
- Unwired PostgreSQL/Drizzle definitions (16) · audit_logs, bookings, canned_replies, client_profiles, consent_records, gym_staff, gyms, messages, pricing_plans, reviews, sessions, thread_members, threads, trainer_client_links, trainer_profiles, users
- CRM Prisma (69) · AccessDevice, AdSpendCampaign, AiAssistantLog, ApiKey, AuditLog, AutomationRule, AutomationRun, AutopayMandate, Branch, BranchHoliday, BroadcastCampaign, CashReconciliation, CheckIn, ClassBooking, ClassSession, ClassType, CommunicationLog, ConsentRecord, CreditNoteRefund, CustomFieldDefinition, DataExportDeletionJob, DunningAttempt, EquipmentAsset, Expense, GiftCardVoucher, InboxMessage, InboxThread, InventoryItem, Invoice, InvoiceLineItem, Lead, LeadTask, LockerUnit, LoyaltyAccount, LoyaltyLedger, Member, MemberDocument, MemberFeedbackNps, MemberGroup, MemberMeasurement, MemberNote, MemberPlanAssignment, Membership, MembershipFreeze, MessageTemplate, MigrationImportJob, OrgMembership, Organization, OtpChallenge, OutboundWebhookDelivery, Payment, Plan, PlanAddon, PosSale, PromoCode, PtSession, PurchaseOrder, ReferralReward, SavedView, ScheduledReport, Session, StaffShift, StaffTask, TrainerProfile, User, WaiverTemplate, WebhookEvent, WebhookSubscription, WorkoutDietTemplate

## Package surfaces

### app

- Scripts · dev, build, start, lint, lint:tokens, test:contrast, db:generate, db:migrate, db:push, db:seed, db:reset, test, test:watch, test:e2e, typecheck, coaching
- Dependencies · @libsql/client ^0.18.0, @react-three/fiber ^9.8.2, @upstash/ratelimit ^2.2.3, @upstash/redis ^1.41.1, better-auth ^1.7.28, better-sqlite3 ^13.2.0, clsx ^2.1.1, drizzle-orm ^0.45.4, leaflet ^1.9.4, lucide-react ^1.80.0, motion ^14.14.0, next ^16.4.6, qrcode ^1.5.4, react ^19.3.1, react-dom ^19.3.1, tailwind-merge ^3.3.1, three 0.187.0, zod ^4.1.12
- Environment names · FORGE_DATABASE_URL, TURSO_DATABASE_URL, TURSO_AUTH_TOKEN, BETTER_AUTH_SECRET, BETTER_AUTH_URL, NEXT_PUBLIC_APP_URL, NEXT_PUBLIC_CRM_URL, UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN, NEXT_PUBLIC_MEDIA_BASE_URL, BLOB_READ_WRITE_TOKEN, S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, GYM_PASS_SECRET, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET, STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, ABLY_API_KEY, RESEND_API_KEY, NEXT_PUBLIC_MAP_STYLE_URL, SENTRY_DSN, NEXT_PUBLIC_POSTHOG_KEY, FEATURE_WHATSAPP_REMINDERS, WHATSAPP_CLOUD_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_APP_SECRET, DEMO_MODE, NEXT_PUBLIC_OSM_TILE_URL, SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, NEXT_PUBLIC_MEDIA_BASE_URL, GEOAPIFY_API_KEY, GOOGLE_MAPS_BROWSER_KEY, GOOGLE_PLACES_SERVER_KEY, DEMO_OVERLAY_PLACE_IDS

### crm

- Scripts · dev, build, start, lint, typecheck, test, test:watch, db:generate, db:migrate, db:migrate:dry, db:push, db:seed, worker
- Dependencies · @prisma/client ^6.18.0, bullmq ^5.63.0, clsx ^2.1.1, ioredis ^5.8.2, lucide-react ^1.80.0, next ^16.4.6, qrcode ^1.5.4, react ^19.3.1, react-dom ^19.3.1, tailwind-merge ^3.3.1, zod ^4.1.12
- Environment names · DATABASE_URL, REDIS_URL, AUTH_SECRET, ENCRYPTION_KEY, NEXT_PUBLIC_APP_URL, NEXT_PUBLIC_CONSUMER_APP_URL, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET, STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, WHATSAPP_CLOUD_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_APP_SECRET, SMS_API_KEY, RESEND_API_KEY, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, SENTRY_DSN
