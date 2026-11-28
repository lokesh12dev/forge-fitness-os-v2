import "dotenv/config";
import type { Config } from "drizzle-kit";

const tursoUrl = process.env.TURSO_DATABASE_URL?.trim();
const localUrl = process.env.FORGE_DATABASE_URL?.trim() || "file:./forge.db";

export default (tursoUrl
  ? {
      schema: "./src/db/schema.ts",
      out: "./drizzle",
      dialect: "turso",
      dbCredentials: {
        url: tursoUrl,
        authToken: process.env.TURSO_AUTH_TOKEN,
      },
    }
  : {
      schema: "./src/db/schema.ts",
      out: "./drizzle",
      dialect: "sqlite",
      dbCredentials: {
        url: localUrl,
      },
    }) satisfies Config;
