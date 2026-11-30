"use server";

import { randomUUID } from "node:crypto";
import { readWorkoutExerciseForm } from "@/lib/personal-training";
import type { PlanRoutine } from "@/lib/plan-store";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { readUserSchedule } from "@/lib/user-schedule";

const changes = z.object({ date: z.iso.date(), routine: z.string().min(1).max(100) });

export async function saveTrainingDay(form: FormData) {
  const user = await requireUser();
  const parsed = changes.safeParse({ date: form.get("date"), routine: form.get("routine") });
  if (!parsed.success) redirect("/app/train/plan?error=invalid");
  const { date, routine } = parsed.data;
  const selection = "/app/train/plan?date=" + date;

  for (let attempt = 0; attempt < 3; attempt++) {
    const { state, row } = await readUserSchedule(user.id);
    if (routine !== "default" && routine !== "rest" &&
        !state.routines.some((item) => item.id === routine && item.slots.length > 0)) {
      redirect(selection + "&error=invalid");
    }
    const dayOverrides = { ...state.dayOverrides };
    if (routine === "default") delete dayOverrides[date];
    else dayOverrides[date] = routine === "rest" ? "rest" : [routine];
    const now = new Date();
    const values = {
      stateJson: JSON.stringify({ ...state, dayOverrides, updatedAt: now.getTime() }),
      updatedAt: now,
    };
    const result = row
      ? await db.update(schema.userScheduleStates).set(values).where(and(
        eq(schema.userScheduleStates.userId, user.id),
        eq(schema.userScheduleStates.stateJson, row.stateJson),
      ))
      : await db.insert(schema.userScheduleStates).values({ userId: user.id, ...values }).onConflictDoNothing();
    if (result.rowsAffected) {
      revalidatePath("/app");
      revalidatePath("/app/train");
      revalidatePath("/app/programs");
      redirect(selection + "&saved=1");
    }
  }
  redirect(selection + "&error=conflict");
}

export async function createDatedWorkout(form: FormData) {
  const user = await requireUser();
  const meta = z.object({ date: z.iso.date(), name: z.string().trim().min(2).max(100) })
    .safeParse({ date: form.get("date"), name: form.get("name") });
  const exercises = await readWorkoutExerciseForm(form);
  if (!meta.success || !exercises) redirect("/app/train/plan/new?error=invalid");
  const routine: PlanRoutine = {
    id: "daily-" + randomUUID(), name: meta.data.name, folder: "My workouts", glyph: "barbell",
    color: "var(--token-accent)", favourite: false, progression: "double",
    slots: exercises.map(({ exerciseId, sets, reps, restSec }) => ({ exerciseId, sets, repsMin: reps, repsMax: reps, restSec })),
  };

  for (let attempt = 0; attempt < 3; attempt++) {
    const { state, row } = await readUserSchedule(user.id);
    const now = new Date();
    const prior = state.dayOverrides[meta.data.date];
    const scheduled = Array.isArray(prior) ? [routine.id, ...prior] : [routine.id];
    const values = { updatedAt: now, stateJson: JSON.stringify({
      ...state, updatedAt: now.getTime(),
      routines: [...state.routines, routine], dayOverrides: { ...state.dayOverrides, [meta.data.date]: scheduled },
    }) };
    const write = row ? await db.update(schema.userScheduleStates).set(values).where(and(
      eq(schema.userScheduleStates.userId, user.id), eq(schema.userScheduleStates.stateJson, row.stateJson),
    )) : await db.insert(schema.userScheduleStates).values({ userId: user.id, ...values }).onConflictDoNothing();
    if (write.rowsAffected) {
      revalidatePath("/app");
      revalidatePath("/app/train");
      revalidatePath("/app/programs");
      redirect("/app/train/plan?" + new URLSearchParams({ date: meta.data.date, saved: "1" }));
    }
  }
  redirect("/app/train/plan/new?error=conflict");
}
