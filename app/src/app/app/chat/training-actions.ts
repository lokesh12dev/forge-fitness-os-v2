"use server";

import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { revalidatePath } from "next/cache";
import { readUserSchedule } from "@/lib/user-schedule";
import type { PlanRoutine } from "@/lib/plan-store";
import { requireUser } from "@/lib/auth";
import { INVITE_LIFETIME_MS, trainingExercises, trainingRelationship } from "@/lib/personal-training";
import { startRoutineWorkout } from "@/app/actions";

export async function acceptTrainingInvite(form: FormData) {
  const user = await requireUser();
  const id = z.uuid().safeParse(form.get("invite"));
  if (user.isDemo || !id.success) redirect("/app/chat");
  const nextThread = randomUUID();
  const thread = await db.transaction(async (tx) => {
    const [invite] = await tx.select({ invite: schema.coachingInvites, role: schema.businessAccounts.role })
      .from(schema.coachingInvites).innerJoin(schema.businessAccounts, eq(schema.coachingInvites.coachId, schema.businessAccounts.userId))
      .where(and(eq(schema.coachingInvites.id, id.data), eq(schema.coachingInvites.clientId, user.id))).limit(1);
    if (!invite || invite.role !== "TRAINER" || Date.now() - invite.invite.createdAt >= INVITE_LIFETIME_MS) return null;
    const [relationship] = await tx.insert(schema.coachingThreads).values({
      id: nextThread, coachId: invite.invite.coachId, clientId: user.id, createdAt: Date.now(),
    }).onConflictDoUpdate({
      target: [schema.coachingThreads.coachId, schema.coachingThreads.clientId], set: { revokedAt: null },
    }).returning({ id: schema.coachingThreads.id });
    await tx.delete(schema.coachingInvites).where(eq(schema.coachingInvites.id, invite.invite.id));
    return relationship.id;
  });
  redirect(thread ? "/app/chat/" + thread : "/app/chat");
}

export async function revokeTrainingAccess(form: FormData) {
  const user = await requireUser();
  const id = z.uuid().safeParse(form.get("thread"));
  if (!id.success || user.isDemo) redirect("/app/chat");
  await db.update(schema.coachingThreads).set({ revokedAt: Date.now() })
    .where(and(eq(schema.coachingThreads.id, id.data), eq(schema.coachingThreads.clientId, user.id)));
  redirect("/app/chat");
}

async function readAssignedWorkout(form: FormData) {
  const user = await requireUser();
  const id = z.object({ thread: z.uuid(), plan: z.uuid() }).safeParse({ thread: form.get("thread"), plan: form.get("plan") });
  if (!id.success || user.isDemo || !await trainingRelationship(id.data.thread, user.id, "client")) redirect("/app/chat");
  const path = "/app/chat/" + id.data.thread + "/workouts";
  const [plan] = await db.select().from(schema.coachingWorkouts).where(and(
    eq(schema.coachingWorkouts.id, id.data.plan), eq(schema.coachingWorkouts.threadId, id.data.thread),
  )).limit(1);
  if (!plan) redirect(path);
  const exercises = trainingExercises.safeParse(JSON.parse(plan.exerciseJson));
  if (!exercises.success) redirect(path);
  const slots = exercises.data.map((slot) => ({
    exerciseId: slot.exerciseId, sets: slot.sets, repsMin: slot.reps, repsMax: slot.reps, restSec: slot.restSec,
  }));
  return { user, path, plan, slots };
}

export async function startAssignedTraining(form: FormData) {
  const { path, plan, slots } = await readAssignedWorkout(form);
  const result = await startRoutineWorkout({ name: plan.name, focus: "Personal training", routineId: plan.id, slots });
  if (!result.ok) redirect(path);
  redirect("/app/train/" + result.workoutId);
}

export async function saveAssignedTrainingDay(form: FormData) {
  const { user, path, plan, slots } = await readAssignedWorkout(form);
  const routine: PlanRoutine = {
    id: "coach-" + plan.id, name: plan.name, folder: "Personal training", glyph: "barbell",
    color: "var(--token-accent)", favourite: false, progression: "double", slots,
  };
  for (let attempt = 0; attempt < 3; attempt++) {
    const { state, row } = await readUserSchedule(user.id);
    const now = new Date();
    const existing = state.dayOverrides[plan.date];
    const ids = Array.isArray(existing) ? [routine.id, ...existing.filter((id) => id !== routine.id)] : [routine.id];
    const values = { updatedAt: now, stateJson: JSON.stringify({
      ...state, updatedAt: now.getTime(),
      routines: [...state.routines.filter((previous) => previous.id !== routine.id), routine],
      dayOverrides: { ...state.dayOverrides, [plan.date]: ids },
    }) };
    const result = row ? await db.update(schema.userScheduleStates).set(values).where(and(
      eq(schema.userScheduleStates.userId, user.id), eq(schema.userScheduleStates.stateJson, row.stateJson),
    )) : await db.insert(schema.userScheduleStates).values({ userId: user.id, ...values }).onConflictDoNothing();
    if (result.rowsAffected) {
      revalidatePath("/app");
      revalidatePath("/app/train");
      revalidatePath("/app/programs");
      redirect(path + "?result=saved");
    }
  }
  redirect(path + "?result=conflict");
}
