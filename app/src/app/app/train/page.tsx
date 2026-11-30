import { requireUser } from "@/lib/auth";
import { getWorkspace, programDays as getProgramDays, todayPlan } from "@/lib/queries";
import { estimateSessionMinutes } from "@/lib/engine";
import { FULL_EXERCISE_CATALOG, CATALOG_BY_ID, resolveCatalogId } from "@/lib/opengym-catalog";
import { getScheduledRoutinesForDate } from "@/lib/plan-store";
import { calendarDay, dateKeyInTimeZone } from "@/lib/date";
import { TrainClient } from "@/components/train-client";

export default async function TrainPage() {
  const user = await requireUser();
  const ws = await getWorkspace(user.id);
  const plan = todayPlan(ws);
  const tz = user.timezone || "Asia/Kolkata";
  const todayKey = ws.today || dateKeyInTimeZone(new Date(), tz);
  const scheduledToday = getScheduledRoutinesForDate(ws.scheduleState, todayKey, calendarDay(todayKey).getUTCDay());
  const scheduledRoutine = scheduledToday[0] ?? null;

  const upcomingName =
    scheduledRoutine?.name ?? plan?.day.name ?? "Push A";
  const upcomingExercisesCount =
    scheduledRoutine?.slots.length ?? plan?.day.exercises.length ?? 5;

  const durationMin = scheduledRoutine?.slots.length
    ? estimateSessionMinutes(
        scheduledRoutine.slots.map((s) => ({
          targetSets: s.sets,
          restSec: s.restSec,
        })),
      )
    : plan
      ? estimateSessionMinutes(
          plan.day.exercises.map((e) => ({
            targetSets: e.sets,
            restSec: e.restSec,
            supersetGroup: e.supersetGroup,
          })),
        )
      : 45;

  const librarySample = FULL_EXERCISE_CATALOG.slice(0, 60).map((ex) => {
    const resolved = CATALOG_BY_ID.get(resolveCatalogId(ex.id)) ?? ex;
    return {
      id: ex.id,
      name: ex.name,
      primaryMuscle: ex.primaryMuscle,
      equipment: ex.equipment,
      openGymId: resolved.openGymId,
    };
  });

  const programDays =
    ws.scheduleState.routines.length > 0
      ? ws.scheduleState.routines.map((r) => ({
          id: r.id,
          name: r.name,
          exerciseCount: r.slots.length,
        }))
      : ws.enrolledRoutine
        ? getProgramDays(ws, ws.enrolledRoutine.id)
            .slice(0, 7)
            .map((d) => ({
              id: d.id,
              name: d.name,
              exerciseCount: d.exercises.length,
            }))
        : [];

  const recentWorkouts = ws.completedWorkouts.slice(0, 12).map((w) => ({
    id: w.id,
    name: w.name,
    dateLabel: new Date(w.startedAt).toLocaleDateString("en-IN", {
      month: "short",
      day: "numeric",
    }),
    durationSec: w.durationSec,
  }));

  return (
    <TrainClient
      activeWorkout={
        ws.activeWorkout
          ? {
              id: ws.activeWorkout.id,
              name: ws.activeWorkout.name,
              totalSets: ws.activeWorkout.totalSets,
            }
          : null
      }
      enrolledProgramName={ws.enrolledRoutine?.name ?? "Training Plan"}
      upcomingDay={{
        id: plan?.day.id ?? "",
        scheduledId: scheduledRoutine?.slots.length ? scheduledRoutine.id : undefined,
        restDay: ws.scheduleState.dayOverrides[todayKey] === "rest",
        name: upcomingName,
        durationMin,
        exerciseCount: upcomingExercisesCount,
      }}
      programDays={programDays}
      exerciseCount={FULL_EXERCISE_CATALOG.length}
      librarySample={librarySample}
      recentWorkouts={recentWorkouts}
    />
  );
}
