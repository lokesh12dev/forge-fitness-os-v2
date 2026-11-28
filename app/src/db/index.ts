import fs from "node:fs";
import path from "node:path";
import { createClient, type Client } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as {
  __forgeLibsqlClient?: Client;
};

function resolveLocalDbUrl(): string {
  if (process.env.FORGE_DATABASE_URL?.trim()) {
    return process.env.FORGE_DATABASE_URL.trim();
  }
  if (process.env.DATABASE_URL?.trim()) {
    return process.env.DATABASE_URL.trim();
  }

  const cwd = process.cwd();
  const inApp = path.join(cwd, "forge.db");
  const fromRepoRoot = path.join(cwd, "app", "forge.db");

  if (fs.existsSync(inApp) || fs.existsSync(path.join(cwd, "src", "db", "schema.ts"))) {
    return `file:${inApp}`;
  }
  if (fs.existsSync(path.join(cwd, "app", "src", "db", "schema.ts"))) {
    return `file:${fromRepoRoot}`;
  }
  return `file:${inApp}`;
}

export function resolveDbConfig(): { url: string; authToken?: string; isRemote: boolean } {
  const tursoUrl = process.env.TURSO_DATABASE_URL?.trim();
  if (tursoUrl) {
    return {
      url: tursoUrl,
      authToken: process.env.TURSO_AUTH_TOKEN?.trim(),
      isRemote: true,
    };
  }
  return {
    url: resolveLocalDbUrl(),
    isRemote: false,
  };
}

function getClient(): Client {
  if (globalForDb.__forgeLibsqlClient) {
    return globalForDb.__forgeLibsqlClient;
  }
  if (process.env.VERCEL && !process.env.TURSO_DATABASE_URL?.trim() && !process.env.FORGE_DATABASE_URL?.trim()) {
    throw new Error(
      "TURSO_DATABASE_URL must be configured on Vercel deployments (ephemeral /tmp SQLite is disabled).",
    );
  }
  const cfg = resolveDbConfig();
  const client = createClient({
    url: cfg.url,
    authToken: cfg.authToken,
  });
  if (!cfg.isRemote) {
    void client.executeMultiple("PRAGMA busy_timeout = 8000;\nPRAGMA journal_mode = WAL;\nPRAGMA foreign_keys = ON;").catch(() => {});
  }
  if (process.env.NODE_ENV !== "production") {
    globalForDb.__forgeLibsqlClient = client;
  }
  return client;
}

export const sqliteClient = getClient();
export const db = drizzle(sqliteClient, { schema });
export const authSchema = {
  ...schema,
  user: schema.users,
  session: schema.authSessions,
  account: schema.authAccounts,
  verification: schema.authVerifications,
};
export { schema };
