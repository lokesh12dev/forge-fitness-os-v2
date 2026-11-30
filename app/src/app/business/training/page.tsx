import Link from "next/link";
import { notFound } from "next/navigation";
import { Button, Input, ListGroup, ListRow } from "@/components/ui";
import { requireBusinessActor } from "@/lib/business-auth";
import { listThreads } from "@/lib/human-chat";
import { inviteTrainingClient } from "./actions";

export default async function PersonalTrainingPage({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const actor = await requireBusinessActor();
  if (actor.role !== "TRAINER") notFound();
  const threads = await listThreads({ id: actor.id, side: "coach" });
  const { result } = await searchParams;
  return (
    <main className="mx-auto max-w-xl space-y-6 px-5 py-8">
      <Link href="/business/inbox" className="inline-flex min-h-11 items-center text-accent-text">Inbox</Link>
      <h1 className="text-[length:var(--font-title-size)] font-semibold tracking-tight">Personal training</h1>
      <form action={inviteTrainingClient} className="space-y-3">
        <Input label="Client’s FORGE email" name="email" type="email" required />
        <Button type="submit">Invite</Button>
        {result === "invited" && <p role="status">An invite appears in Chat if the client has a FORGE account.</p>}
        {result === "invalid" && <p role="alert">Enter a valid email address.</p>}
      </form>
      {threads.length > 0 && <ListGroup title="Clients">
        {threads.map((thread) => (
          <ListRow key={thread.id} title={thread.name} href={`/business/training/${thread.id}`} chevron />
        ))}
      </ListGroup>}
    </main>
  );
}
