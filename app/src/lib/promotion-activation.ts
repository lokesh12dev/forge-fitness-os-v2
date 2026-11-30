import { and, eq, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { confirmedPayment, promotionExpiresAt, type ProviderPaymentLink } from "@/lib/gym-promotion";

export async function activatePromotion(campaign: typeof schema.gymPromotions.$inferSelect, payment: ProviderPaymentLink) {
  if (!confirmedPayment(campaign, payment)) return false;
  if (campaign.paidAt) return true;

  const paidAt = Date.now();
  await db.update(schema.gymPromotions).set({ paidAt, expiresAt: promotionExpiresAt(paidAt) })
    .where(and(eq(schema.gymPromotions.id, campaign.id), isNull(schema.gymPromotions.paidAt)));
  return true;
}
