# Launch checklist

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
