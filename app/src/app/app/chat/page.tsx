import { and, eq, gt } from "drizzle-orm";
import { db, schema } from "@/db";
import { Button } from "@/components/ui";
import { ChatInbox } from "@/components/chat-inbox";
import { requireUser } from "@/lib/auth";
import { listThreads } from "@/lib/human-chat";
import { INVITE_LIFETIME_MS } from "@/lib/personal-training";
import { acceptTrainingInvite } from "./training-actions";

export default async function ClientInbox() {
  const user = await requireUser();
  const [threads, invites] = user.isDemo ? [[], []] : await Promise.all([
    listThreads({ id: user.id, side: "client" }),
    db.select({ id: schema.coachingInvites.id, name: schema.users.name }).from(schema.coachingInvites)
      .innerJoin(schema.users, eq(schema.coachingInvites.coachId, schema.users.id))
      .innerJoin(schema.businessAccounts, eq(schema.coachingInvites.coachId, schema.businessAccounts.userId))
      .where(and(eq(schema.coachingInvites.clientId, user.id), eq(schema.businessAccounts.role, "TRAINER"),
        gt(schema.coachingInvites.createdAt, Date.now() - INVITE_LIFETIME_MS))).limit(20),
  ]);
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <ChatInbox threads={threads} base="/app/chat"
        empty={user.isDemo ? "Coach messaging is available with a client account." : "Assigned coaches appear here."} />
      {invites.length > 0 && <section className="space-y-3">
        <h2 className="text-[length:var(--font-heading-size)]">Training invites</h2>
        {invites.map((invite) => (
          <form action={acceptTrainingInvite} key={invite.id} className="space-y-2">
            <input type="hidden" name="invite" value={invite.id} />
            <p>{invite.name} can send you private workouts and coaching messages if you accept.</p>
            <Button type="submit" variant="secondary">Accept invite</Button>
          </form>
        ))}
      </section>}
    </div>
  );
}
