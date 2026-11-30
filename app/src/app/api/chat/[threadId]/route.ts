import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { getBusinessActor } from "@/lib/business-auth";
import { acknowledgeRead, confirmMealEstimate, loadThread, sendMessage } from "@/lib/human-chat";

import { mealEstimateInput, prepareMealEstimate } from "@/lib/meal-estimate";
import { dateKeyInTimeZone } from "@/lib/date";
import { revalidatePath } from "next/cache";

const mutation = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("send"), key: z.uuid(), body: z.string().trim().min(1).max(2000) }),
  z.object({ kind: z.literal("read"), through: z.number().int().positive() }),
  z.object({ kind: z.literal("meal"), key: z.uuid(), estimate: mealEstimateInput }),
  z.object({ kind: z.literal("confirm-meal"), sequence: z.number().int().positive() }),
]);

async function getChatActor(req: Request) {
  if (new URL(req.url).searchParams.get("side") === "coach") {
    const actor = await getBusinessActor();
    return actor && (actor.role === "TRAINER" || actor.role === "NUTRITIONIST")
      ? { id: actor.id, side: "coach" as const } : null;
  }
  const user = await getCurrentUser();
  return user && !user.isDemo ? { id: user.id, side: "client" as const } : null;
}

function response(body: object, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function GET(req: Request, ctx: { params: Promise<{ threadId: string }> }) {
  const actor = await getChatActor(req);
  if (!actor) return response({}, 401);
  const { threadId } = await ctx.params;
  const raw = new URL(req.url).searchParams.get("before");
  const before = raw === null ? undefined : Number(raw);
  if (before !== undefined && (!Number.isSafeInteger(before) || before < 1)) return response({}, 400);
  const thread = await loadThread(actor, threadId, before);
  return thread ? response(thread) : response({}, 404);
}

export async function POST(req: Request, ctx: { params: Promise<{ threadId: string }> }) {
  const actor = await getChatActor(req);
  if (!actor) return response({}, 401);
  const { threadId } = await ctx.params;
  const input = mutation.safeParse(await req.json().catch(() => null));
  if (!input.success) return response({}, 400);
  if (input.data.kind === "read") {
    const result = await acknowledgeRead(actor, threadId, input.data.through);
    return response({}, result.rowsAffected ? 200 : 404);
  }
  if (input.data.kind === "meal") {
    if (actor.side !== "coach") return response({}, 403);
    const meal = prepareMealEstimate(input.data.estimate);
    if (!meal) return response({}, 400);
    const result = await sendMessage(actor, threadId, input.data.key, meal.name, meal);
    return response(result, result.status);
  }
  if (input.data.kind === "confirm-meal") {
    if (actor.side !== "client") return response({}, 403);
    const user = await getCurrentUser();
    if (!user) return response({}, 401);
    const saved = await confirmMealEstimate(actor, threadId, input.data.sequence, dateKeyInTimeZone(new Date(), user.timezone));
    if (saved) {
      revalidatePath("/app/nutrition");
      revalidatePath("/app");
    }
    return response({}, saved ? 200 : 404);
  }
  const result = await sendMessage(actor, threadId, input.data.key, input.data.body);
  return response(result, result.status);
}
