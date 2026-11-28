# FORGE Screen Contracts

Navigation: **Today | Train | Eat | Progress | You**
- Mobile: bottom TabBar (5 items, 44px each, Lucide icons 24px strokeWidth 1.75)
- Desktop: slim sidebar (same 5 items, logo at top, Coach + Resume at bottom)
- Same order on both. Remove /app/gym and /app/trainer from athlete nav.

---

## Today
**Job:** See today's plan at a glance and start training.
**Primary button:** Start (or Resume if workout active)

Content (top to bottom, nothing else):
1. First-name greeting (`Good morning, Rahul`) — Heading size, text-fg-secondary
2. One workout card: name, duration + exercise count, Start/Resume button
3. Calorie ring + Protein ring side by side (accent colour, number inside, label below)
4. Streak count (`14 days`) — Caption size, text-fg-secondary  
5. Small Coach button (caption size, surface bg) — bottom of screen

Forbidden on Today: exercise list, macros breakdown, water tracker, body weight, PRs, weekly strip as the primary element.

---

## Train
**Job:** Find and start a workout.
**Segments:** Programs | Library | History
**Primary button:** Start (from workout card)

Programs tab: enrolled plans, next workout card per plan.
Library tab: search input first, filter sheet (muscle, equipment, level), plain list with 44px thumbnail rows. One derived count ("5,658 exercises").
History tab: completed workouts as a simple list, most recent first.

Remove from Train: the Tools list, duplicate workout card shown on Today.

---

## Live Workout
**Job:** Log sets efficiently.
**Primary button:** Done (complete set)

One exercise at a time. Weight + reps with large Stepper components. Previous values shown faintly. Rest timer opens as a bottom Sheet (Skip, +15s). PR moment is a calm number animation, no confetti. Finish shows one summary (volume, PRs, duration) then Done.

Keypad: label "Readiness" (not RPE), never wraps, `shrink-0` on inputs.

---

## Form Check
**Job:** See real-time form feedback while lifting.
**Primary button:** (none — passive tool)

Full-screen camera. Live skeleton overlay. One score (0–100). One cue line. Rep counter. Privacy note (once, small): "Runs on this device. Nothing uploaded." Clear error messages for: camera denied, no camera, low light, low frame rate. Remove eyebrow ("WebGL / WASM - 30 fps").

---

## Eat
**Job:** Log food and see today's nutrition.
**Segments:** Today | Add | Plan
**Primary button:** Add (opens search sheet)

Today tab: calorie ring, protein ring, meals grouped by time, one Add button. Carbs/fat/water as a simple 3-row grouped list below meals (not rings).
Add tab/sheet: search first, barcode and photo are secondary options.
Plan tab: this week's meal plan.

Forbidden: more than 3 segments, quick-add shortcuts duplicating the Add button, any "Eat" segment.

---

## Progress
**Job:** See training and body progress.
**Primary button:** Log (body weight or measurement)

One large chart + SegmentedControl: Strength | Volume | Weight | Body.
PRs as a grouped ListGroup, most recent first.
No data → EmptyState (one line + Log button). Never show "0 kg" or empty bars.
Axes: "3 Nov" format, direct value labels, no colour-only legend.

---

## You (Settings)
**Job:** Manage profile and preferences.
**Primary button:** (none — navigation)

iOS Settings–style grouped lists in this order:
1. Profile (name, photo, goal, experience, unit preference)
2. Appearance (theme: System/Light/Dark; text size: 100/125/150/200%; reduce motion)
3. Accessibility (reduce motion, haptics, focus indicators)
4. Coach (AI model info, weekly review day)
5. Friends (follow, unfollow, real leaderboard)
6. Gym pass (QR code — real signed token only, not static)
7. Plans (subscription status — test mode label if Razorpay not live)
8. Data and privacy (export JSON/CSV, delete data, consent, general guidance notice)
9. Sign out

Every toggle persists on the server (not just localStorage).
Guest users: show "Demo session" label, hide raw handle, no Gym pass or Plans.

---

## Coach
**Job:** Get guidance on training and nutrition.
**Primary button:** Send

ONE chat interface. Entry points: small Coach button on Today + Coach row in You.
Remove all other Coach buttons across the app.
Answers include: one-line reason + data used. Plan changes are proposals with Accept/Reject.
Weekly review auto-opens Sunday evening.
Deterministic fallback labelled "rule-based" when no AI key.

---

## Auth Screens
**Job:** Sign in or create an account.
One field per step. Large type (Heading size). Autofill attributes. No CAPTCHA. Passkey-friendly.
"Try the demo" is a clear button, not a footnote.
