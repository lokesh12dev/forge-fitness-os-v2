import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db, schema } from "./index";
import { EXERCISES } from "./exercise-data";
import { DEFAULT_PLAN_STATE } from "../lib/plan-store";

const DAY = 86_400_000;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const dateKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const at = (base: Date, daysAgo: number, hour = 18, minute = 30) => {
  const d = startOfDay(new Date(base.getTime() - daysAgo * DAY));
  d.setHours(hour, minute, 0, 0);
  return d;
};

export async function ensureBaseCatalogSeeded() {
  const now = new Date();
  const existingEx = await db.select({ id: schema.exercises.id }).from(schema.exercises).limit(1);
  if (existingEx.length === 0) {
    await db
      .insert(schema.exercises)
      .values(
        EXERCISES.map((ex) => ({
          id: `ex-${ex.slug}`,
          slug: ex.slug,
          name: ex.name,
          primaryMuscle: ex.primary,
          secondaryMuscles: ex.secondary,
          equipment: ex.equipment,
          category: ex.category,
          pattern: ex.pattern,
          unilateral: Boolean(ex.unilateral),
          difficulty: ex.difficulty ?? "intermediate",
          instructions: ex.instructions,
          cues: ex.cues,
          popularity: ex.popularity,
        })),
      )
      .onConflictDoNothing();
  }

  await db
    .insert(schema.routines)
    .values({
      id: "rt-hypertrophy-forge",
      name: "Hypertrophy Forge",
      subtitle: "5-day Push / Pull / Legs",
      description: "A high-frequency PPL built around progressive overload and auto-regulated top sets.",
      goal: "hypertrophy",
      level: "intermediate",
      daysPerWeek: 5,
      weeks: 8,
      accent: "#0A84FF",
      isPublic: true,
      enrolled: false,
      rating: 4.9,
      members: 48210,
      createdAt: now,
    })
    .onConflictDoNothing();

  await db
    .insert(schema.routineDays)
    .values({
      id: "rt-hypertrophy-forge-d1",
      routineId: "rt-hypertrophy-forge",
      dayIndex: 0,
      name: "Push A · Chest Bias",
      focus: "Chest · Shoulders · Triceps",
    })
    .onConflictDoNothing();
}

export async function seedIsolatedDemoUser(userId: string) {
  const now = new Date();
  const prefix = `demo_${randomUUID().slice(0, 8)}`;

  await ensureBaseCatalogSeeded();

  await db
    .insert(schema.macroTargets)
    .values({
      userId,
      calories: 2800,
      protein: 185,
      carbs: 310,
      fat: 80,
      waterMl: 3400,
    })
    .onConflictDoNothing();

  const today = dateKey(now);
  await db.insert(schema.nutritionLogs).values([
    {
      id: `${prefix}-nl-1`,
      userId,
      date: today,
      meal: "breakfast",
      name: "Paneer bhurji + 2 roti",
      serving: "1 plate",
      calories: 520,
      protein: 28,
      carbs: 42,
      fat: 26,
      source: "photo",
      createdAt: at(now, 0, 8, 15),
    },
    {
      id: `${prefix}-nl-2`,
      userId,
      date: today,
      meal: "lunch",
      name: "Grilled chicken rice bowl",
      serving: "1 bowl",
      calories: 720,
      protein: 52,
      carbs: 78,
      fat: 18,
      source: "manual",
      createdAt: at(now, 0, 13, 15),
    },
  ]);

  await db.insert(schema.waterLogs).values([
    { id: `${prefix}-wl-1`, userId, date: today, ml: 750, createdAt: at(now, 0, 9, 0) },
    { id: `${prefix}-wl-2`, userId, date: today, ml: 750, createdAt: at(now, 0, 13, 0) },
  ]);

  const metricRows = [];
  for (let d = 7; d >= 0; d--) {
    const dt = new Date(now.getTime() - d * DAY);
    metricRows.push({
      id: `${prefix}-bm-${d}`,
      userId,
      date: dateKey(dt),
      weightKg: 78.2,
      bodyFat: 16.5,
      sleepHours: 7.5,
      hrv: 66,
      restingHr: 55,
      soreness: 2,
      steps: 7800,
    });
  }
  await db.insert(schema.bodyMetrics).values(metricRows);

  // Completed recent workout (never an old stale active workout)
  const wkId = `${prefix}-wk-1`;
  const startedAt = at(now, 1, 18, 0);
  await db.insert(schema.workouts).values({
    id: wkId,
    userId,
    routineId: "rt-hypertrophy-forge",
    name: "Push A · Chest Bias",
    focus: "Chest · Shoulders · Triceps",
    status: "completed",
    readiness: 84,
    startedAt,
    completedAt: new Date(startedAt.getTime() + 52 * 60_000),
    durationSec: 3120,
    totalVolume: 4800,
    totalSets: 9,
    calories: 390,
    notes: "Demo baseline session",
    compressed: false,
  });

  await db.insert(schema.workoutSets).values([
    {
      id: `${prefix}-ws-1`,
      workoutId: wkId,
      exerciseId: "ex-bench-press",
      setIndex: 0,
      weightKg: 80,
      reps: 8,
      rpe: 8,
      isWarmup: false,
      isPR: true,
      completedAt: new Date(startedAt.getTime() + 10 * 60_000),
    },
    {
      id: `${prefix}-ws-2`,
      workoutId: wkId,
      exerciseId: "ex-back-squat",
      setIndex: 0,
      weightKg: 110,
      reps: 6,
      rpe: 8,
      isWarmup: false,
      isPR: true,
      completedAt: new Date(startedAt.getTime() + 25 * 60_000),
    },
  ]);

  await db.insert(schema.personalRecords).values([
    {
      id: `${prefix}-pr-bench`,
      userId,
      exerciseId: "ex-bench-press",
      type: "e1rm",
      value: 101.3,
      reps: 8,
      achievedAt: new Date(startedAt.getTime() + 10 * 60_000),
      workoutId: wkId,
    },
    {
      id: `${prefix}-pr-squat`,
      userId,
      exerciseId: "ex-back-squat",
      type: "e1rm",
      value: 132,
      reps: 6,
      achievedAt: new Date(startedAt.getTime() + 25 * 60_000),
      workoutId: wkId,
    },
  ]);

  await db
    .update(schema.users)
    .set({
      enrolledRoutineId: "rt-hypertrophy-forge",
      streak: 3,
      weightKg: 78.2,
    })
    .where(eq(schema.users.id, userId));

  await db
    .insert(schema.userScheduleStates)
    .values({
      userId,
      stateJson: JSON.stringify(DEFAULT_PLAN_STATE),
      updatedAt: now,
    })
    .onConflictDoNothing();

  await db.insert(schema.coachMessages).values({
    id: `${prefix}-cm-1`,
    userId,
    role: "coach",
    content: "Welcome to your isolated 24-hour guest workspace. Logs here belong only to this demo session.",
    createdAt: now,
  });
}
