import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import { formatNumber, t } from "./i18n";
import { verifyCrmSyncSignature } from "@/app/api/crm-sync/route";

describe("Phase 5 i18n & CRM Sync", () => {
  it("translates core strings across en, hi, and ta and formats en-IN numbers", () => {
    expect(t("today", "en")).toBe("Today");
    expect(t("today", "hi")).toBe("आज");
    expect(t("today", "ta")).toBe("இன்று");
    expect(formatNumber(125000, "en")).toBe("1,25,000");
  });

  it("verifies HMAC-SHA256 CRM sync signatures and rejects missing/bad/stale requests", () => {
    const secret = "test-crm-secret-key";
    const nowMs = 1_700_000_000_000;
    const timestamp = String(nowMs);
    const rawBody = JSON.stringify({ userId: "u1", membershipStatus: "active" });
    const sig = crypto.createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex");

    expect(
      verifyCrmSyncSignature({ rawBody, timestamp, signature: sig, secret, nowMs }),
    ).toEqual({ ok: true });

    expect(
      verifyCrmSyncSignature({ rawBody, timestamp, signature: "bad-sig", secret, nowMs }).ok,
    ).toBe(false);

    expect(
      verifyCrmSyncSignature({
        rawBody,
        timestamp: String(nowMs - 10 * 60 * 1000),
        signature: sig,
        secret,
        nowMs,
      }).ok,
    ).toBe(false);
  });
});
