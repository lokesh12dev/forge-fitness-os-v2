import { requireUser } from "@/lib/auth";
import { getWorkspace } from "@/lib/queries";
import { CoachChat, type ChatMessage } from "@/components/coach-client";

export default async function CoachPage() {
  const user = await requireUser();
  const ws = await getWorkspace(user.id);

  const messages: ChatMessage[] = ws.coach.map((m) => ({
    id: m.id,
    role: m.role,
    content: m.content,
    createdAt: new Date(m.createdAt).getTime(),
  }));

  return (
    <CoachChat
      initialMessages={messages}
      firstName={user.name.split(" ")[0] || user.name}
    />
  );
}
