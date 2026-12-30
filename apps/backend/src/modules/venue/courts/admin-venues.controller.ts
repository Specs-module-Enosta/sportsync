import type { Context } from "hono";
import { z } from "zod";
import { withDb } from "../../../db/client.js";
import type { AppEnv } from "../../../types.js";
import { schedulePendingNotificationDispatch } from "../../system/notifications/fcm.service.js";
import { adminVenueQuerySchema, venueDecisionSchema, venueModerationSchema } from "./admin-venues.schema.js";
import { decideVenue, listAdminVenues, restoreAdminVenue, suspendAdminVenue } from "./admin-venues.service.js";

function schedulePush(c: Context<AppEnv>) {
  try {
    const context = (c as unknown as { executionCtx?: { waitUntil(promise: Promise<unknown>): void } }).executionCtx;
    schedulePendingNotificationDispatch(c.env, context);
  } catch { schedulePendingNotificationDispatch(c.env); }
}

function venueId(c: Context<AppEnv>) {
  return z.uuid().safeParse(c.req.param("venueId"));
}

export async function getAdminVenues(c: Context<AppEnv>) {
  const query = adminVenueQuerySchema.safeParse(Object.fromEntries(new URL(c.req.url).searchParams));
  if (!query.success) return c.json({ error: "Invalid query" }, 400);
  const venues = await withDb(c.env.DATABASE_URL, (db) => listAdminVenues(db, query.data.status, query.data.search));
  return c.json({ venues });
}

export async function postVenueDecision(c: Context<AppEnv>) {
  const id = venueId(c);
  if (!id.success) return c.json({ error: "Invalid venue id" }, 400);
  const input = venueDecisionSchema.safeParse(await c.req.json().catch(() => undefined));
  if (!input.success) return c.json({ error: "Invalid request body" }, 400);
  const venue = await withDb(c.env.DATABASE_URL, (db) =>
    decideVenue(db, id.data, c.get("authUser").id, input.data.decision, input.data.reason));
  schedulePush(c);
  return c.json({ venue });
}

export async function postSuspendVenue(c: Context<AppEnv>) {
  const id = venueId(c);
  if (!id.success) return c.json({ error: "Invalid venue id" }, 400);
  const input = venueModerationSchema.safeParse(await c.req.json().catch(() => undefined));
  if (!input.success) return c.json({ error: "Invalid request body" }, 400);
  const venue = await withDb(c.env.DATABASE_URL, (db) =>
    suspendAdminVenue(db, id.data, c.get("authUser").id, input.data.note));
  schedulePush(c);
  return c.json({ venue });
}

export async function postRestoreVenue(c: Context<AppEnv>) {
  const id = venueId(c);
  if (!id.success) return c.json({ error: "Invalid venue id" }, 400);
  const input = venueModerationSchema.safeParse(await c.req.json().catch(() => undefined));
  if (!input.success) return c.json({ error: "Invalid request body" }, 400);
  const venue = await withDb(c.env.DATABASE_URL, (db) =>
    restoreAdminVenue(db, id.data, c.get("authUser").id, input.data.note));
  schedulePush(c);
  return c.json({ venue });
}
