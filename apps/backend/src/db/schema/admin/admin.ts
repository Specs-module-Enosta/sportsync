import { boolean, index, integer, jsonb, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { matchRooms } from "../player/matches.js";
import { reputationEvents } from "../player/reputation.js";
import { users } from "../system/users.js";

export const adminAuditLog = pgTable("admin_audit_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  actorUserId: uuid("actor_user_id").notNull().references(() => users.id),
  entityType: varchar("entity_type", { length: 40 }).notNull(),
  entityId: varchar("entity_id", { length: 64 }).notNull(),
  action: varchar("action", { length: 60 }).notNull(),
  note: varchar("note", { length: 500 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("admin_audit_log_entity_idx").on(table.entityType, table.entityId),
  index("admin_audit_log_created_at_idx").on(table.createdAt),
]);

export const violationReports = pgTable("violation_reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  reporterUserId: uuid("reporter_user_id").notNull().references(() => users.id),
  reportedUserId: uuid("reported_user_id").notNull().references(() => users.id),
  matchRoomId: uuid("match_room_id").references(() => matchRooms.id),
  category: varchar("category", { length: 40 }).notNull(),
  description: text("description").notNull(),
  status: varchar("status", { length: 30 }).notNull().default("PENDING"),
  resolutionNote: varchar("resolution_note", { length: 500 }),
  handledByUserId: uuid("handled_by_user_id").references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  closedAt: timestamp("closed_at", { withTimezone: true }),
}, (table) => [
  index("violation_reports_status_idx").on(table.status, table.createdAt),
]);

export const reputationAppeals = pgTable("reputation_appeals", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id),
  reputationEventId: uuid("reputation_event_id").references(() => reputationEvents.id),
  reason: varchar("reason", { length: 1000 }).notNull(),
  evidence: text("evidence"),
  status: varchar("status", { length: 20 }).notNull().default("PENDING"),
  decisionNote: varchar("decision_note", { length: 500 }),
  decidedByUserId: uuid("decided_by_user_id").references(() => users.id),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index("reputation_appeals_status_idx").on(table.status, table.createdAt),
]);

export type PlatformSettingsValues = {
  systemName: string;
  supportEmail: string;
  supportPhone: string;
  maintenanceStartAt: string | null;
  maintenanceEndAt: string | null;
  maintenanceMessage: string;
  paymentTimeoutMinutes: number | null;
  withdrawalCutoffHours: number | null;
  bookingCancelCutoffHours: number | null;
  sosPostingFee: number;
  cancellationPolicy: string;
};

export const platformSettings = pgTable("platform_settings", {
  id: boolean("id").primaryKey().default(true),
  systemName: varchar("system_name", { length: 120 }).notNull().default("SportSync"),
  supportEmail: varchar("support_email", { length: 255 }),
  supportPhone: varchar("support_phone", { length: 30 }),
  maintenanceStartAt: timestamp("maintenance_start_at", { withTimezone: true }),
  maintenanceEndAt: timestamp("maintenance_end_at", { withTimezone: true }),
  maintenanceMessage: text("maintenance_message").notNull().default(""),
  maintenanceActive: boolean("maintenance_active").notNull().default(false),
  paymentTimeoutMinutes: integer("payment_timeout_minutes"),
  withdrawalCutoffHours: integer("withdrawal_cutoff_hours"),
  bookingCancelCutoffHours: integer("booking_cancel_cutoff_hours"),
  sosPostingFee: integer("sos_posting_fee").notNull().default(10000),
  cancellationPolicy: text("cancellation_policy").notNull().default(""),
  draft: jsonb("draft").$type<PlatformSettingsValues | null>(),
  lastApplyNote: varchar("last_apply_note", { length: 500 }),
  lastAppliedAt: timestamp("last_applied_at", { withTimezone: true }),
  lastAppliedByUserId: uuid("last_applied_by_user_id").references(() => users.id),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  updatedByUserId: uuid("updated_by_user_id").references(() => users.id),
});
