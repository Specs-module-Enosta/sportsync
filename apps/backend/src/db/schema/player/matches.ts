import { integer, numeric, pgTable, smallint, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { courtBookings } from "../venue/bookings.js";
import { sports } from "../public/sports.js";
import { users } from "../system/users.js";

export const matchRooms = pgTable("match_rooms", {
  id: uuid("id").primaryKey().defaultRandom(),
  hostUserId: uuid("host_user_id")
    .notNull()
    .references(() => users.id),
  courtBookingId: uuid("court_booking_id")
    .unique()
    .references(() => courtBookings.id),
  locationType: varchar("location_type", { length: 20 }).notNull().default("PARTNER_VENUE"),
  sportId: smallint("sport_id")
    .notNull()
    .references(() => sports.id),
  locationName: varchar("location_name", { length: 120 }).notNull(),
  locationAddress: text("location_address").notNull(),
  teamName: varchar("team_name", { length: 120 }).notNull().default(""),
  description: text("description").notNull().default(""),
  playType: varchar("play_type", { length: 20 }).notNull().default("FRIENDLY"),
  level: varchar("level", { length: 20 }).notNull().default("ANY"),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  minPlayers: smallint("min_players").notNull(),
  maxPlayers: smallint("max_players").notNull(),
  minLevel: numeric("min_level", { precision: 3, scale: 1 }).notNull(),
  maxLevel: numeric("max_level", { precision: 3, scale: 1 }).notNull(),
  cutoffAt: timestamp("cutoff_at", { withTimezone: true }).notNull(),
  holdMinutes: integer("hold_minutes"),
  settlementTimeoutMinutes: integer("settlement_timeout_minutes"),
  depositAmount: integer("deposit_amount"),
  courtPrice: integer("court_price"),
  settlementDeadline: timestamp("settlement_deadline", { withTimezone: true }),
  cancelReason: varchar("cancel_reason", { length: 255 }),
  closedAt: timestamp("closed_at", { withTimezone: true }),
  status: varchar("status", { length: 20 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  hiddenAt: timestamp("hidden_at", { withTimezone: true }),
  hiddenByUserId: uuid("hidden_by_user_id").references(() => users.id),
  hiddenReason: varchar("hidden_reason", { length: 500 }),
});

export const matchParticipants = pgTable("match_participants", {
  id: uuid("id").primaryKey().defaultRandom(),
  matchRoomId: uuid("match_room_id")
    .notNull()
    .references(() => matchRooms.id),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  status: varchar("status", { length: 20 }).notNull(),
  waitlistPosition: smallint("waitlist_position"),
  joinedAt: timestamp("joined_at", { withTimezone: true }).notNull(),
  holdExpiresAt: timestamp("hold_expires_at", { withTimezone: true }),
  leftAt: timestamp("left_at", { withTimezone: true }),
});

export const matchAttendance = pgTable("match_attendance", {
  id: uuid("id").primaryKey().defaultRandom(),
  matchParticipantId: uuid("match_participant_id")
    .notNull()
    .unique()
    .references(() => matchParticipants.id),
  attendanceStatus: varchar("attendance_status", { length: 20 }).notNull(),
  checkedByUserId: uuid("checked_by_user_id").references(() => users.id),
  checkedAt: timestamp("checked_at", { withTimezone: true }),
  note: varchar("note", { length: 255 }),
});

export const matchReviews = pgTable("match_reviews", {
  id: uuid("id").primaryKey().defaultRandom(),
  matchRoomId: uuid("match_room_id")
    .notNull()
    .references(() => matchRooms.id),
  reviewerParticipantId: uuid("reviewer_participant_id")
    .notNull()
    .references(() => matchParticipants.id),
  revieweeParticipantId: uuid("reviewee_participant_id")
    .notNull()
    .references(() => matchParticipants.id),
  rating: smallint("rating").notNull(),
  comment: text("comment"),
  recommendedLevel: numeric("recommended_level", { precision: 2, scale: 1 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  moderationStatus: varchar("moderation_status", { length: 20 }).notNull().default("VISIBLE"),
  moderationNote: varchar("moderation_note", { length: 500 }),
  moderatedAt: timestamp("moderated_at", { withTimezone: true }),
  moderatedByUserId: uuid("moderated_by_user_id").references(() => users.id),
});
