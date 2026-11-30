import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { getBusinessActor } from "@/lib/business-auth";
import { listingIsPublic } from "@/lib/marketplace";

export async function GET(_req: Request, { params }: { params: Promise<{ gymId: string }> }) {
  const id = z.uuid().safeParse((await params).gymId);
  if (!id.success) return new Response(null, { status: 404 });
  const find = (publicOnly: boolean) => db.select({ asset: schema.gymTours.asset, ownerId: schema.gymListings.ownerId })
    .from(schema.gymTours).innerJoin(schema.gymListings, eq(schema.gymListings.id, schema.gymTours.gymId))
    .where(and(eq(schema.gymTours.gymId, id.data), publicOnly ? listingIsPublic : undefined)).limit(1);
  const [published] = await find(true);
  let tour = published;
  if (!tour) {
    const actor = await getBusinessActor();
    if (!actor) return new Response(null, { status: 404 });
    const [draft] = await find(false);
    if (!draft || (actor.role !== "ADMIN" && (actor.role !== "OWNER" || draft.ownerId !== actor.id))) {
      return new Response(null, { status: 404 });
    }
    tour = draft;
  }
  return new Response(new Uint8Array(tour.asset), {
    headers: { "Content-Type": "model/gltf-binary", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
  });
}
