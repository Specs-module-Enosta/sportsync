import { boolean, doublePrecision, jsonb, numeric, pgTable, smallint, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { sports } from "../public/sports.js";
import { users } from "../system/users.js";

export const venues = pgTable("venues", {
  id: uuid("id").primaryKey().defaultRandom(),
  ownerUserId: uuid("owner_user_id")
    .notNull()
    .references(() => users.id),
  name: varchar("name", { length: 120 }).notNull(),
  address: text("address").notNull(),
  areaName: varchar("area_name", { length: 120 }).notNull(),
  city: varchar("city", { length: 120 }).notNull().default("Da Nang"),
  latitude: doublePrecision("latitude"),
  longitude: doublePrecision("longitude"),
  imageUrl: text("image_url"),
  imagePublicId: text("image_public_id"),
  status: varchar("status", { length: 20 }).notNull(),
  openTime: varchar("open_time", { length: 5 }).notNull().default("00:00"),
  closeTime: varchar("close_time", { length: 5 }).notNull().default("24:00"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  suspendedAt: timestamp("suspended_at", { withTimezone: true }),
  suspendedByUserId: uuid("suspended_by_user_id").references(() => users.id),
  suspensionReason: varchar("suspension_reason", { length: 500 }),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  reviewedByUserId: uuid("reviewed_by_user_id").references(() => users.id),
  reviewNote: varchar("review_note", { length: 500 }),
});

export const courts = pgTable("courts", {
  id: uuid("id").primaryKey().defaultRandom(),
  venueId: uuid("venue_id")
    .notNull()
    .references(() => venues.id),
  sportId: smallint("sport_id")
    .notNull()
    .references(() => sports.id),
  name: varchar("name", { length: 80 }).notNull(),
  surfaceType: varchar("surface_type", { length: 50 }),
  matchFormats: jsonb("match_formats").$type<string[]>().notNull().default([]),
  status: varchar("status", { length: 20 }).notNull(),
});

export const courtSlots = pgTable("court_slots", {
  id: uuid("id").primaryKey().defaultRandom(),
  courtId: uuid("court_id")
    .notNull()
    .references(() => courts.id),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  price: numeric("price", { precision: 12, scale: 2 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  // A locked slot is closed by the venue owner by hand. It accepts no booking and is hidden in public lists.
  lockedAt: timestamp("locked_at", { withTimezone: true }),
  lockReason: varchar("lock_reason", { length: 255 }),
  lockedByUserId: uuid("locked_by_user_id").references(() => users.id),
});

export type CourtScheduleDay = {
  dayOfWeek: number; openTime: string; closeTime: string; durationMinutes: number; price: number;
};

// No row means no opt-in. The schedule is replaced atomically; existing slots are never rewritten.
export const courtSchedules = pgTable("court_schedules", {
  courtId: uuid("court_id").primaryKey().references(() => courts.id),
  enabled: boolean("enabled").notNull().default(false),
  days: jsonb("days").$type<CourtScheduleDay[]>().notNull(),
  closedDates: jsonb("closed_dates").$type<string[]>().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
