import { requireApiUser } from "@/lib/auth";
import { countUnread } from "@/lib/human-chat";

export async function GET() {
  const { user, response } = await requireApiUser();
  if (!user) return response;
  const count = user.isDemo ? 0 : await countUnread({ id: user.id, side: "client" });
  return Response.json({ count }, { headers: { "Cache-Control": "private, no-store" } });
}
