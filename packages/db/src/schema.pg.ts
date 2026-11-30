import { sql } from "drizzle-orm";
import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", [
  "CLIENT",
  "TRAINER",
  "NUTRITIONIST",
  "STAFF",
  "OWNER",
  "ADMIN",
]);

export const gymVerificationStatusEnum = pgEnum("gym_verification_status", [
  "DRAFT",
  "PENDING_VERIFICATION",
  "VERIFIED",
  "REJECTED",
]);

export const promotionTierEnum = pgEnum("promotion_tier", [
  "FREE",
  "BOOST",
  "PREMIUM",
  "SPOTLIGHT",
]);

export const bookingStatusEnum = pgEnum("booking_status", [
  "PENDING",
  "CONFIRMED",
  "CHECKED_IN",
  "CANCELLED",
  "REFUNDED",
]);

export const threadKindEnum = pgEnum("thread_kind", [
  "CLIENT_TRAINER",
  "CLIENT_NUTRITIONIST",
  "CLIENT_GYM",
  "STAFF_GROUP",
]);

export const messageTypeEnum = pgEnum("message_type", [
  "TEXT",
  "IMAGE",
  "VIDEO",
  "VOICE",
  "DOCUMENT",
  "CARD",
]);

/* ─────────────────────────── AUTH & USERS ─────────────────────────── */

export const users = pgTable(
  "users",
  {
    id: text("id").primaryKey(),
    email: text("email").notNull(),
    phone: text("phone"),
    emailVerified: boolean("email_verified").notNull().default(false),
    passwordHash: text("password_hash"),
    name: text("name").notNull(),
    role: userRoleEnum("role").notNull().default("CLIENT"),
    mfaEnabled: boolean("mfa_enabled").notNull().default(false),
    mfaSecretEncrypted: text("mfa_secret_encrypted"),
    isDemo: boolean("is_demo").notNull().default(false),
    demoExpiresAt: timestamp("demo_expires_at", { withTimezone: true }),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("pg_users_email_idx").on(t.email)],
);

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    mfaVerified: boolean("mfa_verified").notNull().default(false),
    deviceLabel: text("device_label"),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("pg_sessions_token_idx").on(t.tokenHash),
    index("pg_sessions_user_idx").on(t.userId),
  ],
);

export const clientProfiles = pgTable("client_profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  handle: text("handle").notNull(),
  goal: text("goal").notNull().default("hypertrophy"),
  experience: text("experience").notNull().default("intermediate"),
  weightKg: doublePrecision("weight_kg").notNull().default(75),
  heightCm: doublePrecision("height_cm").notNull().default(175),
  unitPref: text("unit_pref").notNull().default("kg"),
  timezone: text("timezone").notNull().default("Asia/Kolkata"),
  isMinor: boolean("is_minor").notNull().default(false),
  parentalConsentVerified: boolean("parental_consent_verified").notNull().default(false),
  medicalRedFlagCleared: boolean("medical_red_flag_cleared").notNull().default(true),
  intakeJson: jsonb("intake_json").$type<Record<string, unknown>>().default({}),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const trainerProfiles = pgTable("trainer_profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  bio: text("bio").notNull().default(""),
  certifications: jsonb("certifications").$type<string[]>().notNull().default([]),
  specialties: jsonb("specialties").$type<string[]>().notNull().default([]),
  languages: jsonb("languages").$type<string[]>().notNull().default(["English"]),
  experienceYears: integer("experience_years").notNull().default(1),
  maxActiveClients: integer("max_active_clients").notNull().default(25),
  isAvailable: boolean("is_available").notNull().default(true),
  awayMessage: text("away_message"),
  avgReplySeconds: integer("avg_reply_seconds").notNull().default(900),
  ratingAvg: doublePrecision("rating_avg").notNull().default(0),
  ratingCount: integer("rating_count").notNull().default(0),
});

/* ─────────────────────────── TRAINER-CLIENT CONSENT ─────────────────────────── */

