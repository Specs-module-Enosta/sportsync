import { sql } from "drizzle-orm";
import {
  check,
  integer,
  numeric,
  pgTable,
  smallint,
  timestamp,
  uuid,
  boolean,
  text,
  varchar,
} from "drizzle-orm/pg-core";
import { matchReviews } from "../player/matches.js";
import { sports } from "../public/sports.js";

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: varchar("email", { length: 255 }).unique(),
    username: varchar("username", { length: 30 }).unique(),
    authVersion: integer("auth_version").notNull().default(0),
    passwordHash: varchar("password_hash", { length: 255 }).notNull(),
    phone: varchar("phone", { length: 20 }).unique(),
    displayName: varchar("display_name", { length: 80 }).notNull().default(""),
    bio: text("bio").notNull().default(""),
    readyToPlay: boolean("ready_to_play").notNull().default(false),
    role: varchar("role", { length: 30 }).notNull().default("PLAYER"),
    status: varchar("status", { length: 20 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    reputationScore: smallint("reputation_score").notNull().default(85),
    reputationUpdatedAt: timestamp("reputation_updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }),
  },
  (t) => [
    check(
      "users_reputation_score_check",
      sql`${t.reputationScore} >= 0 and ${t.reputationScore} <= 100`,
    ),
  ],
);

export const playerSportProfiles = pgTable(
  "player_sport_profiles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    sportId: smallint("sport_id")
      .notNull()
      .references(() => sports.id),
    skillLevel: numeric("skill_level", { precision: 2, scale: 1 }).notNull().default("1.0"),
    assessmentSource: varchar("assessment_source", { length: 30 }).notNull(),
    assessedAt: timestamp("assessed_at", { withTimezone: true }),
    lastAssessedByReviewId: uuid("last_assessed_by_review_id").references(() => matchReviews.id),
  },
  (t) => [
    check(
      "player_sport_profiles_skill_level_check",
      sql`${t.skillLevel} >= 0.0 and ${t.skillLevel} <= 10.0`,
    ),
  ],
);
