"use server";

import { randomUUID } from "node:crypto";
import { and, eq, isNull, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireBusinessActor } from "@/lib/business-auth";
import { readWorkoutExerciseForm, trainingRelationship } from "@/lib/personal-training";

export async function inviteTrainingClient(form: FormData) {
  const actor = await requireBusinessActor();
  if (actor.role !== "TRAINER") redirect("/business/inbox");
  const email = z.string().trim().toLowerCase().pipe(z.email()).safeParse(form.get("email"));
  if (!email.success) redirect("/business/training?result=invalid");
  const [client] = await db.select({ id: schema.users.id }).from(schema.users)
    .where(and(eq(schema.users.email, email.data), eq(schema.users.isDemo, false))).limit(1);
  if (client && client.id !== actor.id) {
    const [existing] = await db.select({ id: schema.coachingThreads.id }).from(schema.coachingThreads)
      .where(and(eq(schema.coachingThreads.clientId, client.id), eq(schema.coachingThreads.coachId, actor.id),
        isNull(schema.coachingThreads.revokedAt))).limit(1);
    if (existing) redirect("/business/training/" + existing.id);
    await db.insert(schema.coachingInvites).values({
      id: randomUUID(), clientId: client.id, coachId: actor.id, createdAt: Date.now(),
    }).onConflictDoUpdate({
      target: [schema.coachingInvites.coachId, schema.coachingInvites.clientId],
      set: { createdAt: Date.now() },
    });
  }
  redirect("/business/training?result=invited");
}

export async function assignTrainingWorkout(form: FormData) {
  const actor = await requireBusinessActor();
  const id = z.uuid().safeParse(form.get("thread"));
  if (actor.role !== "TRAINER" || !id.success) redirect("/business/inbox");
  const path = "/business/training/" + id.data;
  const meta = z.object({ date: z.iso.date(), name: z.string().trim().min(2).max(100), notes: z.string().trim().max(1500) })
    .safeParse({ date: form.get("date"), name: form.get("name"), notes: form.get("notes") });
  if (!meta.success) redirect(path + "?result=invalid");
  if (!await trainingRelationship(id.data, actor.id, "coach")) redirect("/business/inbox");
  const exercises = await readWorkoutExerciseForm(form);
  if (!exercises) redirect(path + "?result=invalid");
  const { date, name, notes } = meta.data;
  const { rowsAffected } = await db.run(sql`
    INSERT INTO coaching_workouts (id, thread_id, date, name, notes, exercise_json, created_at)
    SELECT ${randomUUID()}, thread.id, ${date}, ${name}, ${notes}, ${JSON.stringify(exercises)}, ${Date.now()}
    FROM coaching_threads thread JOIN business_accounts coach ON coach.user_id = thread.coach_id
    WHERE thread.id = ${id.data} AND thread.coach_id = ${actor.id}
      AND thread.revoked_at IS NULL AND coach.role = 'TRAINER'
    ON CONFLICT (thread_id, date) DO UPDATE SET name = excluded.name, notes = excluded.notes,
      exercise_json = excluded.exercise_json, created_at = excluded.created_at
  `);
  if (!rowsAffected) redirect("/business/inbox");
  redirect(path + "?result=saved");
}
