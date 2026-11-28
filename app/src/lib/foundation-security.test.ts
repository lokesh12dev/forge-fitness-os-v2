import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db, schema } from "@/db";
import { seedIsolatedDemoUser } from "@/db/seed-demo";
import { isSameOriginRequest } from "@/lib/csrf";
import { dateKeyInTimeZone } from "@/lib/date";
import { createSignedGymPassToken, verifySignedGymPassToken } from "@/lib/gym-qr";
import {
  closeStaleWorkoutsForUser,
  enrollUserInRoutine,
  hasCompletedWorkoutSameDay,
  recomputePersonalRecordForExercise,
  toggleUserChallengeMembership,
} from "@/lib/integrity";
import { DEFAULT_PLAN_STATE, resolvePlanStateConflict } from "@/lib/plan-store";
import { getWorkspace, leaderboard } from "@/lib/queries";
import { checkSlidingRateLimit, deleteKvKey, getKvJson, setKvJson } from "@/lib/runtime-store";

vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
}));

const { getCurrentUser } = await import("@/lib/auth");

describe("Phase 1 Foundation: Auth, Security, Persistence & Data Integrity", () => {
  const createdUserIds: string[] = [];
  const testUserA = `u-sec-a-${randomUUID().slice(0, 8)}`;
  const testUserB = `u-sec-b-${randomUUID().slice(0, 8)}`;
  const testDemoExpired = `u-sec-demo-exp-${randomUUID().slice(0, 8)}`;
  let sampleExerciseId = "";
  let privateRoutineB = "";
  const createdWorkoutIds: string[] = [];

  beforeAll(async () => {
    const [ex] = await db.select().from(schema.exercises).limit(1);
    sampleExerciseId = ex?.id ?? "ex-barbell-bench";
    if (!ex) {
      await db.insert(schema.exercises).values({
        id: sampleExerciseId,
        slug: sampleExerciseId,
        name: "Barbell Bench Press",
        category: "compound",
        primaryMuscle: "chest",
        secondaryMuscles: ["triceps"],
        equipment: "barbell",
        pattern: "horizontal_push",
        cues: ["Drive feet"],
      });
    }

    const now = new Date();
    for (const [id, email, handle, isDemo, exp] of [
      [testUserA, `${testUserA}@forge.test`, `${testUserA}-h`, false, null],
      [testUserB, `${testUserB}@forge.test`, `${testUserB}-h`, false, null],
      [testDemoExpired, `${testDemoExpired}@demo.forge.local`, `${testDemoExpired}-h`, true, new Date(Date.now() - 60_000)],
    ] as const) {
      createdUserIds.push(id);
      await db.insert(schema.users).values({
        id,
        name: `Test ${id}`,
        email,
        emailVerified: true,
        handle,
        initials: "TT",
        accent: "#0A84FF",
        bio: "Test user",
        goal: "strength",
        experience: "intermediate",
        unitPref: "kg",
        weightKg: 78,
        heightCm: 178,
        equipment: ["barbell", "dumbbell"],
        level: 1,
        streak: 4,
        xp: 100,
        timezone: "Asia/Kolkata",
        isDemo,
        demoExpiresAt: exp,
        createdAt: now,
        updatedAt: now,
      });
    }

    privateRoutineB = `rt-priv-${randomUUID().slice(0, 8)}`;
    await db.insert(schema.routines).values({
      id: privateRoutineB,
      ownerId: testUserB,
      name: "User B Private Routine",
      subtitle: "Private split",
      goal: "strength",
      daysPerWeek: 3,
      weeks: 6,
      level: "intermediate",
      description: "Private routine",
      enrolled: true,
      isPublic: false,
      createdAt: now,
    });
  });

  afterAll(async () => {
    await db.delete(schema.routines).where(eq(schema.routines.id, privateRoutineB));
    for (const wid of createdWorkoutIds) {
      await db.delete(schema.workouts).where(eq(schema.workouts.id, wid));
    }
    for (const uid of createdUserIds) {
      await db.delete(schema.users).where(eq(schema.users.id, uid));
    }
    await deleteKvKey("test:runtime:kv");
  });

  it("never falls back to demo user Alex when session headers are absent", async () => {
    const user = await getCurrentUser();
    expect(user).toBeNull();
  });

  it("creates isolated 24h demo workspace without mutating existing seeded users", async () => {
    const isolatedDemoId = `u-demo-iso-${randomUUID().slice(0, 8)}`;
    createdUserIds.push(isolatedDemoId);
    const now = new Date();
    await db.insert(schema.users).values({
      id: isolatedDemoId,
      name: "Isolated Demo Athlete",
      email: `${isolatedDemoId}@demo.forge.local`,
      emailVerified: true,
      handle: isolatedDemoId,
      initials: "ID",
      accent: "#0A84FF",
      goal: "hypertrophy",
      experience: "intermediate",
      unitPref: "kg",
      weightKg: 75,
      heightCm: 175,
      equipment: ["barbell", "dumbbell"],
      level: 1,
      streak: 1,
      xp: 0,
      isDemo: true,
      demoExpiresAt: new Date(Date.now() + 86_400_000),
      createdAt: now,
      updatedAt: now,
    });

    await seedIsolatedDemoUser(isolatedDemoId);
    const demoLogs = await db
      .select()
      .from(schema.nutritionLogs)
      .where(eq(schema.nutritionLogs.userId, isolatedDemoId));
    expect(demoLogs.length).toBeGreaterThan(0);

    const alexWorkoutRows = await db
      .select()
      .from(schema.workouts)
      .where(and(eq(schema.workouts.userId, "u-alex"), eq(schema.workouts.status, "active")));
    expect(alexWorkoutRows.length).toBe(0);
  });

  it("enforces CSRF same-origin verification on state-changing requests", () => {
    const safeGet = new Request("https://forge.app/api/health", { method: "GET" });
    expect(isSameOriginRequest(safeGet)).toBe(true);

    const evilPost = new Request("https://forge.app/api/schedule", {
      method: "POST",
      headers: {
        host: "forge.app",
        origin: "https://evil-attacker.example",
        "sec-fetch-site": "cross-site",
      },
    });
    expect(isSameOriginRequest(evilPost)).toBe(false);

    const sameOriginPost = new Request("https://forge.app/api/schedule", {
      method: "POST",
      headers: {
        host: "forge.app",
        origin: "https://forge.app",
        "sec-fetch-site": "same-origin",
      },
    });
    expect(isSameOriginRequest(sameOriginPost)).toBe(true);
  });

  it("recomputes or clears personal records cleanly when sets are removed (no orphaned PRs)", async () => {
    const wid = `w-pr-${randomUUID().slice(0, 8)}`;
    createdWorkoutIds.push(wid);
    const now = new Date();
    await db.insert(schema.workouts).values({
      id: wid,
      userId: testUserA,
      name: "PR Test Session",
      focus: "Push",
      startedAt: now,
      status: "active",
      totalVolume: 0,
      totalSets: 2,
      readiness: 85,
    });

    const set1 = `ws-${randomUUID().slice(0, 8)}`;
    const set2 = `ws-${randomUUID().slice(0, 8)}`;
    await db.insert(schema.workoutSets).values([
      { id: set1, workoutId: wid, exerciseId: sampleExerciseId, setIndex: 1, weightKg: 80, reps: 5, completedAt: now },
      { id: set2, workoutId: wid, exerciseId: sampleExerciseId, setIndex: 2, weightKg: 100, reps: 5, completedAt: now },
    ]);

    const peakScore = await recomputePersonalRecordForExercise(testUserA, sampleExerciseId);
    expect(peakScore).toBeGreaterThan(110);

    // Undo top set -> PR downgrades cleanly to set1
    await db.delete(schema.workoutSets).where(eq(schema.workoutSets.id, set2));
    const downgradedScore = await recomputePersonalRecordForExercise(testUserA, sampleExerciseId);
    expect(downgradedScore).toBeLessThan(peakScore!);
    expect(downgradedScore).toBeGreaterThan(85);

    // Undo remaining set -> PR row is removed completely (zero orphans)
    await db.delete(schema.workoutSets).where(eq(schema.workoutSets.id, set1));
    const cleared = await recomputePersonalRecordForExercise(testUserA, sampleExerciseId);
    expect(cleared).toBeNull();

    const remainingPrs = await db
      .select()
      .from(schema.personalRecords)
      .where(and(eq(schema.personalRecords.userId, testUserA), eq(schema.personalRecords.exerciseId, sampleExerciseId)));
    expect(remainingPrs.length).toBe(0);
  });

  it("prevents same-day timezone double-counting for streaks", async () => {
    const wid1 = `w-str-1-${randomUUID().slice(0, 8)}`;
    const wid2 = `w-str-2-${randomUUID().slice(0, 8)}`;
    createdWorkoutIds.push(wid1, wid2);
    const completionUtc = new Date("2026-11-28T19:15:00Z"); // 00:45+1 IST in Asia/Kolkata, 14:15 America/New_York

    await db.insert(schema.workouts).values([
      {
        id: wid1,
        userId: testUserA,
        name: "Session 1",
        focus: "Upper",
        startedAt: new Date(completionUtc.getTime() - 3_600_000),
        completedAt: completionUtc,
        durationSec: 3600,
        status: "completed",
        totalVolume: 2000,
        totalSets: 6,
        readiness: 85,
      },
      {
        id: wid2,
        userId: testUserA,
        name: "Session 2",
        focus: "Accessory",
        startedAt: new Date(completionUtc.getTime() + 600_000),
        status: "active",
        totalVolume: 500,
        totalSets: 2,
        readiness: 85,
      },
    ]);

    expect(dateKeyInTimeZone(completionUtc, "Asia/Kolkata")).toBe("2026-11-29");
    expect(dateKeyInTimeZone(completionUtc, "America/New_York")).toBe("2026-11-28");

    const sameDayIst = await hasCompletedWorkoutSameDay({
      userId: testUserA,
      excludeWorkoutId: wid2,
      now: new Date("2026-11-29T10:00:00+05:30"),
      timeZone: "Asia/Kolkata",
    });
    expect(sameDayIst).toBe(true);
  });

  it("auto-closes stale active workouts older than 6 hours", async () => {
    const staleId = `w-stale-${randomUUID().slice(0, 8)}`;
    createdWorkoutIds.push(staleId);
    const twentyHoursAgo = new Date(Date.now() - 20 * 3_600_000);
    await db.insert(schema.workouts).values({
      id: staleId,
      userId: testUserA,
      name: "Abandoned Session",
      focus: "Full",
      startedAt: twentyHoursAgo,
      status: "active",
      totalVolume: 1000,
      totalSets: 3,
      readiness: 80,
    });

    const closed = await closeStaleWorkoutsForUser(testUserA);
    expect(closed).toBeGreaterThanOrEqual(1);

    const [updated] = await db.select().from(schema.workouts).where(eq(schema.workouts.id, staleId)).limit(1);
    expect(updated?.status).toBe("completed");
    expect(updated?.completedAt).not.toBeNull();
  });

  it("isolates challenge memberships per user via user_challenges", async () => {
    const [challenge] = await db.select().from(schema.challenges).limit(1);
    expect(challenge).toBeDefined();
    if (!challenge) return;

    const initialJoinedA = await toggleUserChallengeMembership(testUserA, challenge.id);
    expect(initialJoinedA.ok).toBe(true);
    expect(initialJoinedA.joined).toBe(true);

    // User B remains unjoined even though User A joined
    const wsB = await getWorkspace(testUserB);
    const challB = wsB.challenges.find((c) => c.id === challenge.id);
    expect(challB?.joined).toBe(false);

    // Clean up toggle
    await toggleUserChallengeMembership(testUserA, challenge.id);
  });

  it("blocks enrolling in another user's private routine", async () => {
    await expect(enrollUserInRoutine(testUserA, privateRoutineB)).rejects.toThrow("FORBIDDEN_ROUTINE");
    const enrolledB = await enrollUserInRoutine(testUserB, privateRoutineB);
    expect(enrolledB.id).toBe(privateRoutineB);
  });

  it("resolves DB vs local schedule conflicts deterministically (server wins when newer or equal)", () => {
    const localOlder = { ...DEFAULT_PLAN_STATE, scheduleMode: "rotation" as const, updatedAt: 1000 };
    const serverNewer = { ...DEFAULT_PLAN_STATE, scheduleMode: "week" as const, updatedAt: 2000 };
    const resolvedServer = resolvePlanStateConflict(localOlder, 1000, serverNewer, 2000);
    expect(resolvedServer.scheduleMode).toBe("week");

    const localNewer = { ...DEFAULT_PLAN_STATE, scheduleMode: "rotation" as const, updatedAt: 3000 };
    const resolvedLocal = resolvePlanStateConflict(localNewer, 3000, serverNewer, 2000);
    expect(resolvedLocal.scheduleMode).toBe("rotation");
  });

  it("computes real leaderboard volume without synthetic offsets and excludes demo/private accounts", async () => {
    const wsA = await getWorkspace(testUserA);
    const board = leaderboard(wsA);
    expect(board.every((row) => !row.id.includes("u-demo-iso"))).toBe(true);
    expect(board.some((row) => row.id === testUserA && row.isMe)).toBe(true);
    const meRow = board.find((row) => row.isMe);
    expect(meRow?.volume).toBeLessThan(10_000); // previously inflated by +12480
  });

  it("creates and verifies rotating signed gym QR check-in passes and rejects tampered/expired tokens", () => {
    const t0 = 1_764_300_000_000;
    const pass = createSignedGymPassToken({
      userId: testUserA,
      membershipCode: "FRG-TEST01",
      tier: "pro",
      nowMs: t0,
    });
    expect(pass.token.startsWith("FQR2:")).toBe(true);

    expect(verifySignedGymPassToken(pass.token, { nowMs: t0 + 15_000 }).valid).toBe(true);
    expect(verifySignedGymPassToken(`${pass.token}tamper`, { nowMs: t0 }).valid).toBe(false);
    expect(verifySignedGymPassToken(pass.token, { nowMs: t0 + 5 * 60_000 }).valid).toBe(false);
  });

  it("persists runtime KV and rate limits via LibSQL fallback store", async () => {
    await setKvJson("test:runtime:kv", { ok: true, count: 42 }, 60);
    const loaded = await getKvJson<{ ok: boolean; count: number }>("test:runtime:kv");
    expect(loaded).toEqual({ ok: true, count: 42 });

    const rlBucket = `test-rl-${randomUUID().slice(0, 8)}`;
    const r1 = await checkSlidingRateLimit(rlBucket, 2, 60_000);
    const r2 = await checkSlidingRateLimit(rlBucket, 2, 60_000);
    const r3 = await checkSlidingRateLimit(rlBucket, 2, 60_000);
    expect(r1).toBe(true);
    expect(r2).toBe(true);
    expect(r3).toBe(false);
    await deleteKvKey(`ratelimit:${rlBucket}`);
  });

  it("contains zero hardcoded localhost:3000 or localhost:3001 URLs in non-test source files", () => {
    const roots = [
      path.resolve(process.cwd(), "src"),
      path.resolve(process.cwd(), "../crm/src"),
    ];
    const offending: string[] = [];
    const scanDir = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          scanDir(full);
        } else if (/\.(ts|tsx|js|jsx|mjs)$/.test(entry.name) && !entry.name.includes(".test.")) {
          const text = fs.readFileSync(full, "utf8");
          if (/localhost:300[01]/.test(text)) {
            offending.push(full);
          }
        }
      }
    };
    roots.forEach(scanDir);
    expect(offending).toEqual([]);
  });
});
