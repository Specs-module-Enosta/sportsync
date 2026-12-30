import { sql } from "drizzle-orm";
import type { Db } from "../../../db/client.js";
import { courtSlots, courts, sports, venues } from "../../../db/schema/index.js";
import type { PublicVenueQuery } from "./public-venues.schema.js";
import { slotWithinVenueHours } from "../../venue/courts/venue-hours.js";

export type PublicVenue = {
  id: string;
  name: string;
  address: string;
  areaName: string;
  city: string;
  latitude: number | null;
  longitude: number | null;
  imageUrl: string | null;
  courtCount: number;
  availableSlotCount: number;
  minPrice: number;
  sports: { code: string; name: string }[];
};

export function publicVenueStatement(input: PublicVenueQuery, start: Date, end: Date, now: Date) {
  const timeOnDay = (time: string) => new Date(start.getTime() +
    (Number(time.slice(0, 2)) * 60 + Number(time.slice(3))) * 60_000);
  return sql`
    WITH eligible AS (
      SELECT ${venues.id} AS venue_id, ${venues.name} AS venue_name,
        ${venues.address} AS address, ${venues.areaName} AS area_name, ${venues.city} AS city,
        ${venues.latitude} AS latitude, ${venues.longitude} AS longitude,
        ${venues.imageUrl} AS image_url,
        ${courts.id} AS court_id, ${courtSlots.id} AS slot_id, ${courtSlots.price} AS price,
        ${sports.code} AS sport_code, ${sports.name} AS sport_name
      FROM ${venues}
      JOIN ${courts} ON ${courts.venueId} = ${venues.id}
      JOIN ${sports} ON ${sports.id} = ${courts.sportId}
      LEFT JOIN ${courtSlots} ON ${courtSlots.courtId} = ${courts.id}
        AND ${courtSlots.startsAt} >= ${start}
        AND ${courtSlots.startsAt} < ${end}
        AND ${courtSlots.startsAt} > ${now}
        AND ${courtSlots.lockedAt} IS NULL
        AND ${slotWithinVenueHours}
        AND ${courtSlots.price} > 0
        AND ${courtSlots.price} <= 9999999999
        AND ${courtSlots.price} = trunc(${courtSlots.price})
        ${input.from ? sql`AND ${courtSlots.startsAt} >= ${timeOnDay(input.from)}` : sql``}
        ${input.to ? sql`AND ${courtSlots.endsAt} <= ${timeOnDay(input.to)}` : sql``}
        AND NOT EXISTS (
          SELECT 1 FROM court_bookings b
          WHERE b.court_slot_id = ${courtSlots.id}
            AND b.status IN ('PENDING_APPROVAL', 'APPROVED', 'CONFIRMED')
        )
      WHERE ${venues.status} = 'ACTIVE'
        AND ${courts.status} = 'ACTIVE'
        AND ${sports.isActive} = true
        AND ${sports.code} IN ('BADMINTON', 'PICKLEBALL', 'FOOTBALL')
        ${input.sport ? sql`AND ${sports.code} = ${input.sport}` : sql``}
        ${input.format ? sql`AND (${courts.matchFormats} = '[]'::jsonb
          OR ${courts.matchFormats} @> ${JSON.stringify([input.format])}::jsonb)` : sql``}
        ${input.search ? sql`AND (position(lower(${input.search}) in lower(${venues.name})) > 0
          OR position(lower(${input.search}) in lower(${venues.address})) > 0)` : sql``}
        ${input.area ? sql`AND position(lower(${input.area}) in lower(${venues.areaName})) > 0` : sql``}
    )
    SELECT venue_id AS id, venue_name AS name, address, area_name AS "areaName", city,
      latitude, longitude, image_url AS "imageUrl",
      count(DISTINCT court_id)::int AS "courtCount",
      count(DISTINCT slot_id)::int AS "availableSlotCount",
       coalesce(min(price), 0) AS "minPrice",
      jsonb_agg(DISTINCT jsonb_build_object('code', sport_code, 'name', sport_name)) AS sports
    FROM eligible
    GROUP BY venue_id, venue_name, address, area_name, city, latitude, longitude, image_url
    ORDER BY venue_name, venue_id
    LIMIT 100
  `;
}

