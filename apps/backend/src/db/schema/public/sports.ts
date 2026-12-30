import { boolean, integer, pgTable, smallint, varchar } from "drizzle-orm/pg-core";

export const sports = pgTable("sports", {
  id: smallint("id").primaryKey().generatedByDefaultAsIdentity(),
  code: varchar("code", { length: 30 }).notNull().unique(),
  name: varchar("name", { length: 50 }).notNull(),
  isActive: boolean("is_active").notNull().default(true),
  defaultDepositAmount: integer("default_deposit_amount"),
  holdMinutes: integer("hold_minutes").default(10),
  cutoffMinutes: integer("cutoff_minutes"),
  settlementTimeoutMinutes: integer("settlement_timeout_minutes"),
});
