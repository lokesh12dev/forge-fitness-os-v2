import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db, schema } from "@/db";
import { requireBusinessActor } from "@/lib/business-auth";

export const metadata = { title: "Directory requests · FORGE", robots: { index: false } };

export default async function DirectoryQueuePage() {
  const actor = await requireBusinessActor();
  if (actor.role !== "ADMIN") notFound();

  const pending = await db.select().from(schema.directoryRequests)
    .where(eq(schema.directoryRequests.state, "pending")).orderBy(desc(schema.directoryRequests.createdAt)).limit(100);

  return (
    <main className="mx-auto max-w-2xl space-y-6 px-5 py-8">
      <Link href="/business/gym" className="inline-flex min-h-11 items-center text-accent-text">Gym</Link>
      <h1 className="text-[length:var(--font-title-size)] font-semibold tracking-tight">Directory requests</h1>
      {pending.length === 0 ? <p className="text-fg-secondary">No pending requests.</p> : (
        <ul className="divide-y divide-divider">{pending.map((item) => (
          <li key={item.id} className="space-y-2 py-4">
            <h2 className="break-words font-semibold">{item.subject}</h2>
            <p className="text-fg-secondary">{item.kind === "claim" ? "Claim" : "Suggestion"} · Pending</p>
            <p className="whitespace-pre-wrap break-words">{item.details}</p>
          </li>
        ))}</ul>
      )}
    </main>
  );
}
