import { requireUser } from "@/lib/auth";
import { getWorkspace, muscleVolume, recentPRs, weekVolumeSeries } from "@/lib/queries";
import { e1rm, muscleLabel } from "@/lib/engine";
import { ProgressClient } from "@/components/progress-client";

const MAIN_LIFTS = [
  { slug: "bench-press", label: "Bench Press" },
  { slug: "back-squat", label: "Back Squat" },
  { slug: "deadlift", label: "Deadlift" },
  { slug: "overhead-press", label: "Overhead Press" },
];

export default async function ProgressPage() {
  const user = await requireUser();
  const ws = await getWorkspace(user.id);

  const weeks = weekVolumeSeries(ws, 8).map((w) => ({
    label: w.label,
    volume: Math.round(w.volume),
    sessions: w.sessions,
  }));

  const currentWeekVol = weeks[weeks.length - 1]?.volume ?? 0;
  const prevWeekVol = weeks[weeks.length - 2]?.volume ?? 0;
  const volDeltaPct =
    prevWeekVol > 0 ? Math.round(((currentWeekVol - prevWeekVol) / prevWeekVol) * 100) : null;

  const lifts = MAIN_LIFTS.map(({ slug, label }) => {
    const exercise = ws.exercises.find((e) => e.slug === slug);
    if (!exercise) return null;
    const pr = ws.prs
      .filter((p) => p.exerciseId === exercise.id && p.type === "e1rm")
      .sort((a, b) => b.value - a.value)[0];
    if (!pr) return null;
    return {
      id: exercise.id,
      label,
      e1rmKg: Math.round(pr.value * 10) / 10,
      reps: pr.reps,
      weightKg: Math.round((e1rm(pr.value / (1 + pr.reps / 30), pr.reps) > 0 ? pr.value / (1 + pr.reps / 30) : pr.value) * 2) / 2,
    };
  }).filter((item): item is NonNullable<typeof item> => item !== null);

  const topPRs = recentPRs(ws, 6).map((p) => ({
    id: p.id,
    name: p.exercise?.name ?? "Lift",
    e1rmKg: Math.round(p.value * 10) / 10,
    reps: p.reps,
  }));

  const weightMetrics = ws.metrics
    .filter((m) => typeof m.weightKg === "number" && m.weightKg > 0)
    .slice(-14)
    .map((m) => ({
      date: m.date,
      label: new Date(`${m.date}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      weightKg: Number(m.weightKg),
    }));

  const latestWeight = weightMetrics[weightMetrics.length - 1]?.weightKg ?? (user.weightKg > 0 ? user.weightKg : null);
  const prevWeight = weightMetrics[weightMetrics.length - 2]?.weightKg ?? null;
  const weightDelta = latestWeight !== null && prevWeight !== null ? Math.round((latestWeight - prevWeight) * 10) / 10 : null;

  const muscleTotals = Object.entries(muscleVolume(ws, 28))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([muscle, vol]) => ({
      muscle,
      label: muscleLabel(muscle),
      volumeKg: Math.round(vol),
    }));

  return (
    <ProgressClient
      weeks={weeks}
      currentWeekVolume={currentWeekVol}
      volumeDeltaPct={volDeltaPct}
      totalWorkouts={ws.completedWorkouts.length}
      lifts={lifts}
      recentPrs={topPRs}
      weightPoints={weightMetrics}
      latestWeightKg={latestWeight}
      weightDeltaKg={weightDelta}
      muscles={muscleTotals}
    />
  );
}
