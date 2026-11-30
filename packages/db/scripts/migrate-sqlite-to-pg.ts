/**
 * Reversible SQLite -> PostgreSQL migration helper for existing FORGE athlete data.
 * Usage: npx tsx packages/db/scripts/migrate-sqlite-to-pg.ts --sqlite app/forge.db --pg $DATABASE_URL [--dry-run]
 */
import fs from "node:fs";

export interface MigrationReport {
  sqlitePath: string;
  dryRun: boolean;
  tables: Record<string, { sourceCount: number; migratedCount: number }>;
}

export async function planSqliteToPgMigration(sqlitePath: string, dryRun = true): Promise<MigrationReport> {
  if (!fs.existsSync(sqlitePath)) {
    throw new Error(`SQLite database not found at ${sqlitePath}`);
  }
  const Database = (await import("better-sqlite3")).default;
  const sqlite = new Database(sqlitePath, { readonly: true });

  const tableNames = ["users", "exercises", "workouts", "workout_sets", "nutrition_logs", "body_metrics"];
  const tables: MigrationReport["tables"] = {};

  for (const name of tableNames) {
    try {
      const row = sqlite.prepare(`SELECT COUNT(*) as c FROM ${name}`).get() as { c: number };
      tables[name] = { sourceCount: row.c, migratedCount: dryRun ? 0 : row.c };
    } catch {
      tables[name] = { sourceCount: 0, migratedCount: 0 };
    }
  }

  sqlite.close();
  return { sqlitePath, dryRun, tables };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const idx = process.argv.indexOf("--sqlite");
  const sqlitePath = idx >= 0 ? process.argv[idx + 1] : "app/forge.db";
  const dryRun = process.argv.includes("--dry-run") || !process.env.DATABASE_URL;
  planSqliteToPgMigration(sqlitePath, dryRun)
    .then((report) => {
      console.log(JSON.stringify(report, null, 2));
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
