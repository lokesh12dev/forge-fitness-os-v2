import { check, index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import type { DirectoryGeocode, DirectoryRecord } from "../lib/directory-data";
import { users } from "./schema";

export const gymDirectory = sqliteTable("gym_directory", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  record: text("record", { mode: "json" }).$type<DirectoryRecord>().notNull(),
  geocode: text("geocode", { mode: "json" }).$type<DirectoryGeocode>(),
});

export const directoryRequests = sqliteTable("directory_requests", {
  id: text("id").primaryKey(),
  kind: text("kind", { enum: ["claim", "suggestion"] }).notNull(),
  listingId: text("listing_id").references(() => gymDirectory.id),
  submittedBy: text("submitted_by").notNull().references(() => users.id, { onDelete: "cascade" }),
  subject: text("subject").notNull(),
  details: text("details").notNull(),
  state: text("state", { enum: ["pending", "reviewed"] }).notNull().default("pending"),
  createdAt: integer("created_at").notNull(),
}, (t) => [
  index("directory_requests_queue_idx").on(t.state, t.createdAt),
  uniqueIndex("directory_requests_claimant_idx").on(t.listingId, t.submittedBy).where(sql`${t.kind} = 'claim'`),
  check("directory_requests_subject_type", sql`(${t.kind} = 'claim' AND ${t.listingId} IS NOT NULL) OR (${t.kind} = 'suggestion' AND ${t.listingId} IS NULL)`),
]);

export const demoGymDirectory = sqliteTable("demo_gym_directory", {
  id: text("id").primaryKey(),
  record: text("record", { mode: "json" }).$type<import("../lib/demo-gym-data").DemoGym>().notNull(),
});
