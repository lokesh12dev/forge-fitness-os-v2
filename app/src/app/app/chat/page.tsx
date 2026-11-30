import { ChatInbox } from "@/components/chat-inbox";
import { requireUser } from "@/lib/auth";
import { listThreads } from "@/lib/human-chat";

export default async function ClientInbox() {
  const user = await requireUser();
  const threads = user.isDemo ? [] : await listThreads({ id: user.id, side: "client" });
  return <ChatInbox threads={threads} base="/app/chat"
    empty={user.isDemo ? "Coach messaging is available with a client account." : "Assigned coaches appear here."} />;
}
