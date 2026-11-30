import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { DEFAULT_PLAN_STATE, type PlanScheduleState } from "@/lib/plan-store";

export async function readUserSchedule(userId: string) {
  const [row] = await db.select().from(schema.userScheduleStates)
    .where(eq(schema.userScheduleStates.userId, userId)).limit(1);
  if (!row) return { row, state: DEFAULT_PLAN_STATE };
  try {
    const saved = JSON.parse(row.stateJson) as Partial<PlanScheduleState>;
    if (!Array.isArray(saved.routines)) return { row, state: DEFAULT_PLAN_STATE };
    return { row, state: { ...DEFAULT_PLAN_STATE, ...saved } as PlanScheduleState };
  } catch {
    return { row, state: DEFAULT_PLAN_STATE };
  }
}
