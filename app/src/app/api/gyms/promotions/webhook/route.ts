import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { authenticRazorpayEvent, paymentLink, promotionProvider } from "@/lib/gym-promotion";
import { activatePromotion } from "@/lib/promotion-activation";

const event = z.object({
  event: z.literal("payment_link.paid"),
  payload: z.object({ payment_link: z.object({ entity: paymentLink }) }),
});

export async function POST(request: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  const provider = promotionProvider();
  if (!secret || !provider) return new Response(null, { status: 404 });
  const raw = await request.text();
  if (Buffer.byteLength(raw) > 65_536) return new Response(null, { status: 413 });
  if (!authenticRazorpayEvent(raw, request.headers.get("x-razorpay-signature"), secret)) {
    return new Response(null, { status: 401 });
  }
  let input: unknown;
  try {
    input = JSON.parse(raw);
  } catch {
    return new Response(null, { status: 400 });
  }
  const parsed = event.safeParse(input);
  if (!parsed.success) return new Response(null, { status: 204 });

  const payment = parsed.data.payload.payment_link.entity;
  const [campaign] = await db.select().from(schema.gymPromotions).where(and(
    eq(schema.gymPromotions.providerId, payment.id), eq(schema.gymPromotions.mode, provider.mode),
  )).limit(1);
  if (campaign) await activatePromotion(campaign, payment);
  return new Response(null, { status: 204 });
}
