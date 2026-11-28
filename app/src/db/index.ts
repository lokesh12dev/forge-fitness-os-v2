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

function wrapClientWithAutoSchema(client: Client, isRemote: boolean): Client {
  const rawExecute = client.execute.bind(client);
  const rawBatch = client.batch.bind(client);
  const rawExecuteMultiple = client.executeMultiple.bind(client);

  let initPromise: Promise<void> | null = null;
  const ensureSchema = () => {
    if (!initPromise) {
      initPromise = (async () => {
        if (!isRemote) {
          await rawExecuteMultiple("PRAGMA busy_timeout = 8000;\nPRAGMA journal_mode = WAL;\nPRAGMA foreign_keys = ON;");
        }
        const check = await rawExecute("SELECT name FROM sqlite_master WHERE type='table' AND name='users'");
        if (check.rows.length > 0) return;

        const candidates = [
          path.join(process.cwd(), "drizzle", "0000_absent_devos.sql"),
          path.join(process.cwd(), "app", "drizzle", "0000_absent_devos.sql"),
        ];
        for (const sqlPath of candidates) {
          if (fs.existsSync(/*turbopackIgnore: true*/ sqlPath)) {
            const sql = fs.readFileSync(/*turbopackIgnore: true*/ sqlPath, "utf8");
            const statements = sql
              .split("--> statement-breakpoint")
              .map((s) => s.trim())
              .filter(Boolean);
            for (const stmt of statements) {
              await rawExecute(stmt);
            }
            break;
          }
        }
      })().catch((err) => {
        initPromise = null;
        throw err;
      });
    }
    return initPromise;
  };

  client.execute = (async (...args: Parameters<Client["execute"]>) => {
    await ensureSchema();
    return rawExecute(...args);
  }) as Client["execute"];

  client.batch = (async (...args: Parameters<Client["batch"]>) => {
    await ensureSchema();
    return rawBatch(...args);
  }) as Client["batch"];

  client.executeMultiple = (async (...args: Parameters<Client["executeMultiple"]>) => {
    await ensureSchema();
    return rawExecuteMultiple(...args);
  }) as Client["executeMultiple"];

  return client;
}

function getClient(): Client {
  if (globalForDb.__forgeLibsqlClient) {
    return globalForDb.__forgeLibsqlClient;
  }
  // On Vercel without a remote DB, initialize /tmp/forge.db from Drizzle SQL
  // on first query (data resets on cold start). Set TURSO_DATABASE_URL for persistence.
  if (process.env.VERCEL && !process.env.TURSO_DATABASE_URL?.trim() && !process.env.FORGE_DATABASE_URL?.trim()) {
    return wrapClientWithAutoSchema(createClient({ url: "file:/tmp/forge.db" }), false);
  }
  const cfg = resolveDbConfig();
  const client = createClient({
    url: cfg.url,
    authToken: cfg.authToken,
  });
  if (cfg.isRemote) {
    return wrapClientWithAutoSchema(client, true);
  }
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
