import Link from "next/link";
import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { dateKeyInTimeZone } from "@/lib/date";
import { Button, Input } from "@/components/ui";
import { WorkoutExerciseFields } from "@/components/workout-exercise-fields";
import { createDatedWorkout } from "../actions";

export default async function NewWorkoutPage({ searchParams }: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requireUser();
  const exercises = await db.select({ id: schema.exercises.id, name: schema.exercises.name })
    .from(schema.exercises).orderBy(asc(schema.exercises.name));
  const { error } = await searchParams;

  return (
    <section className="mx-auto max-w-xl space-y-6">
      <Link href="/app/train/plan" className="inline-flex min-h-11 items-center text-accent-text">Plan a day</Link>
      <h1 className="text-[length:var(--font-title-size)] font-semibold tracking-tight">New workout</h1>
      {error && <p role="alert">Check your workout details and try again.</p>}
      <form action={createDatedWorkout} className="space-y-4">
        <Input name="date" label="Workout date" type="date" defaultValue={dateKeyInTimeZone(new Date(), user.timezone)} required />
        <Input name="name" label="Workout name" maxLength={100} required />
        <WorkoutExerciseFields exercises={exercises} />
        <Button type="submit">Save workout</Button>
      </form>
    </section>
  );
}
