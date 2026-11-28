# Nutrition and Form Check — Trust Rules

## Nutrition (Indian context)
- **Source on every number:** Show "(IFCT)", "(IOM)", "(estimated)", or "(you entered)" next to every macro value. Never show a number without its provenance.
- **Portion units:** katori, roti, cup, piece, tbsp with grams in a lookup table the user can edit. Show as "1 katori (150g)" never just "150g".
- **Filters:** veg / egg / non-veg / jain. These are primary filters, not an afterthought.
- **Photo logging flow:** (1) user takes/selects photo → (2) AI returns candidate dishes with portions → (3) user confirms or edits each dish → (4) user taps Add → (5) THEN it saves. Never auto-log. Test: nothing writes to the DB without a confirm tap.
- **Oil adjustment:** always offer an oil amount slider/input since oil massively swings calories (1 tbsp = 120 kcal).
- **Duplicates:** one canonical entry per dish. If IFCT and ONT_CORE_FOODS both have "Yellow Dal Tadka", merge them and show one entry.
- **Food photos:** every dish gets its own correct photo. Three chicken dishes must not share one image.
- **Budget weekly plans:** show a shopping list from the weekly meal plan.

## Form Check (MediaPipe Pose Landmarker)
- **Computation:** Pose Landmarker in VIDEO mode inside a **Web Worker**. The detect() call is synchronous and blocks the main thread if called on it. The overlay draws via requestAnimationFrame on the main thread.
- **Lazy loading:** WASM bundle and model file lazy-load only when the form-check screen is visited. Never load on Today or any other screen.
- **Thresholds:** per-lift config (squat, bench, deadlift, overhead press) in a config file, not hardcoded. Fields: rep phases from joint angles, depth, range, symmetry proxy, tempo, one cue by priority.
- **Score:** 0–100 per set. Rep count. One cue line at a time.
- **Camera angle:** explicitly tell the user when the angle is wrong (e.g., "Side view needed for squat") instead of producing a low score silently.
- **Storage:** landmark time series only (IndexedDB), never raw video unless user opts in per clip.
- **Network test:** running the camera screen must send zero network requests carrying video. Playwright test verifies this.
- **Privacy:** "Runs on this device. Nothing uploaded." — shown once, small text, below the camera.
- **No claims:** never say "prevent injury" or "guarantee proper form". Say "guidance only".

## Guidance disclaimer
"This app provides general fitness guidance. It is not medical advice. Consult a qualified professional before making significant changes to your exercise or diet."
Place in: Data and privacy section of You, and below the Coach chat input.
