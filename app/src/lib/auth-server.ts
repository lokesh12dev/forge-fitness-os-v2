import { createHash, randomUUID } from "node:crypto";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { twoFactor } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { authSchema, db, schema } from "@/db";
import { ensureBaseCatalogSeeded } from "@/db/seed-demo";
import { DEFAULT_PLAN_STATE } from "@/lib/plan-store";

function resolveAuthSecret(): string {
  const secret = process.env.BETTER_AUTH_SECRET?.trim() || process.env.AUTH_SECRET?.trim();
  if (secret && secret.length >= 32) return secret;
  if (
    process.env.NODE_ENV === "production" &&
    process.env.NEXT_PHASE !== "phase-production-build"
  ) {
    throw new Error("FATAL: BETTER_AUTH_SECRET (>=32 chars) must be set in production.");
  }
  const stable =
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "localhost-dev";
  return createHash("sha256").update(`forge-auth-dev:${stable}`).digest("hex");
}

function resolveTrustedOrigins(): string[] {
  const origins = new Set<string>(["http://127.0.0.1:3000"]);
  for (const raw of [process.env.NEXT_PUBLIC_APP_URL, process.env.BETTER_AUTH_URL]) {
    if (raw?.trim()) {
      try {
        origins.add(new URL(raw.trim()).origin);
      } catch {
        // ignore invalid origin
      }
    }
  }
  if (process.env.VERCEL_URL?.trim()) {
    origins.add(`https://${process.env.VERCEL_URL.trim()}`);
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim()) {
    origins.add(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL.trim()}`);
  }
  return [...origins];
}

const useSecureCookies = Boolean(
  process.env.VERCEL ||
    process.env.VERCEL_ENV === "production" ||
    process.env.BETTER_AUTH_URL?.startsWith("https://") ||
    process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://"),
);

export const auth = betterAuth({
  secret: resolveAuthSecret(),
  trustedOrigins: resolveTrustedOrigins(),
  database: drizzleAdapter(db, {
    provider: "sqlite",
    schema: authSchema,
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 12, // rotate/refresh twice daily on activity
    storeSessionInDatabase: true,
  },
  advanced: {
    useSecureCookies,
    defaultCookieAttributes: {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: useSecureCookies,
    },
  },
  user: {
    modelName: "user",
    additionalFields: {
      handle: { type: "string", required: false },
      initials: { type: "string", required: false },
      goal: { type: "string", required: false },
      isDemo: { type: "boolean", required: false, input: false },
      demoExpiresAt: { type: "date", required: false, input: false },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const emailPrefix = String(user.email || "athlete")
            .split("@")[0]
            .replace(/[^a-z0-9]/gi, "")
            .toLowerCase()
            .slice(0, 14) || "athlete";
          const candidate =
            typeof user.handle === "string" && user.handle.trim() && user.handle !== "athlete"
              ? user.handle.trim().toLowerCase()
              : `${emailPrefix}${randomUUID().slice(0, 4)}`;
          const [existing] = await db
            .select({ id: schema.users.id })
            .from(schema.users)
            .where(eq(schema.users.handle, candidate))
            .limit(1);
          const uniqueHandle = existing ? `${emailPrefix}_${randomUUID().slice(0, 5)}` : candidate;
          const displayName = String(user.name || emailPrefix).trim() || "Athlete";
          const initials =
            displayName
              .split(/\s+/)
              .map((part) => part[0] ?? "")
              .join("")
              .slice(0, 2)
              .toUpperCase() || "AT";
          return {
            data: {
              ...user,
              handle: uniqueHandle,
              initials,
            },
          };
        },
        after: async (user) => {
          await ensureBaseCatalogSeeded();
          await db
            .insert(schema.macroTargets)
            .values({
              userId: user.id,
              calories: 2600,
              protein: 160,
              carbs: 290,
              fat: 75,
              waterMl: 3000,
            })
            .onConflictDoNothing();
          await db
            .insert(schema.userScheduleStates)
            .values({
              userId: user.id,
              stateJson: JSON.stringify(DEFAULT_PLAN_STATE),
              updatedAt: new Date(),
            })
            .onConflictDoNothing();
        },
      },
    },
  },
  plugins: [twoFactor({ issuer: "FORGE" }), nextCookies()],
});
