import QRCode from "qrcode";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createSignedGymPassToken, verifySignedGymPassToken } from "@/lib/gym-qr";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const membershipCode = `FRG-${user.id.replace(/[^a-zA-Z0-9]/g, "").slice(-6).toUpperCase()}`;
  const { token, expiresAt, payload } = createSignedGymPassToken({
    userId: user.id,
    membershipCode,
    tier: user.subscriptionTier || "pro",
  });

  const svg = await QRCode.toString(token, {
    type: "svg",
    margin: 1,
    width: 180,
    color: { dark: "#000000", light: "#FFFFFF" },
  });

  return NextResponse.json({
    ok: true,
    token,
    membershipCode,
    tier: payload.tier,
    expiresAt,
    svg,
  });
}

const VerifySchema = z.object({
  token: z.string().min(8).max(1024),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = VerifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ valid: false, reason: "Missing token" }, { status: 400 });
  }

  const result = verifySignedGymPassToken(parsed.data.token);
  if (!result.valid) {
    return NextResponse.json({ valid: false, reason: result.reason }, { status: 400 });
  }

  return NextResponse.json({
    valid: true,
    membershipCode: result.payload!.code,
    userId: result.payload!.uid,
    tier: result.payload!.tier,
    expiresAt: result.payload!.exp,
  });
}
