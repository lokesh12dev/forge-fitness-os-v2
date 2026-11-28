import crypto from "node:crypto";

export interface GymPassPayload {
  uid: string;
  code: string;
  tier: string;
  bucket: number;
  exp: number;
}

const BUCKET_SEC = 60;

function getQrSigningSecret(): string {
  return (
    process.env.GYM_QR_SECRET?.trim() ||
    process.env.BETTER_AUTH_SECRET?.trim() ||
    process.env.AUTH_SECRET?.trim() ||
    "forge-dev-gym-qr-hmac-secret-change-in-production"
  );
}

function signPayload(encodedPayload: string): string {
  return crypto
    .createHmac("sha256", getQrSigningSecret())
    .update(encodedPayload)
    .digest("hex")
    .slice(0, 24);
}

/**
 * Generates a short-lived (60s bucket) signed QR check-in pass bound to the user's membership.
 */
export function createSignedGymPassToken(params: {
  userId: string;
  membershipCode: string;
  tier: string;
  nowMs?: number;
}): { token: string; expiresAt: number; payload: GymPassPayload } {
  const nowMs = params.nowMs ?? Date.now();
  const bucket = Math.floor(nowMs / (BUCKET_SEC * 1000));
  const exp = (bucket + 1) * BUCKET_SEC * 1000;
  const payload: GymPassPayload = {
    uid: params.userId,
    code: params.membershipCode,
    tier: params.tier,
    bucket,
    exp,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = signPayload(encoded);
  return {
    token: `FQR2:${encoded}.${sig}`,
    expiresAt: exp,
    payload,
  };
}

export function verifySignedGymPassToken(
  rawToken: string,
  options?: { nowMs?: number; maxClockSkewBuckets?: number },
): { valid: boolean; reason?: string; payload?: GymPassPayload } {
  const trimmed = rawToken.trim();
  if (!trimmed.startsWith("FQR2:")) {
    return { valid: false, reason: "Invalid QR prefix" };
  }
  const rest = trimmed.slice(5);
  const dotIdx = rest.lastIndexOf(".");
  if (dotIdx <= 0) {
    return { valid: false, reason: "Malformed signed token" };
  }
  const encoded = rest.slice(0, dotIdx);
  const sigHex = rest.slice(dotIdx + 1);
  const expected = signPayload(encoded);

  const a = Buffer.from(sigHex, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false, reason: "Signature mismatch" };
  }

  let payload: GymPassPayload;
  try {
    payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as GymPassPayload;
  } catch {
    return { valid: false, reason: "Unparseable payload" };
  }

  if (!payload.uid || !payload.code || typeof payload.bucket !== "number") {
    return { valid: false, reason: "Incomplete membership payload" };
  }

  const nowMs = options?.nowMs ?? Date.now();
  const currentBucket = Math.floor(nowMs / (BUCKET_SEC * 1000));
  const skew = options?.maxClockSkewBuckets ?? 1;
  if (Math.abs(currentBucket - payload.bucket) > skew) {
    return { valid: false, reason: "QR pass expired; rotate pass and retry" };
  }

  return { valid: true, payload };
}
