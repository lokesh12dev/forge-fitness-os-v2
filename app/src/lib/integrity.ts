import { randomUUID } from "node:crypto";
import { and, desc, eq, ne, or } from "drizzle-orm";
import { db, schema } from "@/db";
import { dateKeyInTimeZone } from "@/lib/date";
import { e1rm } from "@/lib/engine";

const rid = (prefix: string) => `${prefix}_${randomUUID().slice(0, 12)}`;
export const STALE_WORKOUT_MS = 6 * 60 * 60 * 1000;

/**
 * Recomputes a user's best e1RM personal record for an exercise from remaining non-warmup sets.
 * Deletes the PR row if no valid sets remain.
 */
export async function recomputePersonalRecordForExercise(userId: string, exerciseId: string) {
  const remaining = await db
    .select({
      weightKg: schema.workoutSets.weightKg,
      reps: schema.workoutSets.reps,
      completedAt: schema.workoutSets.completedAt,
      workoutId: schema.workoutSets.workoutId,
      isWarmup: schema.workoutSets.isWarmup,
    })
    .from(schema.workoutSets)
    .innerJoin(schema.workouts, eq(schema.workoutSets.workoutId, schema.workouts.id))
    .where(and(eq(schema.workouts.userId, userId), eq(schema.workoutSets.exerciseId, exerciseId)));

  let best: { score: number; reps: number; completedAt: Date; workoutId: string } | null = null;
  for (const row of remaining) {
    if (row.isWarmup || row.reps <= 0 || row.weightKg <= 0) continue;
    const score = e1rm(row.weightKg, row.reps);
    if (!best || score > best.score) {
      best = {
        score,
        reps: row.reps,
        completedAt: new Date(row.completedAt),
        workoutId: row.workoutId,
      };
    }
  }

  const existing = await db
    .select()
    .from(schema.personalRecords)
    .where(
      and(
        eq(schema.personalRecords.userId, userId),
        eq(schema.personalRecords.exerciseId, exerciseId),
        eq(schema.personalRecords.type, "e1rm"),
      ),
    )
    .orderBy(desc(schema.personalRecords.value));

  if (!best) {
    if (existing.length > 0) {
      await db
        .delete(schema.personalRecords)
        .where(
          and(
            eq(schema.personalRecords.userId, userId),
            eq(schema.personalRecords.exerciseId, exerciseId),
            eq(schema.personalRecords.type, "e1rm"),
          ),
        );
    }
    return null;
  }

  if (existing[0]) {
    await db
      .update(schema.personalRecords)
      .set({
        value: best.score,
        reps: best.reps,
        achievedAt: best.completedAt,
        workoutId: best.workoutId,
      })
      .where(eq(schema.personalRecords.id, existing[0].id));
  } else {
    await db.insert(schema.personalRecords).values({
      id: rid("pr"),
      userId,
      exerciseId,
      type: "e1rm",
      value: best.score,
      reps: best.reps,
      achievedAt: best.completedAt,
      workoutId: best.workoutId,
    });
  }

  return best.score;
}

/**
 * Checks whether the user has already completed another workout on `now`'s calendar day
 * in their configured timezone BEFORE updating the current workout.
 */
export async function hasCompletedWorkoutSameDay(params: {
  userId: string;
  excludeWorkoutId: string;
  now: Date;
  timeZone: string;
}): Promise<boolean> {
  const completedRows = await db
    .select({ id: schema.workouts.id, completedAt: schema.workouts.completedAt })
    .from(schema.workouts)
    .where(
      and(
        eq(schema.workouts.userId, params.userId),
        eq(schema.workouts.status, "completed"),
        ne(schema.workouts.id, params.excludeWorkoutId),
      ),
    )
    .orderBy(desc(schema.workouts.completedAt))
    .limit(20);

  const todayKey = dateKeyInTimeZone(params.now, params.timeZone);
  return completedRows.some((w) => {
    if (!w.completedAt) return false;
    return dateKeyInTimeZone(new Date(w.completedAt), params.timeZone) === todayKey;
  });
}

/**
 * Auto-closes stale active workouts (> 6 hours old) so old active timers never stick open.
 */
export async function closeStaleWorkoutsForUser(userId: string, now = new Date()): Promise<number> {
  const activeRows = await db
    .select()
    .from(schema.workouts)
    .where(and(eq(schema.workouts.userId, userId), eq(schema.workouts.status, "active")));

  let closed = 0;
  for (const w of activeRows) {
    const startedMs = new Date(w.startedAt).getTime();
    if (now.getTime() - startedMs > STALE_WORKOUT_MS) {
      const completedAt = new Date(Math.min(now.getTime(), startedMs + 60 * 60 * 1000));
      const durationSec = Math.max(60, Math.round((completedAt.getTime() - startedMs) / 1000));
      await db
        .update(schema.workouts)
        .set({
          status: "completed",
          completedAt,
          durationSec,
        })
        .where(eq(schema.workouts.id, w.id));
      closed += 1;
    }
  }
  return closed;
}

/**
 * Verifies routine ownership or public visibility before enrolling a user.
 */
export async function enrollUserInRoutine(userId: string, routineId: string) {
  const [routine] = await db
    .select()
    .from(schema.routines)
    .where(and(eq(schema.routines.id, routineId), or(eq(schema.routines.ownerId, userId), eq(schema.routines.isPublic, true))))
    .limit(1);

  if (!routine) {
    throw new Error("FORBIDDEN_ROUTINE");
  }

  await db
    .update(schema.users)
    .set({ enrolledRoutineId: routine.id })
    .where(eq(schema.users.id, userId));

  // Maintain user-owned routine enrolled flag cleanly without mutating other users' routines
  await db
    .update(schema.routines)
    .set({ enrolled: false })
    .where(eq(schema.routines.ownerId, userId));
  if (routine.ownerId === userId) {
    await db
      .update(schema.routines)
      .set({ enrolled: true })
      .where(eq(schema.routines.id, routine.id));
  }

  return routine;
}

/**
 * Toggles a per-user challenge enrollment in `user_challenges` without mutating shared global flags.
 */
export async function toggleUserChallengeMembership(userId: string, challengeId: string) {
  const [challenge] = await db
    .select()
    .from(schema.challenges)
    .where(eq(schema.challenges.id, challengeId))
    .limit(1);
  if (!challenge) return { ok: false as const, joined: false };

  const [existing] = await db
    .select()
    .from(schema.userChallenges)
    .where(and(eq(schema.userChallenges.userId, userId), eq(schema.userChallenges.challengeId, challengeId)))
    .limit(1);

  if (existing) {
    await db.delete(schema.userChallenges).where(eq(schema.userChallenges.id, existing.id));
    await db
      .update(schema.challenges)
      .set({ participants: Math.max(0, challenge.participants - 1) })
      .where(eq(schema.challenges.id, challengeId));
    return { ok: true as const, joined: false };
  }

  await db.insert(schema.userChallenges).values({
    id: rid("uc"),
    userId,
    challengeId,
    joinedAt: new Date(),
    progress: 0,
  });
  await db
    .update(schema.challenges)
    .set({ participants: challenge.participants + 1 })
    .where(eq(schema.challenges.id, challengeId));
  return { ok: true as const, joined: true };
}
