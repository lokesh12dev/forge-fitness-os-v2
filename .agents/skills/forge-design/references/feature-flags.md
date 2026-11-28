# Feature Flags

Feature flags live in `app/src/lib/feature-flags.ts`. Each flag is off by default and enabled only when its acceptance criteria pass.

## Current flags (as of 2026-11-28)

| Flag | Description | Status | Acceptance criteria |
|------|-------------|--------|---------------------|
| `SMART_AUTOFILL` | Auto-fill weight/reps from last session | 🔴 off | Unit tests for progression pure functions pass |
| `WARMUP_GENERATOR` | Ramp sets (40/60/80%) before working sets | 🔴 off | Config works for bodyweight (skipped) and barbell |
| `PLATE_CALCULATOR` | Plates per side suggestion | 🔴 off | Handles impossible weights (nearest loadable) |
| `SUPERSETS` | Superset and drop set logging | 🔴 off | Shared rest timer, correct volume calculation |
| `PROGRAM_BUILDER` | Drag-and-drop program creator | 🔴 off | Move-up/down keyboard alternative works |
| `FORM_CHECK_V2` | MediaPipe in Web Worker, per-lift scoring | 🔴 off | Zero network requests during camera session |
| `PHOTO_LOGGING` | AI dish recognition with confirm step | 🔴 off | Nothing saves without confirm tap (test covers this) |
| `WEEKLY_REVIEW` | Sunday evening auto-summary from Coach | 🔴 off | Respects quiet hours, can be dismissed |
| `WEB_PUSH` | VAPID push notifications | 🔴 off | iOS 16.4+ installed app only |
| `HEALTH_CONNECT` | Android Health Connect sync | 🔴 off | Native wrapper (Capacitor) required first |
| `APPLE_HEALTH` | Apple Health sync | 🔴 off | Native wrapper (Capacitor) required first |
| `TURSO_DB` | Turso remote SQLite (Vercel persistence) | 🔴 off | Migration tested, seed runs once |
| `TRAINER_PLAN_SYNC` | CRM → athlete plan sync | 🔴 off | Server-to-server signed API with audit log |

## Usage
```typescript
import { isEnabled } from "@/lib/feature-flags";

if (isEnabled("SMART_AUTOFILL")) {
  // show auto-fill UI
}
```

## Adding a new flag
1. Add to the `FeatureFlag` union type in `feature-flags.ts`
2. Set to `false` in `defaultFlags`
3. Write unit tests first (the flag gate is the last thing you add)
4. Add to this table with acceptance criteria
5. Enable only when all criteria pass in CI
