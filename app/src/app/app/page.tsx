import { requireUser } from "@/lib/auth";
import { getWorkspace, nutritionTotals, recentPRs, todayPlan } from "@/lib/queries";
import { estimateSessionMinutes } from "@/lib/engine";
import { CATALOG_BY_ID, resolveCatalogId } from "@/lib/opengym-catalog";
import { addDays, calendarDay, dateKeyInTimeZone } from "@/lib/date";
import { getScheduledRoutinesForDate } from "@/lib/plan-store";
import { HomeClient, type HomeWorkoutPreviewItem } from "@/components/home-client";

function lookupExerciseMeta(exerciseId: string, exerciseMap: Map<string, { name: string }>) {
  const cat = CATALOG_BY_ID.get(exerciseId) ?? CATALOG_BY_ID.get(resolveCatalogId(exerciseId));
  const dbEx = exerciseMap.get(exerciseId);
  return {
    name: dbEx?.name ?? cat?.name ?? exerciseId,
    openGymId: cat?.openGymId,
  };
}

export default async function DashboardPage() {
  const user = await requireUser();
  const ws = await getWorkspace(user.id);
  const totals = nutritionTotals(ws);
  const plan = todayPlan(ws);
  const tz = user.timezone || "Asia/Kolkata";
  const todayKey = ws.today || dateKeyInTimeZone(new Date(), tz);

  // Build 7-day Mon-Sun strip using real completed workouts
  const localDay = calendarDay(todayKey);
  const weekStart = addDays(localDay, -((localDay.getUTCDay() + 6) % 7));
  const trainedDateSet = new Set(
    ws.completedWorkouts.map((w) => dateKeyInTimeZone(new Date(w.startedAt), tz)),
  );
  const dayLetters = ["M", "T", "W", "T", "F", "S", "S"] as const;
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(weekStart, i);
    const key = d.toISOString().slice(0, 10);
    return {
      key,
      label: dayLetters[i],
      trained: trainedDateSet.has(key),
      isToday: key === todayKey,
    };
  });

  // Resolve exact workout & exercise preview for active, scheduled, or enrolled plan
  const [scheduledRoutine] = getScheduledRoutinesForDate(ws.scheduleState, todayKey, localDay.getUTCDay());
  const restDay = ws.scheduleState.dayOverrides[todayKey] === "rest";

  let nextExercises: HomeWorkoutPreviewItem[] = [];
  let nextDurationMin = 45;
  let nextName = plan?.day.name ?? "Push A";

  if (ws.activeWorkout) {
    const wes = ws.workoutExercises
      .filter((we) => we.workoutId === ws.activeWorkout!.id)
      .sort((a, b) => a.position - b.position);
    nextName = ws.activeWorkout.name;
    nextExercises = wes.map((we) => {
      const meta = lookupExerciseMeta(we.exerciseId, ws.exerciseMap);
      const doneSets = ws.sets.filter(
        (s) => s.workoutId === ws.activeWorkout!.id && s.exerciseId === we.exerciseId,
      ).length;
      return {
        id: we.exerciseId,
        name: meta.name,
        openGymId: meta.openGymId,
        detail: `${doneSets}/${we.targetSets} sets`,
        done: doneSets >= we.targetSets,
      };
    });
  } else if (scheduledRoutine && scheduledRoutine.slots.length > 0) {
    nextName = scheduledRoutine.name;
    nextDurationMin = estimateSessionMinutes(
      scheduledRoutine.slots.map((s) => ({
        targetSets: s.sets,
        restSec: s.restSec,
      })),
    );
    nextExercises = scheduledRoutine.slots.map((slot) => {
      const meta = lookupExerciseMeta(slot.exerciseId, ws.exerciseMap);
      return {
        id: slot.exerciseId,
        name: meta.name,
        openGymId: meta.openGymId,
        detail: `${slot.sets} × ${slot.repsMin === slot.repsMax ? slot.repsMin : `${slot.repsMin}–${slot.repsMax}`}`,
      };
    });
  } else if (plan && !restDay) {
    nextName = plan.day.name;
    nextDurationMin = estimateSessionMinutes(
      plan.day.exercises.map((e) => ({
        targetSets: e.sets,
        restSec: e.restSec,
        supersetGroup: e.supersetGroup,
      })),
    );
    nextExercises = plan.day.exercises.map((e) => {
      const meta = lookupExerciseMeta(e.exerciseId, ws.exerciseMap);
      return {
        id: e.exerciseId,
        name: e.exercise.name || meta.name,
        openGymId: meta.openGymId,
        detail: `${e.sets} × ${e.repsMin === e.repsMax ? e.repsMin : `${e.repsMin}–${e.repsMax}`}`,
      };
    });
  }

  const waterMl = ws.todayWater.reduce((sum, w) => sum + w.ml, 0);

  // Latest body weight & delta
  const weightEntries = ws.metrics.filter((m) => typeof m.weightKg === "number" && m.weightKg > 0);
  const latestWeightRow = weightEntries[weightEntries.length - 1] ?? null;
  const prevWeightRow = weightEntries.length >= 2 ? weightEntries[weightEntries.length - 2] : null;
  const latestWeightKg = latestWeightRow?.weightKg ?? user.weightKg ?? null;
  const weightDeltaKg =
    latestWeightRow?.weightKg != null && prevWeightRow?.weightKg != null
      ? Math.round((latestWeightRow.weightKg - prevWeightRow.weightKg) * 10) / 10
      : null;

  const latestPRRow = recentPRs(ws, 1)[0] ?? null;
  const lastCompleted = ws.completedWorkouts[0] ?? null;

  const todayDateLabel = localDay.toLocaleDateString("en-US", {
    timeZone: "UTC",
    weekday: "long",
    month: "short",
    day: "numeric",
  });

  return (
    <HomeClient
      firstName={user.name.split(" ")[0] || user.name}
      todayKey={todayKey}
      todayDateLabel={todayDateLabel}
      streakDays={user.streak}
      weekDays={weekDays}
      weekSessionsDone={ws.weekWorkouts.length}
      weekSessionsTarget={ws.enrolledRoutine?.daysPerWeek ?? 5}
      activeWorkout={
        ws.activeWorkout
          ? {
              id: ws.activeWorkout.id,
              name: ws.activeWorkout.name,
              totalSets: ws.activeWorkout.totalSets,
            }
          : null
      }
      nextWorkout={{
        name: nextName,
        durationMin: nextDurationMin,
        exerciseCount: nextExercises.length || plan?.day.exercises.length || 5,
        dayId: plan?.day.id ?? "",
        scheduledId: scheduledRoutine?.slots.length ? scheduledRoutine.id : undefined,
        restDay,
      }}
      workoutExercises={nextExercises}
      caloriesConsumed={totals.calories}
      caloriesTarget={ws.targets.calories}
      proteinConsumed={totals.protein}
      proteinTarget={ws.targets.protein}
      carbsConsumed={totals.carbs}
      fatConsumed={totals.fat}
      waterMl={waterMl}
      waterTargetMl={ws.targets.waterMl}
      latestWeightKg={latestWeightKg}
      weightDeltaKg={weightDeltaKg}
      latestPR={
        latestPRRow
          ? {
              exerciseName: latestPRRow.exercise?.name ?? "Lift",
              value: Math.round(latestPRRow.value),
            }
          : null
      }
      lastSession={
        lastCompleted
          ? {
              name: lastCompleted.name,
              totalVolume: Math.round(lastCompleted.totalVolume),
              durationMin: Math.max(1, Math.round(lastCompleted.durationSec / 60)),
            }
          : null
      }
      initialSchedule={ws.scheduleState}
      scheduleUpdatedAt={ws.scheduleUpdatedAt}
    />
  );
}
