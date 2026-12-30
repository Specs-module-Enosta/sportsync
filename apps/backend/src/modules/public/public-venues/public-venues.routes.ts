import { Hono } from "hono";
import { withDb } from "../../../db/client.js";
import type { AppEnv } from "../../../types.js";
import { publicVenueDetailQuerySchema, publicVenueIdSchema, publicVenueQuerySchema, vietnamDay } from "./public-venues.schema.js";
import { getPublicVenue, listPublicVenues } from "./public-venues.service.js";

export const publicVenueRoutes = new Hono<AppEnv>();

publicVenueRoutes.get("/", async (c) => {
  const params = new URL(c.req.url).searchParams;
  const allowed = new Set(["search", "sport", "format", "area", "date", "from", "to"]);
  if ([...params.keys()].some((key) => !allowed.has(key) || params.getAll(key).length !== 1)) {
    return c.json({ error: "Invalid query" }, 400);
  }
  const parsed = publicVenueQuerySchema.safeParse(Object.fromEntries(params));
  if (!parsed.success) return c.json({ error: "Invalid query" }, 400);
  return c.json(await withDb(c.env.DATABASE_URL, (db) =>
    listPublicVenues(db, parsed.data, new Date())));
});

publicVenueRoutes.get("/:id", async (c) => {
  const id = publicVenueIdSchema.safeParse(c.req.param("id"));
  if (!id.success) return c.json({ error: "Invalid id" }, 400);
  const params = new URL(c.req.url).searchParams;
  if ([...params.keys()].some((key) => key !== "date" || params.getAll(key).length !== 1)) {
    return c.json({ error: "Invalid query" }, 400);
  }
  const parsed = publicVenueDetailQuerySchema.safeParse(Object.fromEntries(params));
  if (!parsed.success) return c.json({ error: "Invalid query" }, 400);
  if (vietnamDay(parsed.data.date)!.end <= new Date()) {
    return c.json({ error: "Date must be today or future" }, 400);
  }
  return c.json(await withDb(c.env.DATABASE_URL, (db) => getPublicVenue(db, id.data, parsed.data.date)));
});
