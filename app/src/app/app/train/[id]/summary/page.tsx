import { notFound, redirect } from "next/navigation";
import { Trophy } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getWorkspace, workoutDetail } from "@/lib/queries";
import { ButtonLink, ListGroup, ListRow } from "@/components/ui";
import { formatDuration, formatVolume } from "@/lib/utils";

export default async function SummaryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const ws = await getWorkspace(user.id);
  const detail = workoutDetail(ws, id);
  if (!detail) notFound();
  if (detail.workout.status !== "completed") redirect(`/app/train/${id}`);

  const workout = detail.workout;
  const setCount = detail.items.reduce((a, i) => a + i.sets.length, 0);
  const prSets = detail.items.flatMap((item) =>
    item.sets.filter((s) => s.isPR).map((s) => ({ ...s, exerciseName: item.exercise.name })),
  );

  return (
    <div className="mx-auto max-w-xl space-y-8 pt-2">
      <header className="space-y-1">
        <h1 className="text-[length:var(--font-title-size)] font-bold leading-[var(--font-title-leading)] tracking-[var(--font-title-tracking)] text-fg">
          {workout.name}
        </h1>
        <p className="text-[length:var(--font-body-size)] text-fg-secondary">
          {new Date(workout.completedAt ?? workout.startedAt).toLocaleDateString("en-US", {
            weekday: "long",
            month: "short",
            day: "numeric",
          })}
        </p>
      </header>

      <section className="grid grid-cols-3 gap-3">
        <div className="rounded-[var(--radius-card)] bg-surface p-5">
          <p className="text-[length:var(--font-caption-size)] font-semibold text-fg-secondary">Volume</p>
          <p className="mt-1 tabular-nums text-[length:var(--font-heading-size)] font-bold text-fg">
            {formatVolume(workout.totalVolume)} kg
          </p>
        </div>
        <div className="rounded-[var(--radius-card)] bg-surface p-5">
          <p className="text-[length:var(--font-caption-size)] font-semibold text-fg-secondary">Time</p>
          <p className="mt-1 tabular-nums text-[length:var(--font-heading-size)] font-bold text-fg">
            {formatDuration(workout.durationSec)}
          </p>
        </div>
        <div className="rounded-[var(--radius-card)] bg-surface p-5">
          <p className="text-[length:var(--font-caption-size)] font-semibold text-fg-secondary">Sets</p>
          <p className="mt-1 tabular-nums text-[length:var(--font-heading-size)] font-bold text-fg">
            {setCount}
          </p>
        </div>
      </section>

      {prSets.length > 0 && (
        <ListGroup title="Personal Records">
          {prSets.map((pr) => (
            <ListRow
              key={pr.id}
              title={pr.exerciseName}
              leading={<Trophy className="size-5 text-success" aria-hidden="true" />}
              trailing={`${pr.weightKg} kg × ${pr.reps}`}
            />
          ))}
        </ListGroup>
      )}

      <ListGroup title="Exercises">
        {detail.items.map((item) => {
          const top = [...item.sets].sort((a, b) => b.weightKg * b.reps - a.weightKg * a.reps)[0];
          return (
            <ListRow
              key={item.id}
              title={item.exercise.name}
              subtitle={`${item.sets.length} sets`}
              trailing={top ? `${top.weightKg} kg × ${top.reps}` : "—"}
            />
          );
        })}
      </ListGroup>

      <div className="space-y-3">
        <ButtonLink href="/app" variant="primary" size="lg" fullWidth>
          Done
        </ButtonLink>
        <ButtonLink href="/app/progress" variant="secondary" size="md" fullWidth>
          Progress
        </ButtonLink>
      </div>
    </div>
  );
}
