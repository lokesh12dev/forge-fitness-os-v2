# Human-first local runbook

The athlete app lives in `app/` and the existing CRM lives in `crm/`.
This increment uses the existing athlete Drizzle SQLite/Turso database for
coaching and marketplace records so their authorization follows live
Better Auth identities.

## Setup and verification

From `app/`, run:

```sh
npm ci
npm run db:migrate
npm run db:seed
npm run dev
```

For Git checkouts, run `git config core.hooksPath .githooks` from the repository root to
enable the No-AI, copy and secret gates at commit time.

Use `FORGE_DATABASE_URL` for a separate local SQLite file, or
`TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` for a staged database. A production
process requires a random secret of at least 32 characters in
`BETTER_AUTH_SECRET`. Configure `BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL`
to the environment's actual HTTPS origin. Configure
`NEXT_PUBLIC_MEDIA_BASE_URL` only for a publisher-controlled HTTPS origin
with documented exercise media rights.

The generated migrations are additive. For an existing environment, back up
the SQLite database using its supported backup mechanism, rehearse the
migration and compare row counts on a copy, then apply the same migrations in
staging. Roll back code to the previous compatible release while preserving
the additive tables. Restore the backup to a separate database for
investigation if data recovery is required.

## Roles, chat and meals

1. The user creates a normal account at `/login`.
2. An operator verifies the person's work identity and grants the role with
   `npm run coaching -- role account@example.com TRAINER`.
3. Owners and admins enroll an authenticator at `/app/security`, then use
   `/business/login`. Trainer and nutritionist accounts land in
   `/business/inbox`.
4. After both parties agree to connect, the operator runs
   `npm run coaching -- assign client@example.com coach@example.com`.
   To end the relationship, use the same command with `revoke`.
5. The client opens the Chat icon. A coach can send a meal estimate by
   selecting a catalog item, portion and meal. The client can confirm it into
   Eat. Queued text automatically retries while the conversation is open.
   A queued message can remain on the device until sent or until the
   conversation is opened after the 24-hour expiry period.

## Gym owner and reviewer

An owner signs in at `/business/login` and submits a listing. A separately
provisioned admin checks the business evidence out of band before publishing.
The owner adds day-pass slots with capacity and India Standard Time.
Customers search at `/gyms`, reserve a slot, export it to their calendar,
and pay at the gym. Owners
check visitors in on the same business page from one hour before the visit.
Clients can review a gym once after a check-in.

## API reference

| Method and path | Behavior |
| --- | --- |
| POST `/api/business/auth/login` | Accepts email, password and optional TOTP. A valid password that needs the code returns `403` and `MFA_REQUIRED`. |
| GET `/api/chat/unread` | Returns the signed-in client's unread count. |
| GET `/api/chat/{id}` | Returns visible thread metadata and a recent page of messages. Use `before` to page backwards and `side=coach` for the business-authorized surface. |
| POST `/api/chat/{id}` | Accepts `send`, `read`, coach-only `meal`, or client-only `confirm-meal` operations. `send` and `meal` use UUID request keys. |
| GET `/api/gym-bookings/{id}/calendar` | Downloads an iCalendar entry for the signed-in member’s active reservation. |
| GET `/gyms`, `/gyms/{city}/{slug}` | Public directory and verified detail pages. |

Use preview storage scoped to the branch. For a disposable feature preview,
`FORGE_ISOLATED_PREVIEW=1` selects instance-local SQLite and rejects use in the
production environment. Use test details in that preview. A durable preview
requires a separately provisioned hosted database and migrations. [Vercel environments](https://vercel.com/docs/deployments/environments)

## Five-item follow-up

- Find the food estimator in **Eat → Add → Analyze a meal**. It uses chosen
  foods and weights. **Log meal** saves the estimate.
- Open **Train → Edit → Create workout for a date** to select up to four
  exercises and save sets, reps and rest. The existing logger records each set.
- Bench press, back squat, conventional deadlift and push-up have original
  illustrated MP4 demos in the exercise detail. Other movements use the configured
  licensed-media origin where available.
- Trainers open **Business inbox → Personal training** and invite an existing
  member by email. The member accepts from **Chat**. A trainer may then
  assign a date, exercise selection and notes. Members can start or add the
  workout to their calendar, and can end coaching access themselves.
- An owner can upload a self-contained untextured GLB under 700 KiB from
  **Gym listings → Upload 3D tour**. The admin previews it and publishes the
  listing. Visitors open **View 3D tour** and can orbit and zoom. Add latitude
  and longitude to show a map pin on the detail page.
- Configure `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and
  `RAZORPAY_WEBHOOK_SECRET` in the environment. In Razorpay, subscribe to
  `payment_link.paid` at `/api/gyms/promotions/webhook` with the matching
  secret. Test-mode payments are stored and identified as test campaigns.
  Configure a verified live merchant and confirm a complete live payment
  lifecycle before enabling paid promotion for customers.
