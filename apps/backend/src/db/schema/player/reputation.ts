import { sql } from "drizzle-orm";
import { check, pgTable, smallint, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { matchParticipants, matchReviews } from "./matches.js";
import { users } from "../system/users.js";

export const reputationEvents = pgTable(
  "reputation_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    matchReviewId: uuid("match_review_id").references(() => matchReviews.id),
    scoreDelta: smallint("score_delta").notNull(),
    reason: varchar("reason", { length: 200 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    createdByUserId: uuid("created_by_user_id").references(() => users.id),
    matchParticipantId: uuid("match_participant_id").references(() => matchParticipants.id),
    eventType: varchar("event_type", { length: 40 }).notNull(),
    scoreBefore: smallint("score_before").notNull(),
    scoreAfter: smallint("score_after").notNull(),
    idempotencyKey: varchar("idempotency_key", { length: 150 }).notNull().unique(),
  },
  (t) => [
    check(
      "reputation_events_score_before_check",
      sql`${t.scoreBefore} >= 0 and ${t.scoreBefore} <= 100`,
    ),
    check(
      "reputation_events_score_after_check",
      sql`${t.scoreAfter} >= 0 and ${t.scoreAfter} <= 100`,
    ),
  ],
);
