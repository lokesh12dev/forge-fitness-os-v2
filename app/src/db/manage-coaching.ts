import "dotenv/config";
import { randomUUID } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db, schema, sqliteClient } from "./index";

const command = z.union([
  z.tuple([z.literal("role"), z.email(), z.enum(schema.businessRoles)]),
  z.tuple([z.literal("assign"), z.email(), z.email()]),
  z.tuple([z.literal("revoke"), z.email(), z.email()]),
]);

async function member(email: string) {
  const [user] = await db.select({ id: schema.users.id })
    .from(schema.users)
    .where(and(eq(schema.users.email, email.toLowerCase()), eq(schema.users.isDemo, false)))
    .limit(1);
  if (!user) throw new Error("The account must sign up before it can be provisioned.");
  return user.id;
}

async function main() {
  const parsed = command.safeParse(process.argv.slice(2));
  if (!parsed.success) throw new Error(
    "Usage: npm run coaching -- role <account-email> <ROLE> | assign <client-email> <coach-email> | revoke <client-email> <coach-email>",
  );
  const [action, email, value] = parsed.data;
  const userId = await member(email);
  if (action === "role") {
    await db.batch([
      db.insert(schema.businessAccounts).values({ userId, role: value })
        .onConflictDoUpdate({ target: schema.businessAccounts.userId, set: { role: value } }),
      db.delete(schema.businessSessions).where(inArray(schema.businessSessions.sessionId,
        db.select({ id: schema.authSessions.id }).from(schema.authSessions)
          .where(eq(schema.authSessions.userId, userId)))),
    ]);
    console.log("Business access updated.");
    return;
  }

  const coachId = await member(value);
  if (userId === coachId) throw new Error("Choose two different accounts.");
  const pair = and(eq(schema.coachingThreads.clientId, userId), eq(schema.coachingThreads.coachId, coachId));
  if (action === "revoke") {
    const result = await db.update(schema.coachingThreads).set({ revokedAt: Date.now() }).where(pair);
    if (!result.rowsAffected) throw new Error("No assigned conversation exists for this pair.");
    console.log("Conversation access revoked.");
    return;
  }
  const [coach] = await db.select({ id: schema.businessAccounts.userId }).from(schema.businessAccounts)
    .where(and(eq(schema.businessAccounts.userId, coachId), inArray(schema.businessAccounts.role, ["TRAINER", "NUTRITIONIST"])))
    .limit(1);
  if (!coach) throw new Error("Assign a trainer or nutritionist role first.");
  await db.insert(schema.coachingThreads).values({
    id: randomUUID(), clientId: userId, coachId, createdAt: Date.now(),
  }).onConflictDoUpdate({
    target: [schema.coachingThreads.coachId, schema.coachingThreads.clientId], set: { revokedAt: null },
  });
  console.log("Conversation access granted.");
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
}).finally(() => sqliteClient.close());
