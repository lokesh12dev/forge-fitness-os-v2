import { and, eq, gt } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { requiresMfa } from "@forge/auth/rbac";
import { db, schema } from "@/db";
import { auth } from "@/lib/auth-server";

export const getBusinessActor = cache(async () => {
  const authSession = await auth.api.getSession({ headers: await headers() });
  if (!authSession) return null;

  const [actor] = await db.select({
    id: schema.users.id,
    role: schema.businessAccounts.role,
    twoFactorEnabled: schema.users.twoFactorEnabled,
    mfaVerified: schema.businessSessions.mfaVerified,
  })
    .from(schema.businessSessions)
    .innerJoin(schema.businessAccounts, eq(schema.businessAccounts.userId, authSession.user.id))
    .innerJoin(schema.users, eq(schema.users.id, schema.businessAccounts.userId))
    .where(and(
      eq(schema.businessSessions.sessionId, authSession.session.id),
      eq(schema.businessSessions.role, schema.businessAccounts.role),
      eq(schema.users.isDemo, false),
      gt(schema.businessSessions.expiresAt, Date.now()),
    ))
    .limit(1);

  if (!actor || (requiresMfa(actor.role) && (!actor.mfaVerified || !actor.twoFactorEnabled))) return null;
  return actor;
});

export async function requireBusinessActor() {
  const actor = await getBusinessActor();
  if (!actor) redirect("/business/login");
  return actor;
}
