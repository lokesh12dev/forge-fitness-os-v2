import { ListGroup, ListRow } from "@/components/ui";

export function ChatInbox({ threads, base, empty }: {
  threads: { id: string; name: string; unread: number }[];
  base: string;
  empty: string;
}) {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-[length:var(--font-title-size)] font-semibold tracking-tight">Inbox</h1>
      {threads.length ? (
        <ListGroup>
          {threads.map((thread) => (
            <ListRow key={thread.id} title={thread.name} href={base + "/" + thread.id}
              subtitle={thread.unread ? `${thread.unread} unread` : undefined} chevron />
          ))}
        </ListGroup>
      ) : <p className="text-fg-secondary">{empty}</p>}
    </div>
  );
}
