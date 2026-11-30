import { redirect } from "next/navigation";
import { requireBusinessActor } from "@/lib/business-auth";

export default async function BusinessPortalHome() {
  const actor = await requireBusinessActor();
  redirect(actor.role === "ADMIN" || actor.role === "OWNER" ? "/business/gym" : "/business/inbox");
}