export const trainerClientLinks = pgTable(
  "trainer_client_links",
  {
    id: text("id").primaryKey(),
    trainerId: text("trainer_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    clientId: text("client_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("PENDING"), // PENDING | ACTIVE | REVOKED
    shareWorkouts: boolean("share_workouts").notNull().default(true),
    shareNutrition: boolean("share_nutrition").notNull().default(true),
    shareBodyMetrics: boolean("share_body_metrics").notNull().default(false),
    shareFormClips: boolean("share_form_clips").notNull().default(true),
    shareProgressPhotos: boolean("share_progress_photos").notNull().default(false),
    privateCoachNotes: text("private_coach_notes").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("pg_tcl_pair_idx").on(t.trainerId, t.clientId),
    index("pg_tcl_client_idx").on(t.clientId),
  ],
);

/* ─────────────────────────── CHAT (WHATSAPP-STYLE) ─────────────────────────── */

export const threads = pgTable("threads", {
  id: text("id").primaryKey(),
  kind: threadKindEnum("kind").notNull(),
  gymId: text("gym_id"),
  title: text("title").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  lastMessageAt: timestamp("last_message_at", { withTimezone: true }).notNull().defaultNow(),
});

export const threadMembers = pgTable(
  "thread_members",
  {
    id: text("id").primaryKey(),
    threadId: text("thread_id")
      .notNull()
      .references(() => threads.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    muted: boolean("muted").notNull().default(false),
    lastReadSeq: integer("last_read_seq").notNull().default(0),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("pg_tm_thread_user_idx").on(t.threadId, t.userId)],
);

export const messages = pgTable(
  "messages",
  {
    id: text("id").primaryKey(),
    threadId: text("thread_id")
      .notNull()
      .references(() => threads.id, { onDelete: "cascade" }),
    senderId: text("sender_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    seq: integer("seq").notNull(),
    idempotencyKey: text("idempotency_key").notNull(),
    type: messageTypeEnum("type").notNull().default("TEXT"),
    body: text("body").notNull().default(""),
    cardPayload: jsonb("card_payload").$type<Record<string, unknown>>(),
    replyToId: text("reply_to_id"),
    pinned: boolean("pinned").notNull().default(false),
    editedAt: timestamp("edited_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("pg_messages_thread_created_idx").on(t.threadId, t.createdAt),
    uniqueIndex("pg_messages_idem_idx").on(t.threadId, t.idempotencyKey),
  ],
);

export const cannedReplies = pgTable("canned_replies", {
  id: text("id").primaryKey(),
  coachId: text("coach_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  shortcut: text("shortcut").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ─────────────────────────── GYM MARKETPLACE ─────────────────────────── */

export const gyms = pgTable(
  "gyms",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    city: text("city").notNull(),
    name: text("name").notNull(),
    locality: text("locality").notNull(),
    address: text("address").notNull(),
    whatsappPhone: text("whatsapp_phone"),
    gstNumber: text("gst_number"),
    verificationStatus: gymVerificationStatusEnum("verification_status")
      .notNull()
      .default("DRAFT"),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    // PostGIS spatial point stored alongside lat/lng for radius queries
    priceFromInr: integer("price_from_inr").notNull().default(1500),
    ratingAvg: doublePrecision("rating_avg").notNull().default(0),
    ratingCount: integer("rating_count").notNull().default(0),
    ambienceTags: jsonb("ambience_tags").$type<string[]>().notNull().default([]),
    amenities: jsonb("amenities").$type<string[]>().notNull().default([]),
    womenOnlyHours: text("women_only_hours"),
    has3dTour: boolean("has_3d_tour").notNull().default(false),
    tourAssetUrl: text("tour_asset_url"),
    promotionTier: promotionTierEnum("promotion_tier").notNull().default("FREE"),
    paidBoostScore: doublePrecision("paid_boost_score").notNull().default(0),
    published: boolean("published").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("pg_gyms_city_slug_idx").on(t.city, t.slug),
    index("pg_gyms_city_pub_idx").on(t.city, t.published),
  ],
);

export const gymStaff = pgTable(
  "gym_staff",
  {
    id: text("id").primaryKey(),
    gymId: text("gym_id")
      .notNull()
      .references(() => gyms.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: userRoleEnum("role").notNull().default("STAFF"),
    title: text("title").notNull().default("Coach"),
  },
  (t) => [uniqueIndex("pg_gym_staff_unique").on(t.gymId, t.userId)],
);

export const pricingPlans = pgTable("pricing_plans", {
  id: text("id").primaryKey(),
  gymId: text("gym_id")
    .notNull()
    .references(() => gyms.id, { onDelete: "cascade" }),
  version: integer("version").notNull().default(1),
  name: text("name").notNull(),
  kind: text("kind").notNull(), // DAY_PASS | MONTHLY | QUARTERLY | ANNUAL | TRIAL
  priceInr: integer("price_inr").notNull(),
  gstBps: integer("gst_bps").notNull().default(1800),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const bookings = pgTable(
  "bookings",
  {
    id: text("id").primaryKey(),
    gymId: text("gym_id")
      .notNull()
      .references(() => gyms.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    planId: text("plan_id").references(() => pricingPlans.id),
    slotDate: text("slot_date").notNull(),
    slotTime: text("slot_time").notNull(),
    status: bookingStatusEnum("status").notNull().default("PENDING"),
    amountInr: integer("amount_inr").notNull(),
    qrToken: text("qr_token").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("pg_booking_no_double_idx").on(t.gymId, t.userId, t.slotDate, t.slotTime),
    index("pg_bookings_user_idx").on(t.userId),
  ],
);

export const reviews = pgTable(
  "reviews",
  {
    id: text("id").primaryKey(),
    gymId: text("gym_id")
      .notNull()
      .references(() => gyms.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    bookingId: text("booking_id")
      .notNull()
      .references(() => bookings.id),
    ratingOverall: integer("rating_overall").notNull(),
    ratingEquipment: integer("rating_equipment").notNull(),
    ratingCleanliness: integer("rating_cleanliness").notNull(),
    ratingTrainers: integer("rating_trainers").notNull(),
    ratingValue: integer("rating_value").notNull(),
    comment: text("comment").notNull(),
    ownerReply: text("owner_reply"),
    helpfulCount: integer("helpful_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("pg_reviews_verified_once_idx").on(t.gymId, t.userId)],
);

/* ─────────────────────────── AUDIT & COMPLIANCE ─────────────────────────── */

export const consentRecords = pgTable(
  "consent_records",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    purpose: text("purpose").notNull(), // HEALTH_DATA | COACH_SHARE | WHATSAPP_REMINDERS
    granted: boolean("granted").notNull(),
    noticeVersion: text("notice_version").notNull().default("2026-01"),
    ipAddress: text("ip_address"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("pg_consent_user_idx").on(t.userId)],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: text("id").primaryKey(),
    actorId: text("actor_id").references(() => users.id, { onDelete: "set null" }),
    actorRole: text("actor_role").notNull(),
    action: text("action").notNull(),
    targetType: text("target_type").notNull(),
    targetId: text("target_id").notNull(),
    reason: text("reason"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}),
    ipAddress: text("ip_address"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("pg_audit_actor_idx").on(t.actorId),
    index("pg_audit_created_idx").on(t.createdAt),
  ],
);

export const POSTGIS_EXTENSION_SQL = sql`CREATE EXTENSION IF NOT EXISTS postgis;`;
