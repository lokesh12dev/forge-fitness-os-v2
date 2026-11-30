import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { Button } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { trainingExercises, trainingRelationship } from "@/lib/personal-training";
import { revokeTrainingAccess, saveAssignedTrainingDay, startAssignedTraining } from "../../training-actions";

export default async function AssignedWorkouts({ params, searchParams }: { params: Promise<{ threadId: string }>; searchParams: Promise<{ result?: string }> }) {
  const user = await requireUser();
  const { threadId } = await params;
  const { result } = await searchParams;
  if (user.isDemo || !await trainingRelationship(threadId, user.id, "client")) notFound();
  const plans = (await db.select().from(schema.coachingWorkouts)
    .where(eq(schema.coachingWorkouts.threadId, threadId)).orderBy(asc(schema.coachingWorkouts.date)).limit(60))
    .map((plan) => ({ ...plan, exercises: trainingExercises.parse(JSON.parse(plan.exerciseJson)) }));
  const ids = [...new Set(plans.flatMap((plan) => plan.exercises.map((exercise) => exercise.exerciseId)))];
  const rows = ids.length ? await db.select({ id: schema.exercises.id, name: schema.exercises.name })
    .from(schema.exercises).where(inArray(schema.exercises.id, ids)) : [];
  const names = new Map(rows.map((exercise) => [exercise.id, exercise.name]));

  return (
    <section className="mx-auto max-w-xl space-y-6">
      <Link href={`/app/chat/${threadId}`} className="inline-flex min-h-11 items-center text-accent-text">Chat</Link>
      <h1 className="text-[length:var(--font-title-size)] font-semibold tracking-tight">Coach workouts</h1>
      {result === "saved" && <p role="status">Added to your workout calendar.</p>}
      {result === "conflict" && <p role="alert">Your calendar changed. Try again.</p>}
      {plans.length === 0 && <p className="text-fg-secondary">Assigned workouts appear here.</p>}
      {plans.map((plan) => (
        <section key={plan.id} className="space-y-3">
          <h2 className="text-[length:var(--font-heading-size)]">{plan.name}</h2>
          <time dateTime={plan.date}>{plan.date}</time>
          {plan.notes && <p className="whitespace-pre-wrap break-words text-fg-secondary">{plan.notes}</p>}
          <ul className="space-y-1">{plan.exercises.map((exercise, index) => (
            <li key={index}>{names.get(exercise.exerciseId) ?? "Exercise"} · {exercise.sets} × {exercise.reps} · {exercise.restSec}s rest</li>
          ))}</ul>
          <form action={startAssignedTraining} className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="thread" value={threadId} />
            <input type="hidden" name="plan" value={plan.id} />
            <Button type="submit" variant="secondary">Start workout</Button>
            <Button type="submit" variant="secondary" formAction={saveAssignedTrainingDay}>Add to calendar</Button>
          </form>
        </section>
      ))}
      <details>
        <summary className="min-h-11 cursor-pointer text-accent-text">Manage coaching access</summary>
        <form action={revokeTrainingAccess} className="space-y-2">
          <input type="hidden" name="thread" value={threadId} />
          <p>This closes trainer access to this conversation and its plans.</p>
          <Button type="submit" variant="secondary">End coaching</Button>
        </form>
      </details>
    </section>
  );
}
