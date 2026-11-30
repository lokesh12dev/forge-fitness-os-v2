# Acceptance walkthrough

Current scope is the v4 Chennai marketplace increment. Use a signed-in
Vercel account on the protected preview linked in [STATE.md](STATE.md), or the
isolated local production build described below. Record the URL and build
before capturing results.

1. Open `/login`. Expect the client sign-in screen.
2. Open `/business/login`. Expect the separate business sign-in screen.
3. Open `/gyms`. Expect the Chennai marketplace and the result count.
4. Open **Next** and **Previous**. The list and page URL must update.
5. Search for Pink with locality Sholinganallur. Expect one matching listing.
6. Select **Map**. Expect clickable results and OpenStreetMap licence attribution.
7. Use zoom and open the Pink Fitness pin. Expect its directory detail.
8. Check address, dated hours, Call, Illustration and the approximate-location notice.
9. Open `/gyms/chennai/burn-out-kottivakkam`. Expect only the 1- and 12-month rates.
10. Open `/gyms/chennai/fitness-one-historic`. Expect the historic notice and no prices.
11. Open `/gyms/chennai/fitnessone-showroom`. Expect the showroom label and no Claim action.
12. Open `/gyms/chennai/f45-anna-nagar`. Expect the unconfirmed-status notice.
13. Open `/gyms/chennai/cult-t-nagar`. Expect the branch rate unavailable notice.
14. Open `/gyms/chennai/perungudi-strength-lab`. Expect a FORGE Demo label and rendered gallery.
15. Cycle all five photos. Expect distinct angles and a counter that wraps.
16. Select **3D**, each zone, then **Reset view**. Use arrow keys and +/− in the viewer.
17. Disable WebGL and reopen 3D. Expect the rendered layout fallback.
18. Open **Plans** and **Staff**. Expect demo price totals and staff profiles.
19. On a sign-in-capable isolated build, submit a claim and a suggestion. Use
    an MFA-verified admin to open `/business/directory`. Expect pending items.
20. Visit the Terms and Privacy footer links. Expect draft labels and map licence text.

## Run from a fresh checkout

Inside `app/`, run `npm ci`, then `npx playwright install chromium`.
Run `bash scripts/verify-human-first.sh --all`. This creates and removes an
isolated local database and enables Demo mode. For evidence, pass
`FORGE_V4_EVIDENCE` as an absolute directory path. The test harness generates
its own short-lived test credentials. No shared demo accounts are provisioned.

The full 15-minute v4 acceptance journey is incomplete. Steps for realtime
Supabase chat, scripted history, all card actions, demo checkout and QR reviews,
and intake require the missing implementations and credentials listed in
[TRACE.md](TRACE.md) and [HUMAN_TODO.md](HUMAN_TODO.md).
