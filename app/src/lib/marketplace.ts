import { and, eq, isNotNull, sql } from "drizzle-orm";
import { db, schema } from "@/db";

export const listingIsPublic = and(
  isNotNull(schema.gymListings.verifiedAt),
  sql`EXISTS (SELECT 1 FROM business_accounts WHERE user_id = ${schema.gymListings.ownerId} AND role = 'OWNER')`,
);

export async function findListing(city: string, slug: string) {
  const [listing] = await db.select().from(schema.gymListings)
    .where(and(listingIsPublic, eq(schema.gymListings.city, city), eq(schema.gymListings.slug, slug))).limit(1);
  return listing;
}

export function formatPrice(paise: number) {
  return paise === 0 ? "Free" : new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: paise % 100 === 0 ? 0 : 2,
  }).format(paise / 100);
}

export const formatVisit = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata",
});
