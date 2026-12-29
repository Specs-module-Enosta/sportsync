import { sql } from "drizzle-orm";
import { index, numeric, pgTable, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
import { users } from "../system/users.js";
import { courtSlots } from "./venues.js";

export const courtBookings = pgTable("court_bookings", {
  id: uuid("id").primaryKey().defaultRandom(),
  courtSlotId: uuid("court_slot_id")
    .notNull()
    .references(() => courtSlots.id),
  // Extra bookings of a match that covers several consecutive slots.
  // The first slot stays on match_rooms.court_booking_id; the others point here.
  matchRoomId: uuid("match_room_id"),
  bookedByUserId: uuid("booked_by_user_id")
    .notNull()
    .references(() => users.id),
  bookingType: varchar("booking_type", { length: 20 }).notNull(),
  status: varchar("status", { length: 20 }).notNull(),
  totalPrice: numeric("total_price", { precision: 12, scale: 2 }).notNull(),
  holdExpiresAt: timestamp("hold_expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  depositAmount: numeric("deposit_amount", { precision: 12, scale: 2 }).notNull().default("0"),
  guestName: varchar("guest_name", { length: 120 }),
  guestPhone: varchar("guest_phone", { length: 20 }),
  note: varchar("note", { length: 500 }),
  paymentMethod: varchar("payment_method", { length: 20 }),
  paymentStatus: varchar("payment_status", { length: 20 }),
}, (table) => [
  uniqueIndex("court_bookings_active_slot_unique")
    .on(table.courtSlotId)
    .where(sql`${table.status} IN ('PENDING_APPROVAL', 'APPROVED', 'CONFIRMED')`),
  index("court_bookings_match_room_idx").on(table.matchRoomId),
]);

// Manual CASH/BANK_TRANSFER records are assertions by the owner, not provider transactions.
export const bookingManualEvents = pgTable("booking_manual_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  bookingId: uuid("booking_id")
    .notNull()
    .references(() => courtBookings.id),
  actorUserId: uuid("actor_user_id")
    .notNull()
    .references(() => users.id),
  action: varchar("action", { length: 40 }).notNull(),
  paymentMethod: varchar("payment_method", { length: 20 }),
  amount: numeric("amount", { precision: 12, scale: 2 }),
  reference: varchar("reference", { length: 120 }),
  note: varchar("note", { length: 500 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index("booking_manual_events_booking_idx").on(table.bookingId)]);
