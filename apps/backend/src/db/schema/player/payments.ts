import { bigint, integer, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { matchParticipants, matchRooms } from "./matches.js";
import { users } from "../system/users.js";

export const matchPayments = pgTable("match_payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  matchRoomId: uuid("match_room_id").notNull().references(() => matchRooms.id),
  userId: uuid("user_id").notNull().references(() => users.id),
  matchParticipantId: uuid("match_participant_id").references(() => matchParticipants.id),
  kind: varchar("kind", { length: 20 }).notNull(),
  amount: integer("amount").notNull(),
  orderCode: bigint("order_code", { mode: "number" }).notNull().unique(),
  status: varchar("status", { length: 20 }).notNull(),
  checkoutUrl: text("checkout_url"),
  qrCode: text("qr_code"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  paidAt: timestamp("paid_at", { withTimezone: true }),
  method: varchar("method", { length: 20 }).notNull().default("PAYOS"),
  refundedAmount: integer("refunded_amount").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const matchPaymentWebhooks = pgTable("match_payment_webhooks", {
  id: uuid("id").primaryKey().defaultRandom(),
  paymentId: uuid("payment_id").notNull().references(() => matchPayments.id),
  eventKey: varchar("event_key", { length: 255 }).notNull().unique(),
  status: varchar("status", { length: 20 }).notNull().default("PROCESSED"),
  amount: integer("amount"),
  receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
  processedAt: timestamp("processed_at", { withTimezone: true }),
});

export const matchRefunds = pgTable("match_refunds", {
  id: uuid("id").primaryKey().defaultRandom(),
  paymentId: uuid("payment_id").notNull().unique().references(() => matchPayments.id),
  matchRoomId: uuid("match_room_id").notNull().references(() => matchRooms.id),
  userId: uuid("user_id").notNull().references(() => users.id),
  amount: integer("amount").notNull(),
  reason: varchar("reason", { length: 255 }).notNull(),
  status: varchar("status", { length: 20 }).notNull().default("PENDING"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  reconciliationStatus: varchar("reconciliation_status", { length: 20 }).notNull().default("NONE"),
  reconciliationNote: varchar("reconciliation_note", { length: 500 }),
  reconciliationRequestedAt: timestamp("reconciliation_requested_at", { withTimezone: true }),
  reconciliationRequestedByUserId: uuid("reconciliation_requested_by_user_id").references(() => users.id),
  reconciliationResolvedAt: timestamp("reconciliation_resolved_at", { withTimezone: true }),
  reconciliationResolvedByUserId: uuid("reconciliation_resolved_by_user_id").references(() => users.id),
});

export const matchAuditLog = pgTable("match_audit_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  matchRoomId: uuid("match_room_id").notNull().references(() => matchRooms.id),
  actorUserId: uuid("actor_user_id").references(() => users.id),
  action: varchar("action", { length: 50 }).notNull(),
  details: text("details"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
