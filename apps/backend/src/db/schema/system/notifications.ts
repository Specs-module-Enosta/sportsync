import { boolean, index, pgTable, text, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
import { courtBookings } from "../venue/bookings.js";
import { matchRooms } from "../player/matches.js";
import { users } from "./users.js";

export const notifications = pgTable("notifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  matchRoomId: uuid("match_room_id").references(() => matchRooms.id),
  courtBookingId: uuid("court_booking_id").references(() => courtBookings.id),
  type: varchar("type", { length: 40 }).notNull(),
  category: varchar("category", { length: 40 }).notNull().default("SYSTEM"),
  entityType: varchar("entity_type", { length: 40 }),
  entityId: varchar("entity_id", { length: 120 }),
  targetUrl: varchar("target_url", { length: 512 }),
  dedupeKey: varchar("dedupe_key", { length: 180 }),
  title: varchar("title", { length: 160 }).notNull(),
  body: text("body").notNull(),
  readAt: timestamp("read_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  pushClaimedAt: timestamp("push_claimed_at", { withTimezone: true }),
  pushSentAt: timestamp("push_sent_at", { withTimezone: true }),
}, (table) => [
  index("notifications_push_pending_idx").on(table.pushSentAt, table.pushClaimedAt),
  index("notifications_user_created_idx").on(table.userId, table.createdAt),
  index("notifications_user_unread_idx").on(table.userId, table.readAt, table.createdAt),
  uniqueIndex("notifications_dedupe_key_unique").on(table.dedupeKey),
]);

export const fcmDeviceTokens = pgTable("fcm_device_tokens", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  token: text("token").notNull(),
  deviceLabel: varchar("device_label", { length: 120 }),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  lastUsedAt: timestamp("last_used_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("fcm_device_tokens_token_unique").on(table.token),
  index("fcm_device_tokens_user_active_idx").on(table.userId, table.active),
]);
