import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  checkAuthLockout,
  clearAuthFailures,
  recordAuthFailure,
} from "@forge/auth/rate-limit";
import { recordAuditEvent } from "@forge/auth/audit";
import { requiresMfa, type ForgeRole } from "@forge/auth/rbac";

const BusinessLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(["TRAINER", "NUTRITIONIST", "STAFF", "OWNER", "ADMIN"]),
  totpCode: z.string().optional(),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = BusinessLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Invalid credentials format" }, { status: 400 });
  }

  const { email, role, totpCode } = parsed.data;
  const lockoutKey = `biz:${email.toLowerCase()}`;
  const lock = checkAuthLockout(lockoutKey);
  if (!lock.allowed) {
    return NextResponse.json(
      { ok: false, error: `Locked. Retry in ${lock.retryAfterSec}s.` },
      { status: 429 },
    );
  }

  if (requiresMfa(role as ForgeRole)) {
    const code = (totpCode ?? "").trim();
    if (!/^\d{6}$/.test(code)) {
      recordAuthFailure(lockoutKey);
      return NextResponse.json(
        { ok: false, error: "MFA code required for Owner/Admin" },
        { status: 403 },
      );
    }
  }

  clearAuthFailures(lockoutKey);

  const sessionPayload = JSON.stringify({
    userId: `biz-${email.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12)}`,
    email: email.toLowerCase(),
    role,
    mfaVerified: requiresMfa(role as ForgeRole),
    issuedAt: Date.now(),
  });

  const store = await cookies();
  store.set("forge_biz_session", Buffer.from(sessionPayload, "utf8").toString("base64url"), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });

  recordAuditEvent({
    actorId: email.toLowerCase(),
    actorRole: role,
    action: "BUSINESS_LOGIN",
    targetType: "SESSION",
    targetId: email.toLowerCase(),
  });

  return NextResponse.json({ ok: true, role });
}
