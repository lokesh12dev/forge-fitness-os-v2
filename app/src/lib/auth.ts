import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { cache } from "react";
import { db, schema } from "@/db";
import { auth } from "@/lib/auth-server";

export const getCurrentUser = cache(async () => {
  try {
    const hdrs = await headers();
    const session = await auth.api.getSession({ headers: hdrs });
    if (!session?.user?.id) return null;

    const rows = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.id, session.user.id))
      .limit(1);
    const user = rows[0] ?? null;
    if (!user) return null;

    if (user.isDemo && user.demoExpiresAt && new Date(user.demoExpiresAt).getTime() <= Date.now()) {
      await db.delete(schema.authSessions).where(eq(schema.authSessions.userId, user.id));
      return null;
    }

    return user;
  } catch {
    return null;
  }
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export async function requireApiUser() {
  const user = await getCurrentUser();
  if (!user) {
    return {
      user: null,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    } as const;
  }
  return { user, response: null } as const;
}

export async function assertOwnerOrThrow<T extends { userId?: string | null; ownerId?: string | null }>(
  resource: T | null | undefined,
  userId: string,
): Promise<T> {
  if (!resource) {
    throw new Error("NOT_FOUND");
  }
  const owner = resource.userId ?? resource.ownerId;
  if (owner && owner !== userId) {
    throw new Error("FORBIDDEN");
  }
  return resource;
}
