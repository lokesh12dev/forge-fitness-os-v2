import { NextResponse } from "next/server";
import { resolveDbConfig, sqliteClient } from "@/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const cfg = resolveDbConfig();
  try {
    const res = await sqliteClient.execute(
      "SELECT name FROM sqlite_master WHERE type='table' AND name='users'",
    );
    return NextResponse.json({
      ok: true,
      db: cfg.isRemote ? "turso" : "sqlite",
      tablesReady: res.rows.length > 0,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        db: cfg.isRemote ? "turso" : "sqlite",
        error: err instanceof Error ? err.message : "Database unavailable",
      },
      { status: 500 },
    );
  }
}
