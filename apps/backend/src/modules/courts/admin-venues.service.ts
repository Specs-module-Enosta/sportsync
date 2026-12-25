import { HTTPException } from "hono/http-exception";
import type { Db } from "../../db/client.js";
import { decidePendingVenue, findVenueById, findVenuesForAdmin } from "./courts.repository.js";

export function listAdminVenues(db: Db, status: string) {
  return findVenuesForAdmin(db, status);
}

export async function decideVenue(db: Db, venueId: string, decision: "APPROVED" | "REJECTED") {
  const venue = await decidePendingVenue(db, venueId, decision === "APPROVED" ? "ACTIVE" : "INACTIVE");
  if (venue) return venue;
  if (!(await findVenueById(db, venueId))) {
    throw new HTTPException(404, { message: "Venue not found" });
  }
  throw new HTTPException(409, { message: "Venue is not pending review" });
}
