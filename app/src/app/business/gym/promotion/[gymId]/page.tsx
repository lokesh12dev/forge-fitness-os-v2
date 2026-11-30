import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq, getTableColumns, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { Button, Input } from "@/components/ui";
import { requireBusinessActor } from "@/lib/business-auth";
import { formatPrice, formatVisit } from "@/lib/marketplace";
import { MAX_PROMOTION_RUPEES, MIN_PROMOTION_RUPEES, promotionProvider } from "@/lib/gym-promotion";
import { createPromotion, verifyPromotion } from "./actions";

const messages = new Map([
  ["unavailable", "Promotion is unavailable for this listing."],
  ["provider-error", "The payment service did not respond. Try again."],
  ["pending", "Payment has not been confirmed."],
  ["confirmed", "Payment confirmed."],
]);

export default async function PromotionPage({ params, searchParams }: {
  params: Promise<{ gymId: string }>;
  searchParams: Promise<{ result?: string }>;
}) {
  const actor = await requireBusinessActor();
  const { gymId } = await params;
  if (actor.role !== "OWNER") notFound();
  const [gym] = await db.select({ name: schema.gymListings.name, verifiedAt: schema.gymListings.verifiedAt })
    .from(schema.gymListings).where(and(eq(schema.gymListings.id, gymId), eq(schema.gymListings.ownerId, actor.id))).limit(1);
  if (!gym) notFound();
  const campaigns = await db.select({
    ...getTableColumns(schema.gymPromotions),
    active: sql<boolean>`expires_at > ${Date.now()}`,
  }).from(schema.gymPromotions)
    .where(eq(schema.gymPromotions.gymId, gymId)).orderBy(desc(schema.gymPromotions.createdAt)).limit(30);
  const provider = promotionProvider();
  const { result } = await searchParams;
  return (
    <main className="mx-auto max-w-lg space-y-6 px-5 py-8">
      <Link href="/business/gym" className="inline-flex min-h-11 items-center text-accent-text">Gym listings</Link>
      <h1 className="text-[length:var(--font-title-size)] font-semibold tracking-tight">Promote gym</h1>
      <p>{gym.name}</p>
      {result && <p role="status">{messages.get(result)}</p>}
      {provider && gym.verifiedAt ? (
        <form action={createPromotion} className="space-y-3">
          <p className="text-fg-secondary">Higher payment ranks your gym higher among sponsored listings for 30 days.</p>
          {provider.mode === "test" && <p>Test payments stay out of live rankings.</p>}
          <input type="hidden" name="gym" value={gymId} />
          <Input label="Budget in rupees" name="amount" type="number" min={MIN_PROMOTION_RUPEES} max={MAX_PROMOTION_RUPEES} required />
          <Button type="submit">Continue to Razorpay</Button>
        </form>
      ) : <p className="text-fg-secondary">{gym.verifiedAt ? "Razorpay is not configured." : "Publish the listing before promoting it."}</p>}
      <ul className="space-y-4">
        {campaigns.map((campaign) => (
          <li key={campaign.id} className="space-y-2">
            <p>{formatPrice(campaign.amountPaise)} · {campaign.mode === "test" ? "Test" : "Live"}</p>
            {campaign.expiresAt ? <p>{campaign.active ? "Until " + formatVisit.format(campaign.expiresAt) : "Ended"}</p> : campaign.checkoutUrl && (
              <form action={verifyPromotion} className="flex flex-wrap items-center gap-3">
                <input type="hidden" name="gym" value={gymId} />
                <input type="hidden" name="promotion" value={campaign.id} />
                <a href={campaign.checkoutUrl} className="inline-flex min-h-11 items-center text-accent-text">Open checkout</a>
                <Button variant="secondary" type="submit">Verify payment</Button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}
