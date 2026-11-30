import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { demoMarketplaceEnabled } from "@/lib/demo-gym-data";

export async function listDemoGyms() {
  if (!demoMarketplaceEnabled()) return [];
  return db.select().from(schema.demoGymDirectory).orderBy(asc(schema.demoGymDirectory.id));
}

export async function findDemoGym(slug: string) {
  if (!demoMarketplaceEnabled()) return null;
  const [gym] = await db.select().from(schema.demoGymDirectory)
    .where(eq(schema.demoGymDirectory.id,slug)).limit(1);
  return gym?.record ?? null;
}
