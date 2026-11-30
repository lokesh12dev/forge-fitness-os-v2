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
  return <ChatConversation key={threadId} actor={actor} threadId={threadId} initial={initial} inbox="/app/chat" />;
}
