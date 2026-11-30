"use server";

import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireBusinessActor } from "@/lib/business-auth";
import { MAX_PROMOTION_RUPEES, MIN_PROMOTION_RUPEES, promotionProvider } from "@/lib/gym-promotion";

import { activatePromotion } from "@/lib/promotion-activation";

async function ownerListing(raw: FormDataEntryValue | null) {
  const actor = await requireBusinessActor();
  const id = z.uuid().safeParse(raw);
  if (!id.success || actor.role !== "OWNER") redirect("/business/gym");
  const [gym] = await db.select().from(schema.gymListings).where(and(
    eq(schema.gymListings.id, id.data), eq(schema.gymListings.ownerId, actor.id),
  )).limit(1);
  if (!gym) redirect("/business/gym");
  return gym;
}

export async function createPromotion(form: FormData) {
  const gym = await ownerListing(form.get("gym"));
  const path = "/business/gym/promotion/" + gym.id;
  const amount = z.coerce.number().int().min(MIN_PROMOTION_RUPEES).max(MAX_PROMOTION_RUPEES).safeParse(form.get("amount"));
  const provider = promotionProvider();
  if (!provider || !amount.success || !gym.verifiedAt) redirect(path + "?result=unavailable");
  const id = randomUUID();
  const amountPaise = amount.data * 100;
  await db.insert(schema.gymPromotions).values({ id, gymId: gym.id, amountPaise, mode: provider.mode, createdAt: Date.now() });
  let checkout: string;
  try {
    const publicOrigin = process.env.NEXT_PUBLIC_APP_URL;
    const returnUrl = publicOrigin?.startsWith("https://") ? new URL(path, publicOrigin).href : undefined;
    const link = await provider.create(id, amountPaise, returnUrl);
    if (link.reference_id !== id || link.amount !== amountPaise || link.currency !== "INR") throw new Error("Unexpected payment link");
    await db.update(schema.gymPromotions).set({ providerId: link.id, checkoutUrl: link.short_url })
      .where(eq(schema.gymPromotions.id, id));
    checkout = link.short_url;
  } catch {
    redirect(path + "?result=provider-error");
  }
  redirect(checkout);
}

export async function verifyPromotion(form: FormData) {
  const gym = await ownerListing(form.get("gym"));
  const path = "/business/gym/promotion/" + gym.id;
  const id = z.uuid().safeParse(form.get("promotion"));
  const provider = promotionProvider();
  if (!id.success || !provider) redirect(path + "?result=unavailable");
  const [promotion] = await db.select().from(schema.gymPromotions).where(and(
    eq(schema.gymPromotions.id, id.data), eq(schema.gymPromotions.gymId, gym.id), eq(schema.gymPromotions.mode, provider.mode),
  )).limit(1);
  if (!promotion?.providerId) redirect(path + "?result=unavailable");
  if (promotion.paidAt) redirect(path + "?result=confirmed");
  let payment;
  try {
    payment = await provider.fetch(promotion.providerId);
  } catch {
    redirect(path + "?result=provider-error");
  }
  if (!await activatePromotion(promotion, payment)) redirect(path + "?result=pending");
  redirect(path + "?result=confirmed");
}
