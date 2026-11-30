import { WorkoutExerciseFields } from "@/components/workout-exercise-fields";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { Button, Input } from "@/components/ui";
import { requireBusinessActor } from "@/lib/business-auth";
import { dateKeyInTimeZone } from "@/lib/date";
import { trainingRelationship } from "@/lib/personal-training";
import { assignTrainingWorkout } from "../actions";

export default async function TrainingPlanPage({ params, searchParams }: {
  params: Promise<{ threadId: string }>; searchParams: Promise<{ result?: string }>;
}) {
  const actor = await requireBusinessActor();
  const { threadId } = await params;
  if (actor.role !== "TRAINER") notFound();
  const relationship = await trainingRelationship(threadId, actor.id, "coach");
  if (!relationship) notFound();
  const [[client], exercises, prior] = await Promise.all([
    db.select({ name: schema.users.name, timezone: schema.users.timezone }).from(schema.users)
      .where(eq(schema.users.id, relationship.clientId)).limit(1),
    db.select({ id: schema.exercises.id, name: schema.exercises.name }).from(schema.exercises).orderBy(asc(schema.exercises.name)),
    db.select({ id: schema.coachingWorkouts.id, date: schema.coachingWorkouts.date, name: schema.coachingWorkouts.name })
      .from(schema.coachingWorkouts).where(eq(schema.coachingWorkouts.threadId, threadId))
      .orderBy(desc(schema.coachingWorkouts.date)).limit(30),
  ]);
  const { result } = await searchParams;
  return (
    <main className="mx-auto max-w-xl space-y-6 px-5 py-8">
      <Link href="/business/training" className="inline-flex min-h-11 items-center text-accent-text">Personal training</Link>
      <h1 className="text-[length:var(--font-title-size)] font-semibold tracking-tight">{client.name}</h1>
      {result === "saved" && <p role="status">Workout assigned.</p>}
      {result === "invalid" && <p role="alert">Check the date and enter at least one valid exercise.</p>}
      <form action={assignTrainingWorkout} className="space-y-4">
        <input type="hidden" name="thread" value={threadId} />
        <Input label="Workout date" name="date" type="date" defaultValue={dateKeyInTimeZone(new Date(), client.timezone)} required />
        <Input label="Workout name" name="name" maxLength={100} required />
        <label className="block">Coaching notes
          <textarea name="notes" maxLength={1500} className="mt-2 block w-full rounded-[var(--radius-card)] bg-surface-raised p-3" />
        </label>
        <WorkoutExerciseFields exercises={exercises} />
        <Button type="submit">Assign workout</Button>
      </form>
      {prior.length > 0 && <ul className="space-y-2">{prior.map((item) => <li key={item.id}>{item.date} · {item.name}</li>)}</ul>}
    </main>
  );
}
