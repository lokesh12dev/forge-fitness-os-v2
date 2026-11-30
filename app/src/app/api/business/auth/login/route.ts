import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { checkAuthLockout, clearAuthFailures, recordAuthFailure } from "@forge/auth/rate-limit";
import { requiresMfa } from "@forge/auth/rbac";
import { db, schema } from "@/db";
import { auth } from "@/lib/auth-server";

const credentials = z.object({
  email: z.email().max(254).transform((email) => email.toLowerCase()),
  password: z.string().min(6).max(128),
  totpCode: z.union([z.literal(""), z.string().regex(/^\d{6}$/)]).optional(),
}).strict();

function authRequest(req: Request, endpoint: string, body: object, cookie?: string) {
  const headers = new Headers(req.headers);
  headers.delete("content-length");
  headers.delete("authorization");
  headers.delete("cookie");
  if (cookie) headers.set("cookie", cookie);
  headers.set("content-type", "application/json");
  return auth.handler(new Request(new URL("/api/auth/" + endpoint, req.url), {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  }));
}

export async function POST(req: Request) {
  const parsed = credentials.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Check your sign-in details." }, { status: 400 });
  const { email, password, totpCode } = parsed.data;
  const key = "business:" + email;
  const lock = checkAuthLockout(key);
  if (!lock.allowed) {
    return Response.json({ error: "Try again later." }, {
      status: 429, headers: { "Retry-After": String(lock.retryAfterSec) },
    });
  }

  function denied() {
    recordAuthFailure(key);
    return Response.json({ error: "Check your business credentials and authenticator code." }, { status: 401 });
  }

  const [account] = await db.select({
    id: schema.users.id,
    role: schema.businessAccounts.role,
    enrolled: schema.users.twoFactorEnabled,
  }).from(schema.businessAccounts)
    .innerJoin(schema.users, eq(schema.users.id, schema.businessAccounts.userId))
    .where(and(eq(schema.users.email, email), eq(schema.users.isDemo, false)))
    .limit(1);
  if (!account || (requiresMfa(account.role) && !account.enrolled)) return denied();

  let response = await authRequest(req, "sign-in/email", { email, password, rememberMe: false });
  if (response.status === 429) return response;
  if (!response.ok) return denied();
  let payload = await response.json();
  let mfaVerified = false;
  if (payload.twoFactorRedirect === true) {
    if (!totpCode) return Response.json({ code: "MFA_REQUIRED" }, { status: 403 });

    // Pass only the fresh password challenge into verification. An existing
    // browser session would make verify-totp use the enrollment flow.
    const challenge = response.headers.getSetCookie()
      .map((cookie) => cookie.split(";", 1)[0])
      .filter((cookie) => /\.(two_factor|dont_remember)=.+$/.test(cookie))
      .join("; ");
    if (!challenge) return denied();

    response = await authRequest(req, "two-factor/verify-totp", { code: totpCode, trustDevice: false }, challenge);
    if (response.status === 429) return response;
    if (!response.ok) return denied();
    payload = await response.json();
    mfaVerified = true;
  }

  if (payload.user?.id !== account.id || typeof payload.token !== "string" ||
      (requiresMfa(account.role) && !mfaVerified)) return denied();

  const [session] = await db.select({ id: schema.authSessions.id })
    .from(schema.authSessions)
    .where(and(eq(schema.authSessions.token, payload.token), eq(schema.authSessions.userId, account.id)))
    .limit(1);
  if (!session) return denied();

  await db.insert(schema.businessSessions).values({
    sessionId: session.id,
    role: account.role,
    mfaVerified,
    expiresAt: Date.now() + 12 * 60 * 60 * 1000,
  });
  clearAuthFailures(key);

  const result = Response.json({ ok: true });
  for (const cookie of response.headers.getSetCookie()) result.headers.append("Set-Cookie", cookie);
  return result;
}
