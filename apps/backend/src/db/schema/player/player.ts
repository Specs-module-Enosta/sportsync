import { pgTable, smallint, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { matchRooms } from "./matches.js";
import { users } from "../system/users.js";

// Player-posted SOS requests to find a replacement for an open team.
export const urgentPlayerRequests = pgTable("urgent_player_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  hostUserId: uuid("host_user_id")
    .notNull()
    .references(() => users.id),
  matchRoomId: uuid("match_room_id")
    .notNull()
    .references(() => matchRooms.id),
  neededPlayers: smallint("needed_players").notNull(),
  radiusKm: smallint("radius_km").notNull(),
  status: varchar("status", { length: 20 }).notNull().default("OPEN"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  closedAt: timestamp("closed_at", { withTimezone: true }),
});
