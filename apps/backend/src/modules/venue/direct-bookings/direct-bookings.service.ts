import { HTTPException } from "hono/http-exception";
import { withDb } from "../../../db/client.js";
import type { AppEnv } from "../../../types.js";
import { cancelDirectBookingByPlayer, insertDirectBooking } from "./direct-bookings.repository.js";

export async function createDirectBooking(env: AppEnv["Bindings"], actor: { id: string; role: string },
  courtSlotId: string) {
  if (actor.role !== "PLAYER") throw new HTTPException(403, { message: "Permission denied" });
  return withDb(env.DATABASE_URL, (db) => insertDirectBooking(db, actor.id, courtSlotId));
}

export async function cancelDirectBooking(
  env: AppEnv["Bindings"],
  actor: { id: string; role: string },
  bookingId: string,
  reason?: string,
) {
  if (actor.role !== "PLAYER") throw new HTTPException(403, { message: "Permission denied" });
  return withDb(env.DATABASE_URL, (db) => cancelDirectBookingByPlayer(db, actor.id, bookingId, reason));
}
