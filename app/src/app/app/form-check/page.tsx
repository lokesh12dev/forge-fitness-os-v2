import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { ListGroup, ListRow } from "@/components/ui";

export default async function FormCheckPage() {
  const user = await requireUser();
  const history = await db.select({
    id: schema.formCheckSessions.id,
    lift: schema.formCheckSessions.lift,
    date: schema.formCheckSessions.createdAt,
  }).from(schema.formCheckSessions)
    .where(eq(schema.formCheckSessions.userId, user.id))
    .orderBy(desc(schema.formCheckSessions.createdAt))
    .limit(30);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-[length:var(--font-title-size)] font-semibold tracking-tight">Form review</h1>
      <p className="text-fg-secondary">Video sharing is unavailable.</p>
      <Link href="/app/chat" className="inline-flex min-h-11 items-center text-accent-text">Message your coach</Link>
      {history.length > 0 && (
        <ListGroup title="Saved form records">
          {history.map((record) => <ListRow key={record.id} title={record.lift}
            subtitle={new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: user.timezone }).format(record.date)} />)}
        </ListGroup>
      )}
    </div>
  );
}
