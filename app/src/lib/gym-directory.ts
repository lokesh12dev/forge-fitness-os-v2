import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";

export function directoryListings() {
  return db.select().from(schema.gymDirectory).orderBy(asc(schema.gymDirectory.id));
}

export async function findDirectoryListing(slug: string) {
  const [listing] = await db.select().from(schema.gymDirectory).where(eq(schema.gymDirectory.slug, slug)).limit(1);
  return listing ?? null;
}
