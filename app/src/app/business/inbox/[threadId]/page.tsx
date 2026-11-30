import { notFound } from "next/navigation";
import { requireBusinessActor } from "@/lib/business-auth";
import { loadThread, type ChatActor } from "@/lib/human-chat";
import { FOOD_DATABASE } from "@/lib/food-db";
import { ChatConversation } from "@/components/chat-conversation";

export default async function CoachConversation({ params }: { params: Promise<{ threadId: string }> }) {
  const user = await requireBusinessActor();
  if (user.role !== "TRAINER" && user.role !== "NUTRITIONIST") notFound();
  const { threadId } = await params;
  const actor: ChatActor = { id: user.id, side: "coach" };
  const initial = await loadThread(actor, threadId);
  if (!initial) notFound();
  return (
    <main className="px-5 py-8">
      <ChatConversation key={threadId} actor={actor} threadId={threadId} initial={initial} inbox="/business/inbox"
        foods={FOOD_DATABASE.map(({ id, name }) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name))} />
    </main>
  );
}
