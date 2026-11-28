import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { DEFAULT_PLAN_STATE, type PlanScheduleState } from "@/lib/plan-store";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [row] = await db
    .select()
    .from(schema.userScheduleStates)
    .where(eq(schema.userScheduleStates.userId, user.id))
    .limit(1);

  if (!row) {
    return NextResponse.json({
      ok: true,
      state: DEFAULT_PLAN_STATE,
      updatedAt: 0,
    });
  }

  return NextResponse.json({
    ok: true,
    state: JSON.parse(row.stateJson) as PlanScheduleState,
    updatedAt: new Date(row.updatedAt).getTime(),
  });
}

const SaveScheduleSchema = z.object({
  state: z.record(z.string(), z.unknown()),
  clientUpdatedAt: z.number().finite().nonnegative().optional(),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = SaveScheduleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid schedule payload" }, { status: 400 });
  }

  const [existing] = await db
    .select()
    .from(schema.userScheduleStates)
    .where(eq(schema.userScheduleStates.userId, user.id))
    .limit(1);

  const serverUpdatedAt = existing ? new Date(existing.updatedAt).getTime() : 0;
  const clientTs = parsed.data.clientUpdatedAt ?? Date.now();

  // Conflict resolution: server timestamp wins if server has newer state
  if (existing && clientTs > 0 && serverUpdatedAt > clientTs) {
    return NextResponse.json({
      ok: true,
      conflictResolvedBy: "server",
      state: JSON.parse(existing.stateJson) as PlanScheduleState,
      updatedAt: serverUpdatedAt,
    });
  }

  const now = new Date();
  const stateJson = JSON.stringify(parsed.data.state);
  if (existing) {
    await db
      .update(schema.userScheduleStates)
      .set({ stateJson, updatedAt: now })
      .where(eq(schema.userScheduleStates.userId, user.id));
  } else {
    await db.insert(schema.userScheduleStates).values({
      userId: user.id,
      stateJson,
      updatedAt: now,
    });
  }

  return NextResponse.json({
    ok: true,
    conflictResolvedBy: "client_accepted",
    updatedAt: now.getTime(),
  });
}
