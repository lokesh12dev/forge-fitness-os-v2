import { z } from "zod";

export const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().optional(),
  TURSO_DATABASE_URL: z.string().optional(),
  TURSO_AUTH_TOKEN: z.string().optional(),
  BETTER_AUTH_SECRET: z.string().optional(),
  BETTER_AUTH_URL: z.string().optional(),
  NEXT_PUBLIC_APP_URL: z.string().optional(),
  ALLOW_SANDBOX_IN_PROD: z.enum(["true", "false"]).optional().default("false"),
  FEATURE_WHATSAPP_REMINDERS: z.enum(["true", "false"]).optional().default("false"),
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  S3_ENDPOINT: z.string().optional(),
  S3_BUCKET: z.string().optional(),
  ABLY_API_KEY: z.string().optional(),
  RESEND_API_KEY: z.string().optional(),
});

export type ForgeEnv = z.infer<typeof EnvSchema>;

export function validateEnv(raw: Record<string, string | undefined> = process.env): ForgeEnv {
  const parsed = EnvSchema.parse(raw);
  if (parsed.NODE_ENV === "production") {
    if (!parsed.BETTER_AUTH_SECRET || parsed.BETTER_AUTH_SECRET.length < 32) {
      throw new Error("FATAL: BETTER_AUTH_SECRET (>=32 chars) is required in production.");
    }
    if (!parsed.DATABASE_URL && !parsed.TURSO_DATABASE_URL) {
      throw new Error("FATAL: DATABASE_URL or TURSO_DATABASE_URL is required in production.");
    }
  }
  return parsed;
}

export function assertNoFakeAdapterInProduction(adapterName: string, isFake: boolean): void {
  if (
    process.env.NODE_ENV === "production" &&
    isFake &&
    process.env.ALLOW_SANDBOX_IN_PROD !== "true"
  ) {
    throw new Error(`FATAL: Fake/sandbox adapter "${adapterName}" cannot run in production.`);
  }
}
