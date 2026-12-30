import { HTTPException } from "hono/http-exception";
import type { Db } from "../../../db/client.js";
import { restoreVenue, suspendVenue } from "../../admin/admin/admin.repository.js";
import { decidePendingVenue, findVenueById, findVenuesForAdmin } from "./courts.repository.js";

export function listAdminVenues(db: Db, status: string, search = "") {
  return findVenuesForAdmin(db, status, search);
}

export function suspendAdminVenue(db: Db, venueId: string, actorId: string, note: string) {
  return suspendVenue(db, venueId, actorId, note);
}

export function restoreAdminVenue(db: Db, venueId: string, actorId: string, note: string) {
  return restoreVenue(db, venueId, actorId, note);
}

export async function decideVenue(db: Db, venueId: string, actorId: string,
  decision: "APPROVED" | "REJECTED", reason?: string) {
  const venue = await decidePendingVenue(db, venueId, decision === "APPROVED" ? "ACTIVE" : "INACTIVE", actorId, reason);
  if (venue) return venue;
  if (!(await findVenueById(db, venueId))) {
    throw new HTTPException(404, { message: "Venue not found" });
  }
  throw new HTTPException(409, { message: "Venue is not pending review" });
}
