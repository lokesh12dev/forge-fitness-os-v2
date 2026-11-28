import { randomBytes, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db, schema } from "@/db";
import { auth } from "@/lib/auth-server";
import { seedIsolatedDemoUser } from "@/db/seed-demo";

function resolveExternalOrigin(request: Request): string {
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const parsed = new URL(request.url);
  const proto = request.headers.get("x-forwarded-proto") || parsed.protocol.replace(":", "");
  return host ? `${proto}://${host}` : parsed.origin;
}

function resolveSafeNext(rawNext: string | null): string {
  if (!rawNext) return "/app";
  if (
    rawNext.startsWith("/app") &&
    !rawNext.startsWith("/app/gym") &&
    !rawNext.startsWith("/app/trainer")
  ) {
    return rawNext;
  }
  return "/app";
}

async function createIsolatedDemoResponse(request: Request) {
  const { searchParams } = new URL(request.url);
  const safeNext = resolveSafeNext(searchParams.get("next"));

  const tag = randomUUID().slice(0, 8);
  const email = `demo-${tag}@guest.forge.invalid`;
  const password = randomBytes(24).toString("hex");
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  const signUpRes = await auth.api.signUpEmail({
    body: {
      email,
      password,
      name: "Guest Athlete",
    },
    asResponse: true,
  });

  if (!signUpRes.ok) {
    return NextResponse.json({ error: "Unable to create isolated demo session" }, { status: 500 });
  }

  const [createdUser] = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.email, email))
    .limit(1);

  if (createdUser) {
    await db
      .update(schema.users)
      .set({
        isDemo: true,
        demoExpiresAt: expiresAt,
        privacyVisibility: "private",
        bio: "Isolated 24-hour guest session",
      })
      .where(eq(schema.users.id, createdUser.id));

    await seedIsolatedDemoUser(createdUser.id);
  }

  const redirectRes = NextResponse.redirect(new URL(safeNext, resolveExternalOrigin(request)));
  const setCookies =
    typeof signUpRes.headers.getSetCookie === "function"
      ? signUpRes.headers.getSetCookie()
      : [];
  if (setCookies.length > 0) {
    for (const cookieVal of setCookies) {
      redirectRes.headers.append("set-cookie", cookieVal);
    }
  } else {
    const rawCookie = signUpRes.headers.get("set-cookie");
    if (rawCookie) redirectRes.headers.set("set-cookie", rawCookie);
  }
  return redirectRes;
}

export async function GET(request: Request) {
  return createIsolatedDemoResponse(request);
}

export async function POST(request: Request) {
  return createIsolatedDemoResponse(request);
}
