import { boolean, index, pgTable, text, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
import { courtBookings } from "./bookings.js";
import { matchRooms } from "./matches.js";
import { users } from "./users.js";

export const notifications = pgTable("notifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  matchRoomId: uuid("match_room_id").references(() => matchRooms.id),
  courtBookingId: uuid("court_booking_id").references(() => courtBookings.id),
  type: varchar("type", { length: 40 }).notNull(),
  title: varchar("title", { length: 160 }).notNull(),
  body: text("body").notNull(),
  readAt: timestamp("read_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  pushClaimedAt: timestamp("push_claimed_at", { withTimezone: true }),
  pushSentAt: timestamp("push_sent_at", { withTimezone: true }),
}, (table) => [index("notifications_push_pending_idx").on(table.pushSentAt, table.pushClaimedAt)]);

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
