import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { authSessions, users } from "./schema";

export const businessRoles = ["TRAINER", "NUTRITIONIST", "STAFF", "OWNER", "ADMIN"] as const;

export const businessAccounts = sqliteTable("business_accounts", {
  userId: text("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  role: text("role", { enum: businessRoles }).notNull(),
});

export const businessSessions = sqliteTable("business_sessions", {
  sessionId: text("session_id").primaryKey().references(() => authSessions.id, { onDelete: "cascade" }),
  role: text("role", { enum: businessRoles }).notNull(),
  mfaVerified: integer("mfa_verified", { mode: "boolean" }).notNull(),
  expiresAt: integer("expires_at").notNull(),
});

export const authTwoFactors = sqliteTable("two_factor", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  secret: text("secret").notNull(),
  backupCodes: text("backup_codes").notNull(),
  verified: integer("verified", { mode: "boolean" }).default(true),
  failedVerificationCount: integer("failed_verification_count").default(0),
  lockedUntil: integer("locked_until", { mode: "timestamp_ms" }),
}, (table) => [uniqueIndex("two_factor_user_idx").on(table.userId)]);

export const coachingThreads = sqliteTable("coaching_threads", {
  id: text("id").primaryKey(),
  clientId: text("client_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  coachId: text("coach_id").notNull().references(() => businessAccounts.userId, { onDelete: "cascade" }),
  createdAt: integer("created_at").notNull(),
  revokedAt: integer("revoked_at"),
  clientReadThrough: integer("client_read_through").notNull().default(0),
  coachReadThrough: integer("coach_read_through").notNull().default(0),
}, (table) => [
  index("coaching_thread_client_idx").on(table.clientId),
  index("coaching_thread_coach_idx").on(table.coachId),
  uniqueIndex("coaching_pair_idx").on(table.coachId, table.clientId),
]);

export const coachingMessages = sqliteTable("coaching_messages", {
  sequence: integer("sequence").primaryKey({ autoIncrement: true }),
  threadId: text("thread_id").notNull().references(() => coachingThreads.id, { onDelete: "cascade" }),
  senderId: text("sender_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  sendKey: text("send_key").notNull(),
  body: text("body").notNull(),
  mealJson: text("meal_json"),
  mealConfirmedAt: integer("meal_confirmed_at"),
  createdAt: integer("created_at").notNull(),
}, (table) => [
  index("coaching_message_thread_idx").on(table.threadId, table.sequence),
  index("coaching_message_rate_idx").on(table.senderId, table.createdAt),
  uniqueIndex("coaching_send_key_idx").on(table.threadId, table.senderId, table.sendKey),
]);

export const coachingInvites = sqliteTable("coaching_invites", {
  id: text("id").primaryKey(),
  coachId: text("coach_id").notNull().references(() => businessAccounts.userId, { onDelete: "cascade" }),
  clientId: text("client_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: integer("created_at").notNull(),
}, (table) => [
  index("coaching_invites_client_idx").on(table.clientId),
  uniqueIndex("coaching_invite_pair_idx").on(table.coachId, table.clientId),
]);

export const coachingWorkouts = sqliteTable("coaching_workouts", {
  id: text("id").primaryKey(),
  threadId: text("thread_id").notNull().references(() => coachingThreads.id, { onDelete: "cascade" }),
  date: text("date").notNull(),
  name: text("name").notNull(),
  notes: text("notes").notNull(),
  exerciseJson: text("exercise_json").notNull(),
  createdAt: integer("created_at").notNull(),
}, (table) => [uniqueIndex("coaching_workouts_date_idx").on(table.threadId, table.date)]);
