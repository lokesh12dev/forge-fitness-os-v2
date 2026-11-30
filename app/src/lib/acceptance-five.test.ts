import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { gymModel } from "../../tests/fixtures/gym-model";
import { validGymTour } from "./gym-tour";
import { authenticRazorpayEvent, confirmedPayment, promotionExpiresAt } from "./gym-promotion";
import { getExerciseMediaUrls } from "./media-url";

describe("gym tour files", () => {
  it("accepts an original self-contained geometry model", () => {
    expect(validGymTour(gymModel())).toBe(true);
  });
  it("rejects a truncated model or matching extension alone", () => {
    expect(validGymTour(gymModel().subarray(0, 40))).toBe(false);
    expect(validGymTour(Buffer.from("fake model"))).toBe(false);
  });
});

describe("promotion payment verification", () => {
  const invoice = { id: "campaign", providerId: "plink_123", amountPaise: 50000 };
  const payment = {
    id: "plink_123", reference_id: "campaign", short_url: "https://rzp.io/checkout",
    status: "paid", currency: "INR", amount: 50000, amount_paid: 50000,
  };
  it("rejects tampering to the signed raw event", () => {
    const raw = JSON.stringify(payment);
    const secret = "test-only-signing-key";
    const signature = createHmac("sha256", secret).update(raw).digest("hex");
    expect(authenticRazorpayEvent(raw, signature, secret)).toBe(true);
    expect(authenticRazorpayEvent(raw + " ", signature, secret)).toBe(false);
    expect(authenticRazorpayEvent(raw, "zz", secret)).toBe(false);
  });
  it("requires a fully paid INR link tied to the exact campaign", () => {
    expect(confirmedPayment(invoice, payment)).toBe(true);
    expect(confirmedPayment(invoice, { ...payment, reference_id: "other" })).toBe(false);
    expect(confirmedPayment(invoice, { ...payment, status: "partially_paid" })).toBe(false);
    expect(confirmedPayment(invoice, { ...payment, amount_paid: 1 })).toBe(false);
    expect(confirmedPayment(invoice, { ...payment, currency: "USD" })).toBe(false);
    expect(promotionExpiresAt(0)).toBe(2_592_000_000);
  });
});

describe("bundled exercise media", () => {
  it("uses the original demonstration only for the named movement", () => {
    expect(getExerciseMediaUrls(undefined, "Push-Up").clipUrl).toBe("/forge-demos/push-up.mp4");
    expect(getExerciseMediaUrls(undefined, "Weighted push-up").clipUrl).toBeNull();
  });
});
