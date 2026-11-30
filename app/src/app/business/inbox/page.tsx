import Link from "next/link";
import { Button } from "@/components/ui";
import { signOut } from "@/app/actions";
import { ChatInbox } from "@/components/chat-inbox";
import { requireBusinessActor } from "@/lib/business-auth";
import { listThreads } from "@/lib/human-chat";

export default async function CoachInbox() {
  const actor = await requireBusinessActor();
  const coach = actor.role === "TRAINER" || actor.role === "NUTRITIONIST";
  const threads = coach ? await listThreads({ id: actor.id, side: "coach" }) : [];
  return (
    <main className="mx-auto max-w-2xl space-y-4 px-5 py-8">
      <ChatInbox threads={threads} base="/business/inbox"
        empty={coach ? "Assigned clients appear here." : "No coaching conversations for this role."} />
      {(actor.role === "OWNER" || actor.role === "ADMIN") && <Link href="/business/gym" className="inline-flex min-h-11 items-center text-accent-text">Gym listings</Link>}
      {actor.role === "TRAINER" && <Link href="/business/training" className="inline-flex min-h-11 items-center text-accent-text">Personal training</Link>}
      <form action={signOut}><Button type="submit" variant="secondary">Sign out</Button></form>
    </main>
  );
}
