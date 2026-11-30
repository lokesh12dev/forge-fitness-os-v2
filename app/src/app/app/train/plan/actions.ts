"use server";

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
