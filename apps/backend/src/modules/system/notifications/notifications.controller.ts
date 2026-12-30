import { z } from "zod";
import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import { withDb } from "../../../db/client.js";
import type { AppEnv } from "../../../types.js";
import * as repository from "./notifications.repository.js";

type C = Context<AppEnv>;
const tokenSchema = z.object({
  token: z.string().trim().min(20).max(4096),
  deviceLabel: z.string().trim().max(120).optional(),
});
const idSchema = z.string().uuid();
const listSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(30),
  cursor: idSchema.optional(),
});
function userId(c: C) { return c.get("authUser").id; }

export async function list(c: C) {
  const input = listSchema.safeParse(Object.fromEntries(new URL(c.req.url).searchParams));
  if (!input.success) throw new HTTPException(400, { message: "Invalid notification query" });
  const result = await withDb(c.env.DATABASE_URL, (db) => repository.listForUser(db, userId(c), input.data));
  if (result.invalidCursor) throw new HTTPException(400, { message: "Invalid notification cursor" });
  return c.json(result);
}

export async function unreadCount(c: C) {
  const count = await withDb(c.env.DATABASE_URL, (db) => repository.unreadCountForUser(db, userId(c)));
  return c.json({ unreadCount: count });
}

export async function registerToken(c: C) {
  const input = tokenSchema.safeParse(await c.req.json().catch(() => null));
  if (!input.success) throw new HTTPException(400, { message: "Invalid FCM token" });
  await withDb(c.env.DATABASE_URL, (db) => repository.registerToken(db, userId(c), input.data.token, input.data.deviceLabel));
  return c.json({ registered: true }, 201);
}

export async function unregisterToken(c: C) {
  const input = tokenSchema.pick({ token: true }).safeParse(await c.req.json().catch(() => null));
  if (!input.success) throw new HTTPException(400, { message: "Invalid FCM token" });
  const removed = await withDb(c.env.DATABASE_URL, (db) => repository.unregisterToken(db, userId(c), input.data.token));
  return c.json({ removed });
}

export async function markOneRead(c: C) {
  const parsedId = idSchema.safeParse(c.req.param("id"));
  if (!parsedId.success) throw new HTTPException(400, { message: "Invalid notification id" });
  const updated = await withDb(c.env.DATABASE_URL, (db) => repository.markRead(db, userId(c), parsedId.data));
  return updated ? c.json({ read: true }) : c.json({ error: "Notification not found" }, 404);
}

export async function markAllRead(c: C) {
  const updated = await withDb(c.env.DATABASE_URL, (db) => repository.markAllRead(db, userId(c)));
  return c.json({ updated });
}
