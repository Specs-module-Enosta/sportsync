import { bigint, index, integer, pgTable, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
import { users } from "../system/users.js";
import { venues } from "./venues.js";

export const reconciliationStatements = pgTable("reconciliation_statements", {
  id: uuid("id").primaryKey().defaultRandom(),
  venueId: uuid("venue_id")
    .notNull()
    .references(() => venues.id),
  periodKey: varchar("period_key", { length: 10 }).notNull(),
  periodStart: timestamp("period_start", { withTimezone: true }).notNull(),
  periodEnd: timestamp("period_end", { withTimezone: true }).notNull(),
  bookingCount: integer("booking_count").notNull(),
  courtRevenue: bigint("court_revenue", { mode: "number" }).notNull(),
  serviceFeeRateBps: integer("service_fee_rate_bps").notNull(),
  serviceFee: bigint("service_fee", { mode: "number" }).notNull(),
  reconciliationAmount: bigint("reconciliation_amount", { mode: "number" }).notNull(),
  status: varchar("status", { length: 40 }).notNull(),
  partnerNote: varchar("partner_note", { length: 500 }),
  partnerActionAt: timestamp("partner_action_at", { withTimezone: true }),
  partnerActionByUserId: uuid("partner_action_by_user_id").references(() => users.id),
  disputeReason: varchar("dispute_reason", { length: 500 }),
  disputedAt: timestamp("disputed_at", { withTimezone: true }),
  resolution: varchar("resolution", { length: 20 }),
  resolutionNote: varchar("resolution_note", { length: 500 }),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  resolvedByUserId: uuid("resolved_by_user_id").references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("reconciliation_statements_venue_period_unique").on(table.venueId, table.periodKey),
  index("reconciliation_statements_status_idx").on(table.status),
]);
