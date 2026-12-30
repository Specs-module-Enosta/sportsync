import type { Db } from "../../../db/client.js";
import { HTTPException } from "hono/http-exception";
import { geocodeAddress } from "../../../geocoding.js";
import {
  findPublicVenue,
  findPublicVenueSlots,
  findPublicVenues,
  saveVenueCoordinates,
  type PublicVenue,
} from "./public-venues.repository.js";
import { vietnamDay, type PublicVenueQuery } from "./public-venues.schema.js";

const MAX_GEOCODES_PER_REQUEST = 1;

// Partner venues registered before map coordinates existed are geocoded lazily and cached.
async function backfillVenueCoordinates(db: Db, venues: PublicVenue[]) {
  let attempts = 0;
  const resolved: PublicVenue[] = [];
  for (const venue of venues) {
    if (venue.latitude !== null && venue.longitude !== null) {
      resolved.push(venue);
      continue;
    }
    if (attempts >= MAX_GEOCODES_PER_REQUEST) {
      resolved.push(venue);
      continue;
    }
    attempts += 1;
    const coordinates = await geocodeAddress(`${venue.address}, ${venue.areaName}, ${venue.city}, Vietnam`);
    if (!coordinates) {
      resolved.push(venue);
      continue;
    }
    try {
      await saveVenueCoordinates(db, venue.id, coordinates.latitude, coordinates.longitude);
    } catch {
      // Caching is best effort; the map can still use the freshly geocoded pin.
    }
    resolved.push({ ...venue, ...coordinates });
  }
  return resolved;
}

export function vietnamToday(now: Date) {
  return new Date(now.getTime() + 7 * 60 * 60_000).toISOString().slice(0, 10);
}

export async function listPublicVenues(db: Db, input: PublicVenueQuery,
  now = new Date()) {
  const date = input.date ?? vietnamToday(now);
  const day = vietnamDay(date)!; // The route validates explicit dates before calling this service.
  const venues = await findPublicVenues(db, input, day.start, day.end, now);
  return { date, venues: await backfillVenueCoordinates(db, venues) };
}

export async function getPublicVenue(db: Db, id: string, date: string, now = new Date()) {
  const day = vietnamDay(date)!;
  if (day.end <= now) throw new HTTPException(400, { message: "Date must be today or future" });
  const venue = await findPublicVenue(db, id);
  if (!venue) throw new HTTPException(404, { message: "Venue not found" });
  const slots = await findPublicVenueSlots(db, id, day.start, day.end, now);
  return { date, venue: { ...venue, slots } };
}
