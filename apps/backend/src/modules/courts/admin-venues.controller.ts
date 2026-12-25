import type { Context } from "hono";
import { z } from "zod";
import { withDb } from "../../db/client.js";
import type { AppEnv } from "../../types.js";
import { adminVenueQuerySchema, venueDecisionSchema } from "./admin-venues.schema.js";
import { decideVenue, listAdminVenues } from "./admin-venues.service.js";

export async function getAdminVenues(c: Context<AppEnv>) {
  const query = adminVenueQuerySchema.safeParse(Object.fromEntries(new URL(c.req.url).searchParams));
  if (!query.success) return c.json({ error: "Invalid query" }, 400);
  const venues = await withDb(c.env.DATABASE_URL, (db) => listAdminVenues(db, query.data.status));
  return c.json({ venues });
}

export async function postVenueDecision(c: Context<AppEnv>) {
  const id = z.uuid().safeParse(c.req.param("venueId"));
  if (!id.success) return c.json({ error: "Invalid venue id" }, 400);
  const input = venueDecisionSchema.safeParse(await c.req.json().catch(() => undefined));
  if (!input.success) return c.json({ error: "Invalid request body" }, 400);
  const venue = await withDb(c.env.DATABASE_URL, (db) =>
    decideVenue(db, id.data, input.data.decision));
  return c.json({ venue });
}