type VenueRow = Omit<PublicVenue, "minPrice" | "latitude" | "longitude"> & {
  minPrice: string;
  latitude: number | string | null;
  longitude: number | string | null;
};

export async function findPublicVenues(db: Db, input: PublicVenueQuery,
  start: Date, end: Date, now: Date): Promise<PublicVenue[]> {
  const result = await db.execute(publicVenueStatement(input, start, end, now));
  return (result.rows as VenueRow[]).map((row) => ({
    ...row,
    latitude: row.latitude == null ? null : Number(row.latitude),
    longitude: row.longitude == null ? null : Number(row.longitude),
    minPrice: Number(row.minPrice),
    sports: row.sports.sort((a, b) => a.code.localeCompare(b.code)),
  }));
}

export async function saveVenueCoordinates(db: Db, id: string, latitude: number, longitude: number) {
  await db.update(venues).set({ latitude, longitude })
    .where(sql`${venues.id} = ${id} AND ${venues.latitude} IS NULL`);
}

export async function findPublicVenue(db: Db, id: string) {
  const [venue] = await db.select({
    id: venues.id, name: venues.name, address: venues.address,
    areaName: venues.areaName, city: venues.city,
    imageUrl: venues.imageUrl,
  }).from(venues).where(sql`${venues.id} = ${id} AND ${venues.status} = 'ACTIVE'`);
  return venue ?? null;
}

export function publicVenueSlotsStatement(id: string, start: Date, end: Date, now: Date) {
  return sql`
    SELECT ${courtSlots.id} AS id, ${courts.id} AS "courtId",
      ${courts.name} AS "courtName", ${courts.matchFormats} AS "matchFormats",
      ${sports.code} AS "sportCode",
      ${sports.name} AS "sportName", ${sports.cutoffMinutes} AS "cutoffMinutes",
      ${courtSlots.startsAt} AS "startsAt",
      ${courtSlots.endsAt} AS "endsAt", ${courtSlots.price} AS price
    FROM ${courtSlots}
    JOIN ${courts} ON ${courts.id} = ${courtSlots.courtId}
    JOIN ${venues} ON ${venues.id} = ${courts.venueId}
    JOIN ${sports} ON ${sports.id} = ${courts.sportId}
    WHERE ${venues.id} = ${id} AND ${venues.status} = 'ACTIVE'
      AND ${courts.status} = 'ACTIVE' AND ${sports.isActive} = true
      AND ${sports.code} IN ('BADMINTON', 'PICKLEBALL', 'FOOTBALL')
      AND ${courtSlots.startsAt} >= ${start} AND ${courtSlots.startsAt} < ${end}
      AND ${courtSlots.startsAt} > ${now}
      AND ${courtSlots.lockedAt} IS NULL
      AND ${slotWithinVenueHours}
      AND ${courtSlots.price} > 0 AND ${courtSlots.price} <= 9999999999
      AND ${courtSlots.price} = trunc(${courtSlots.price})
      AND NOT EXISTS (
        SELECT 1 FROM court_bookings b WHERE b.court_slot_id = ${courtSlots.id}
          AND b.status IN ('PENDING_APPROVAL', 'APPROVED', 'CONFIRMED')
      )
    ORDER BY ${courtSlots.startsAt}, ${courts.name}, ${courtSlots.id}
  `;
}

type SlotRow = {
  id: string; courtId: string; courtName: string; sportCode: string; sportName: string;
  matchFormats: unknown;
  cutoffMinutes: number | string | null; startsAt: Date | string; endsAt: Date | string; price: string;
};

export async function findPublicVenueSlots(db: Db, id: string, start: Date, end: Date, now: Date) {
  const result = await db.execute(publicVenueSlotsStatement(id, start, end, now));
  return (result.rows as SlotRow[]).map((slot) => ({
    ...slot,
    matchFormats: Array.isArray(slot.matchFormats)
      ? slot.matchFormats.filter((value): value is string => typeof value === "string") : [],
    cutoffMinutes: slot.cutoffMinutes == null ? null : Number(slot.cutoffMinutes),
    startsAt: new Date(slot.startsAt).toISOString(),
    endsAt: new Date(slot.endsAt).toISOString(), price: Number(slot.price),
  }));
}
