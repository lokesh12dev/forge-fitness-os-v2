import { blob, index, integer, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { businessAccounts } from "./human-schema";
import { users } from "./schema";

export const gymListings = sqliteTable("gym_listings", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id").notNull().references(() => businessAccounts.userId, { onDelete: "cascade" }),
  city: text("city").notNull(),
  slug: text("slug").notNull(),
  name: text("name").notNull(),
  address: text("address").notNull(),
  latitude: real("latitude"),
  longitude: real("longitude"),
  ambience: text("ambience").notNull(),
  description: text("description").notNull(),
  whatsapp: text("whatsapp"),
  pricePaise: integer("price_paise").notNull(),
  staff: text("staff").notNull(),
  updatedAt: integer("updated_at").notNull(),
  verifiedAt: integer("verified_at"),
}, (table) => [
  uniqueIndex("gym_listings_path_idx").on(table.city, table.slug),
  index("gym_listings_owner_idx").on(table.ownerId),
  index("gym_listings_search_idx").on(table.verifiedAt, table.city, table.name),
]);

export const gymVisitSlots = sqliteTable("gym_visit_slots", {
  id: text("id").primaryKey(),
  gymId: text("gym_id").notNull().references(() => gymListings.id, { onDelete: "cascade" }),
  startsAt: integer("starts_at").notNull(),
  capacity: integer("capacity").notNull(),
  pricePaise: integer("price_paise").notNull(),
}, (table) => [uniqueIndex("gym_visit_slots_time_idx").on(table.gymId, table.startsAt)]);

export const gymVisits = sqliteTable("gym_visits", {
  id: text("id").primaryKey(),
  slotId: text("slot_id").notNull().references(() => gymVisitSlots.id, { onDelete: "cascade" }),
  memberId: text("member_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: integer("created_at").notNull(),
  cancelledAt: integer("cancelled_at"),
  checkedInAt: integer("checked_in_at"),
}, (table) => [
  uniqueIndex("gym_visits_one_member_idx").on(table.slotId, table.memberId),
  index("gym_visits_member_idx").on(table.memberId),
]);

export const gymReviews = sqliteTable("gym_reviews", {
  id: text("id").primaryKey(),
  gymId: text("gym_id").notNull().references(() => gymListings.id, { onDelete: "cascade" }),
  visitId: text("visit_id").notNull().references(() => gymVisits.id, { onDelete: "cascade" }),
  memberId: text("member_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  rating: integer("rating").notNull(),
  review: text("review").notNull(),
  createdAt: integer("created_at").notNull(),
}, (table) => [
  uniqueIndex("gym_reviews_member_idx").on(table.gymId, table.memberId),
  index("gym_reviews_recent_idx").on(table.gymId, table.createdAt),
]);

export const gymPromotions = sqliteTable("gym_promotions", {
  id: text("id").primaryKey(),
  gymId: text("gym_id").notNull().references(() => gymListings.id, { onDelete: "cascade" }),
  amountPaise: integer("amount_paise").notNull(),
  providerId: text("provider_id").unique(),
  checkoutUrl: text("checkout_url"),
  mode: text("mode", { enum: ["test", "live"] }).notNull(),
  createdAt: integer("created_at").notNull(),
  paidAt: integer("paid_at"),
  expiresAt: integer("expires_at"),
}, (table) => [index("gym_promotion_rank_idx").on(table.gymId, table.expiresAt)]);

export const gymTours = sqliteTable("gym_tours", {
  gymId: text("gym_id").primaryKey().references(() => gymListings.id, { onDelete: "cascade" }),
  asset: blob("asset", { mode: "buffer" }).notNull(),
  uploadedAt: integer("uploaded_at").notNull(),
  uploadedBy: text("uploaded_by").notNull(),
});
