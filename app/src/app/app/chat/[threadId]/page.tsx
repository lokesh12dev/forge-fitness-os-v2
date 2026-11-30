import Link from "next/link";
import { trainingRelationship } from "@/lib/personal-training";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { loadThread, type ChatActor } from "@/lib/human-chat";
import { ChatConversation } from "@/components/chat-conversation";

export default async function ClientConversation({ params }: { params: Promise<{ threadId: string }> }) {
  const user = await requireUser();
  if (user.isDemo) notFound();
  const { threadId } = await params;
  const actor: ChatActor = { id: user.id, side: "client" };
  const initial = await loadThread(actor, threadId);
  if (!initial) notFound();
  const training = await trainingRelationship(threadId, user.id, "client");
  return (
    <div className="mx-auto max-w-2xl space-y-2">
      {training && <Link href={`/app/chat/${threadId}/workouts`}
        className="inline-flex min-h-11 items-center text-accent-text">Coach workouts</Link>}
      <ChatConversation key={threadId} actor={actor} threadId={threadId} initial={initial} inbox="/app/chat" />
    </div>
  );
}
