import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { readUserSchedule } from "@/lib/user-schedule";

const id = z.string().min(1).max(160);
const progression = z.enum(["double", "linear", "rpe", "ladder"]);
const refs = z.array(id).max(64);
const SaveScheduleSchema = z.object({
  userId: id,
  clientUpdatedAt: z.number().int().nonnegative(),
  state: z.object({
    scheduleMode: z.enum(["week", "rotation"]),
    week: z.partialRecord(z.enum(["0", "1", "2", "3", "4", "5", "6"]), refs),
    rotation: refs,
    rotationIndex: z.number().int().nonnegative(),
    dayOverrides: z.record(z.iso.date(), z.union([refs, z.literal("rest")])),
    dayNotes: z.record(z.iso.date(), z.string().max(500)),
    activeProgrammeId: z.string().max(160),
    routines: z.array(z.object({
      id,
      name: z.string().min(1).max(200),
      folder: z.string().max(200),
      glyph: z.enum(["barbell", "pullup", "legs", "dumbbell", "flame", "zap"]),
      color: z.string().max(32),
      favourite: z.boolean(),
      progression,
      slots: z.array(z.object({
        exerciseId: id,
        sets: z.number().int().min(1).max(50),
        repsMin: z.number().int().min(0).max(500),
        repsMax: z.number().int().min(0).max(500),
        restSec: z.number().int().min(0).max(3600),
        rpeTarget: z.number().min(0).max(10).optional(),
        supersetGroup: z.string().max(80).nullish(),
        mode: z.enum(["reps", "time"]).optional(),
        sec: z.number().int().min(0).max(86400).optional(),
        progression: progression.optional(),
      })).max(100),
    })).max(200),
  }),
});

function privateJson(data: object, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return privateJson({ error: "Unauthorized" }, 401);
  const { row, state } = await readUserSchedule(user.id);
  return privateJson({ ok: true, state, updatedAt: row?.updatedAt.getTime() ?? 0 });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return privateJson({ error: "Unauthorized" }, 401);
  const raw = await req.text();
  if (raw.length > 512_000) return privateJson({ error: "Schedule is too large" }, 413);

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return privateJson({ error: "Invalid JSON" }, 400);
  }
  const parsed = SaveScheduleSchema.safeParse(body);
  if (!parsed.success) return privateJson({ error: "Invalid schedule payload" }, 400);
  if (parsed.data.userId !== user.id) return privateJson({ error: "Account changed" }, 403);

  const clientTs = Math.min(parsed.data.clientUpdatedAt, Date.now());
  for (let attempt = 0; attempt < 3; attempt++) {
    const { row, state } = await readUserSchedule(user.id);
    const serverUpdatedAt = row?.updatedAt.getTime() ?? 0;
    if (row && serverUpdatedAt > clientTs) {
      return privateJson({ ok: true, conflictResolvedBy: "server", state, updatedAt: serverUpdatedAt });
    }

    const now = new Date();
    const values = {
      stateJson: JSON.stringify({ ...parsed.data.state, updatedAt: now.getTime() }),
      updatedAt: now,
    };
    const result = row
      ? await db.update(schema.userScheduleStates).set(values).where(and(
        eq(schema.userScheduleStates.userId, user.id), eq(schema.userScheduleStates.stateJson, row.stateJson),
      ))
      : await db.insert(schema.userScheduleStates).values({ userId: user.id, ...values }).onConflictDoNothing();
    if (result.rowsAffected) {
      return privateJson({ ok: true, conflictResolvedBy: "client_accepted", updatedAt: now.getTime() });
    }
  }
  return privateJson({ error: "Schedule changed. Retry your update." }, 409);
}
