import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

const DAY = 86_400_000;
export const PROMOTION_DAYS = 30;
export const MIN_PROMOTION_RUPEES = 100;
export const MAX_PROMOTION_RUPEES = 100_000;

export const paymentLink = z.object({
  id: z.string().regex(/^plink_[a-zA-Z0-9]+$/),
  reference_id: z.string(),
  short_url: z.url().refine((value) => {
    const url = new URL(value);
    return url.protocol === "https:" && (url.hostname === "rzp.io" || url.hostname === "razorpay.com");
  }),
  status: z.string(),
  currency: z.string(),
  amount: z.number().int(),
  amount_paid: z.number().int(),
});

export type ProviderPaymentLink = z.infer<typeof paymentLink>;

export function promotionProvider() {
  const key = process.env.RAZORPAY_KEY_ID?.trim();
  const secret = process.env.RAZORPAY_KEY_SECRET?.trim();
  const mode = key?.startsWith("rzp_live_") ? "live" : "test";
  if (!key || !secret || !/^rzp_(test|live)_[a-zA-Z0-9]+$/.test(key)) return null;
  const headers = { Authorization: "Basic " + Buffer.from(key + ":" + secret).toString("base64"), "Content-Type": "application/json" };

  async function request(path: string, body?: object) {
    const response = await fetch("https://api.razorpay.com/v1/payment_links" + path, {
      method: body ? "POST" : "GET",
      headers,
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error("Razorpay request failed");
    return paymentLink.parse(await response.json());
  }

  return {
    mode,
    create: (id: string, amount: number, returnUrl?: string) => request("", {
      amount, currency: "INR", reference_id: id, accept_partial: false,
      ...(returnUrl ? { callback_url: returnUrl, callback_method: "get" } : {}),
      notify: { sms: false, email: false }, reminder_enable: false,
      description: "FORGE gym promotion for 30 days", expire_by: Math.floor((Date.now() + DAY) / 1000),
    }),
    fetch: (id: string) => request("/" + encodeURIComponent(id)),
  } as const;
}

export function confirmedPayment(expected: {
  id: string;
  providerId: string | null;
  amountPaise: number;
}, payment: z.infer<typeof paymentLink>) {
  return payment.id === expected.providerId && payment.reference_id === expected.id &&
    payment.status === "paid" && payment.currency === "INR" &&
    payment.amount === expected.amountPaise && payment.amount_paid === expected.amountPaise;
}

export function promotionExpiresAt(now: number) {
  return now + PROMOTION_DAYS * DAY;
}


export function authenticRazorpayEvent(raw: string, signature: string | null, secret: string) {
  if (!signature || !/^[a-f0-9]{64}$/i.test(signature) || !secret) return false;
  return timingSafeEqual(createHmac("sha256", secret).update(raw).digest(), Buffer.from(signature, "hex"));
}
