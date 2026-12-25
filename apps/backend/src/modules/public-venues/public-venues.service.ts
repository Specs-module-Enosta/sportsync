import type { Db } from "../../db/client.js";
import { HTTPException } from "hono/http-exception";
import { findPublicVenue, findPublicVenueSlots, findPublicVenues } from "./public-venues.repository.js";
import { vietnamDay, type PublicVenueQuery } from "./public-venues.schema.js";

export function vietnamToday(now: Date) {
  return new Date(now.getTime() + 7 * 60 * 60_000).toISOString().slice(0, 10);
}

export async function listPublicVenues(db: Db, input: PublicVenueQuery, now = new Date()) {
  const date = input.date ?? vietnamToday(now);
  const day = vietnamDay(date)!; // The route validates explicit dates before calling this service.
  const venues = await findPublicVenues(db, input, day.start, day.end, now);
  return { date, venues };
}

export async function getPublicVenue(db: Db, id: string, date: string, now = new Date()) {
  const day = vietnamDay(date)!;
  if (day.end <= now) throw new HTTPException(400, { message: "Date must be today or future" });
  const venue = await findPublicVenue(db, id);
  if (!venue) throw new HTTPException(404, { message: "Venue not found" });
  const slots = await findPublicVenueSlots(db, id, day.start, day.end, now);
  return { date, venue: { ...venue, slots } };
}
