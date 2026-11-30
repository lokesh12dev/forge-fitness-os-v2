import { and, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";

export const trainingExercise = z.object({
  exerciseId: z.string().min(1).max(150),
  sets: z.coerce.number().int().min(1).max(12),
  reps: z.coerce.number().int().min(1).max(100),
  restSec: z.coerce.number().int().min(0).max(600),
});

export const trainingExercises = z.array(trainingExercise).min(1).max(8);
export const INVITE_LIFETIME_MS = 7 * 86_400_000;

export async function trainingRelationship(threadId: string, actorId: string, side: "coach" | "client") {
  const [relationship] = await db.select({ thread: schema.coachingThreads, role: schema.businessAccounts.role })
    .from(schema.coachingThreads)
    .innerJoin(schema.businessAccounts, eq(schema.coachingThreads.coachId, schema.businessAccounts.userId))
    .where(and(
      eq(schema.coachingThreads.id, threadId),
      eq(side === "coach" ? schema.coachingThreads.coachId : schema.coachingThreads.clientId, actorId),
      eq(schema.businessAccounts.role, "TRAINER"),
      isNull(schema.coachingThreads.revokedAt),
    )).limit(1);
  return relationship?.thread;
}


export async function readWorkoutExerciseForm(form: FormData) {
  const entries = Array.from({ length: 4 }, (_, index) => ({
    exerciseId: form.get("exercise-" + index), sets: form.get("sets-" + index),
    reps: form.get("reps-" + index), restSec: form.get("rest-" + index),
  })).filter((entry) => entry.exerciseId);
  const exercises = trainingExercises.safeParse(entries);
  if (!exercises.success) return null;
  const selected = [...new Set(exercises.data.map((exercise) => exercise.exerciseId))];
  const found = await db.select({ id: schema.exercises.id }).from(schema.exercises)
    .where(inArray(schema.exercises.id, selected));
  return found.length === selected.length ? exercises.data : null;
}
