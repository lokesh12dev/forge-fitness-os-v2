import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

export interface CrmSyncPayload {
  userId: string;
  membershipStatus?: "active" | "paused" | "expired";
  assignedRoutineId?: string;
}

const processedIdempotencyKeys = new Map<string, number>();
const MAX_CLOCK_SKEW_MS = 5 * 60 * 1000;

export function verifyCrmSyncSignature(params: {
  rawBody: string;
  timestamp: string | null;
  signature: string | null;
  secret: string | undefined;
  nowMs?: number;
}): { ok: true } | { ok: false; status: 401 | 403; error: string } {
  const { rawBody, timestamp, signature, secret, nowMs = Date.now() } = params;
  if (!secret) {
    return { ok: false, status: 403, error: "CRM sync secret not configured" };
  }
  if (!timestamp || !signature) {
    return { ok: false, status: 401, error: "Missing signature headers" };
  }
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(nowMs - ts) > MAX_CLOCK_SKEW_MS) {
    return { ok: false, status: 401, error: "Stale or invalid timestamp" };
  }
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");

  const sigBuf = Buffer.from(signature, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { ok: false, status: 401, error: "Invalid signature" };
  }
  return { ok: true };
}

export async function POST(req: Request) {
  const rawBody = await req.text();
  const verification = verifyCrmSyncSignature({
    rawBody,
    timestamp: req.headers.get("x-forge-timestamp"),
    signature: req.headers.get("x-forge-signature"),
    secret: process.env.CRM_SYNC_SECRET,
  });

  if (!verification.ok) {
    return NextResponse.json({ error: verification.error }, { status: verification.status });
  }

  const idempotencyKey = req.headers.get("x-idempotency-key")?.trim();
  if (idempotencyKey) {
    const existing = processedIdempotencyKeys.get(idempotencyKey);
    if (existing && Date.now() - existing < 10 * 60 * 1000) {
      return NextResponse.json({ ok: true, deduplicated: true });
    }
    processedIdempotencyKeys.set(idempotencyKey, Date.now());
  }

  let body: CrmSyncPayload;
  try {
    body = JSON.parse(rawBody) as CrmSyncPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body.userId) {
    return NextResponse.json({ error: "userId is required" }, { status: 400 });
  }

  const [user] = await db
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(eq(schema.users.id, body.userId))
    .limit(1);

  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  if (body.assignedRoutineId) {
    await db
      .update(schema.users)
      .set({ enrolledRoutineId: body.assignedRoutineId, updatedAt: new Date() })
      .where(eq(schema.users.id, body.userId));
  }

  return NextResponse.json({
    ok: true,
    userId: body.userId,
    membershipStatus: body.membershipStatus ?? "active",
    assignedRoutineId: body.assignedRoutineId ?? null,
  });
}
