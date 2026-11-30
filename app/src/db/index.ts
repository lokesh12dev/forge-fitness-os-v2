import fs from "node:fs";
import path from "node:path";
import { createClient, type Client } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { readMigrationFiles } from "drizzle-orm/migrator";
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

function isolatedPreview(): boolean {
  if (process.env.FORGE_ISOLATED_PREVIEW !== "1" && process.env.VERCEL_ENV !== "preview") return false;
  if (process.env.VERCEL_ENV === "production") {
    throw new Error("Isolated preview storage is unavailable in production.");
  }
  return true;
}

export function resolveDbConfig(): { url: string; authToken?: string; isRemote: boolean } {
  if (isolatedPreview()) return { url: "file:/tmp/forge-preview.db", isRemote: false };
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
          path.join(process.cwd(), "drizzle"),
          path.join(process.cwd(), "app", "drizzle"),
        ];
        const folder = candidates.find((candidate) => fs.existsSync(path.join(candidate, "meta", "_journal.json")));
        if (!folder) throw new Error("Database migrations are missing from the application.");
        const migrations = readMigrationFiles({ migrationsFolder: folder });
        await rawBatch([
          "CREATE TABLE IF NOT EXISTS __drizzle_migrations (id SERIAL PRIMARY KEY, hash text NOT NULL, created_at numeric)",
          ...migrations.flatMap((migration) => [
            ...migration.sql.map((statement) => statement.trim()).filter(Boolean),
            { sql: "INSERT INTO __drizzle_migrations (hash, created_at) VALUES (?, ?)", args: [migration.hash, migration.folderMillis] },
          ]),
        ], "write");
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
  if (!isolatedPreview() && process.env.VERCEL && !process.env.TURSO_DATABASE_URL?.trim() && !process.env.FORGE_DATABASE_URL?.trim()) {
    return wrapClientWithAutoSchema(createClient({ url: "file:/tmp/forge.db" }), false);
  }
  const cfg = resolveDbConfig();
  const client = createClient({
    url: cfg.url,
    authToken: cfg.authToken,
  });
  if (isolatedPreview() || cfg.isRemote) {
    return wrapClientWithAutoSchema(client, cfg.isRemote);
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
  twoFactor: schema.authTwoFactors,
};
export { schema };
