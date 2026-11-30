# Execution state

- Branch: `feat/phase-3-chat`. Integration branch remains at Phase 2.
- Current checkpoint: the five-item follow-up passed all local acceptance
  checks. The protected Vercel feature preview still uses the earlier build.
- Implemented: business credentials and TOTP enforcement, private coaching
  text and meal confirmation, per-date workout planning, verified gym
  discovery and pay-at-gym booking with check-in and reviews.
- Five-item follow-up: ingredient-based meal analysis, four original MP4
  demos, direct dated workout creation, GLB tour upload and review, paid
  promotion verification, and 1:1 trainer invitation and workout assignment.
- Next engineering work: live Razorpay acceptance, directory map and radius queries, private photo/video review, PostgreSQL cutover, and broader intake
  and consent scopes for personal training.
- The cloud preview renders both sign-in screens and gym discovery. Its
  temporary SQLite storage did not sustain the guest session across routes.
  A durable preview database and production gates remain open.
- External blockers are ordered in [HUMAN_TODO.md](HUMAN_TODO.md).
  See [PROGRESS.md](PROGRESS.md) for test evidence.
