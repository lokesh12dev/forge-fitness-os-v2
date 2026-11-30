# Owner actions

## Written permission for IFCT

1. Request commercial redistribution and derived-recipe permission for IFCT
   2017 from nin@ap.nic.in and ifct2017@gmail.com.
2. Specify which source columns, recipe outputs, formats and storage locations
   FORGE will use. Retain the written licence and attribution terms privately.
3. Confirm what may be used with the reviewer and a named nutritionist before
   opening the production catalogue. The interim path is manual meal logging
   and human coaching. IFCT commercial rights remain unverified.

## Supabase access for v4

1. Authorize the local CLI using `npx supabase login` and select project
   `ysucthlynhbxrpyaiphv`. Confirm the free project is active. If paused, restore
   it in the dashboard.
2. Put the project URL, public anon/publishable key, server-only service-role
   key and the database connection string in a git-ignored env file. Use the
   Session pooler or direct connection for inspection and `pg_dump`, and the
   Transaction pooler for Vercel runtime. Save secrets in Vercel Preview only.
3. Before applying any change, inventory the project's schemas, auth user
   count, and Storage bucket names and counts. Save a schema dump and row counts
   under git-ignored `.forge-private/backups/`. Keep existing data untouched.
4. Finish the application cutover and test reversible migrations and RLS on the
   dedicated FORGE schema, then seed only the isolated Demo environment. The
   existing PostgreSQL types do not constitute a deployed Supabase migration.
5. Supply a preview-only automation access method if the signed-in browser
   cannot open the feature preview. Leave project deployment protection on.

## Listing and policy approvals

1. Supply the verified branch URLs that may be linked in the directory. Confirm
   Leo Fitness and Aalmighty addresses, the occupant at the historic Fitness
   One address, F45 status and each flagged operating schedule. Provide rights
   for real photos, trainer videos, GLB or 360 assets before publication.
2. Provide the business grievance contact, entity details, retention schedule
   and written counsel review for privacy, consumer terms, ad disclosures,
   refunds and coach conduct. The accessible policy drafts are for review.
3. Supply optional Razorpay test key ID, test secret and webhook secret in the
   preview environment only. Confirm the demo-to-real pricing and refund
   policy before any monetary checkout.
4. Supply optional Google Maps and Places keys only if Google-backed attributed
   content is required. The default marketplace loads OpenStreetMap.
5. Select email, web push and optional WhatsApp delivery credentials only when
   the corresponding opt-in and service flows are ready for isolated testing.

## Earlier launch checklist

## Account access and deployment

1. Configure distinct Vercel Preview and Production credentials. The existing
   project assigns the same Turso variables to both environments. The feature
   preview uses isolated temporary SQLite storage. For a durable integration
   preview, provision staging storage separately from live member data.
2. Provision isolated staging storage and production PostgreSQL with PostGIS.
   The current slice runs on SQLite/Turso. A live authentication and data
   cutover still needs implementation and rehearsal before production.
3. Configure a 32+ character random `BETTER_AUTH_SECRET` and the HTTPS app
   origin in `BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL` per environment.
   Keep the authenticator encryption secret stable across deployments.
4. Verify the initial trainer, nutritionist, owner and admin accounts out of
   band. Enroll authenticators on owner and admin accounts, then use the
   provisioning commands in the runbook.

## Media, data, and legal approvals

1. Provide proof of commercial redistribution rights and a content manifest
   for each exercise clip, caption and image. Confirm the exercise catalog
   and nutrition source licenses. The default exercise-video feed is disabled
   until an approved origin can be configured.
2. Supply private storage and a video provider for meal photos and form
   clips, with retention policies and a scanning service. The shared video
   review, 360 panoramas and the approved clip pipeline still require
   implementation. Owners can now upload their rights-cleared GLB tours.
3. Obtain legal review for DPDP, minors, grievance handling, terms, refunds,
   staff information, and advertising disclosure. Publish the approved
   policies and grievance contact before admitting real members.

## Integrations and release checks

1. Provide Razorpay merchant credentials and a webhook secret to enable paid
   promotions. Confirm INR pricing, GST invoicing, refund
   policies and campaign approval roles with the business. Day passes are reserved online and paid onsite. Recurring billing and online day-pass payments remain separate work.
2. Provision approved map data and tile credentials for embedded discovery.
   Select providers for realtime chat, email, web push, queue processing,
   storage and operational telemetry. Keep service credentials scoped to each
   environment.
3. Approve WhatsApp utility templates and opt-in language before developing
   automated reminders. Assign the messaging number and credentials to the
   isolated environment first. The current slice provides click-to-chat only.
4. Complete the remaining implementation and exercise the full acceptance
   suite on the staging environment before using the production domain.
