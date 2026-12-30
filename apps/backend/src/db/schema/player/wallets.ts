import { bigint, integer, numeric, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { courtBookings } from "../venue/bookings.js";
import { matchParticipants, matchRooms } from "./matches.js";
import { matchPayments } from "./payments.js";
import { users } from "../system/users.js";

export const wallets = pgTable("wallets", {
  id: uuid("id").primaryKey().defaultRandom(),
  walletType: varchar("wallet_type", { length: 20 }).notNull(),
  userId: uuid("user_id")
    .unique()
    .references(() => users.id),
  matchRoomId: uuid("match_room_id")
    .unique()
    .references(() => matchRooms.id),
  balance: numeric("balance", { precision: 12, scale: 2 }).notNull().default("0"),
  status: varchar("status", { length: 20 }).notNull().default("ACTIVE"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }),
});

export const walletTransactions = pgTable("wallet_transactions", {
  id: uuid("id").primaryKey().defaultRandom(),
  fromWalletId: uuid("from_wallet_id").references(() => wallets.id),
  toWalletId: uuid("to_wallet_id").references(() => wallets.id),
  initiatedByUserId: uuid("initiated_by_user_id")
    .notNull()
    .references(() => users.id),
  matchParticipantId: uuid("match_participant_id").references(() => matchParticipants.id),
  courtBookingId: uuid("court_booking_id").references(() => courtBookings.id),
  matchPaymentId: uuid("match_payment_id").references(() => matchPayments.id),
  transactionType: varchar("transaction_type", { length: 30 }).notNull(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  status: varchar("status", { length: 20 }).notNull(),
  description: varchar("description", { length: 255 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

export const walletTopups = pgTable("wallet_topups", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id),
  amount: integer("amount").notNull(),
  orderCode: bigint("order_code", { mode: "number" }).notNull().unique(),
  status: varchar("status", { length: 20 }).notNull(),
  checkoutUrl: text("checkout_url"),
  qrCode: text("qr_code"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  paidAt: timestamp("paid_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const walletTopupWebhooks = pgTable("wallet_topup_webhooks", {
  id: uuid("id").primaryKey().defaultRandom(),
  topupId: uuid("topup_id").notNull().references(() => walletTopups.id),
  eventKey: varchar("event_key", { length: 255 }).notNull().unique(),
  status: varchar("status", { length: 20 }).notNull().default("PROCESSED"),
  amount: integer("amount"),
  receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
  processedAt: timestamp("processed_at", { withTimezone: true }),
});
