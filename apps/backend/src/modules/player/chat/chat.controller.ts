import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import { withDb } from "../../../db/client.js";
import type { AppEnv } from "../../../types.js";
import {
  chatMessageIdSchema, chatMessagesQuerySchema, chatRoomIdSchema, chatSendMessageSchema,
} from "./chat.schema.js";
import * as service from "./chat.service.js";

type C = Context<AppEnv>;

function actor(c: C) {
  return c.get("authUser");
}

function roomId(c: C) {
  const parsed = chatRoomIdSchema.safeParse(c.req.param("id"));
  if (!parsed.success) throw new HTTPException(400, { message: "Invalid id" });
  return parsed.data;
}

function messageId(c: C) {
  const parsed = chatMessageIdSchema.safeParse(c.req.param("messageId"));
  if (!parsed.success) throw new HTTPException(400, { message: "Invalid id" });
  return parsed.data;
}

async function json<T>(c: C, schema: { safeParse(value: unknown): { success: true; data: T } | { success: false } }) {
  const parsed = schema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) throw new HTTPException(400, { message: "Validation failed" });
  return parsed.data;
}

export async function getMessages(c: C) {
  const query = chatMessagesQuerySchema.safeParse(c.req.query());
  if (!query.success) throw new HTTPException(400, { message: "Validation failed" });
  return c.json(await withDb(c.env.DATABASE_URL, (db) => service.listMessages(db, actor(c), roomId(c), query.data)));
}

export async function postMessage(c: C) {
  const input = await json(c, chatSendMessageSchema);
  return c.json(await withDb(c.env.DATABASE_URL, (db) => service.sendMessage(db, actor(c), roomId(c), input)), 201);
}

export async function postRead(c: C) {
  return c.json(await withDb(c.env.DATABASE_URL, (db) => service.markChatRead(db, actor(c), roomId(c))));
}

export async function removeMessage(c: C) {
  return c.json(await withDb(c.env.DATABASE_URL, (db) =>
    service.deleteMessage(db, actor(c), roomId(c), messageId(c))));
}
