import { index, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { matchRooms } from "./matches.js";
import { users } from "../system/users.js";

export const teamMessages = pgTable("team_messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  matchRoomId: uuid("match_room_id")
    .notNull()
    .references(() => matchRooms.id),
  senderUserId: uuid("sender_user_id")
    .notNull()
    .references(() => users.id),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (table) => [index("team_messages_room_created_idx").on(table.matchRoomId, table.createdAt)]);

export const teamChatReads = pgTable("team_chat_reads", {
  id: uuid("id").primaryKey().defaultRandom(),
  matchRoomId: uuid("match_room_id")
    .notNull()
    .references(() => matchRooms.id),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  lastReadAt: timestamp("last_read_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex("team_chat_reads_room_user_unique").on(table.matchRoomId, table.userId)]);
