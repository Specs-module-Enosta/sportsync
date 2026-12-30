import { sql } from "drizzle-orm";
import { courtSlots, venues } from "../../../db/schema/index.js";

export function timeToMinutes(value: string): number {
  const [hour, minute] = value.split(":").map(Number);
  return hour! * 60 + minute!;
}

export function isWithinVenueHours(
  startsAt: Date, endsAt: Date, venue: { openTime: string; closeTime: string },
): boolean {
  if (!Number.isFinite(startsAt.getTime()) || !Number.isFinite(endsAt.getTime()) || endsAt <= startsAt) return false;
  // Vietnam has a fixed UTC+07:00 offset; use the starting local day, including an end at 24:00.
  const localStart = startsAt.getTime() + 7 * 60 * 60_000;
  const midnight = Math.floor(localStart / 86_400_000) * 86_400_000 - 7 * 60 * 60_000;
  return startsAt.getTime() >= midnight + timeToMinutes(venue.openTime) * 60_000 &&
    endsAt.getTime() <= midnight + timeToMinutes(venue.closeTime) * 60_000;
}

// Use the same bounds when listing public availability (24:00 is the next midnight).
export const slotWithinVenueHours = sql`(
  ${courtSlots.startsAt} AT TIME ZONE 'Asia/Ho_Chi_Minh' >=
    date_trunc('day', ${courtSlots.startsAt} AT TIME ZONE 'Asia/Ho_Chi_Minh') +
    split_part(${venues.openTime}, ':', 1)::int * interval '1 hour' +
    split_part(${venues.openTime}, ':', 2)::int * interval '1 minute'
  AND ${courtSlots.endsAt} AT TIME ZONE 'Asia/Ho_Chi_Minh' <=
    date_trunc('day', ${courtSlots.startsAt} AT TIME ZONE 'Asia/Ho_Chi_Minh') +
    split_part(${venues.closeTime}, ':', 1)::int * interval '1 hour' +
    split_part(${venues.closeTime}, ':', 2)::int * interval '1 minute'
)`;
