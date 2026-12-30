import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import type { AppEnv } from "../../../types.js";
import { createTopupSchema, topupIdSchema } from "./wallets.schema.js";
import * as service from "./wallets.service.js";
import { schedulePendingNotificationDispatch } from "../../system/notifications/fcm.service.js";

type C = Context<AppEnv>;
function user(c: C) { return c.get("authUser"); }
function schedulePush(c: C) {
  try {
    const context = (c as unknown as { executionCtx?: { waitUntil(promise: Promise<unknown>): void } }).executionCtx;
    schedulePendingNotificationDispatch(c.env, context);
  } catch { schedulePendingNotificationDispatch(c.env); }
}
function id(c: C) {
  const parsed = topupIdSchema.safeParse(c.req.param("id"));
  if (!parsed.success) throw new HTTPException(400, { message: "Invalid id" });
  return parsed.data;
}

export async function getWallet(c: C) {
  const result = await service.summary(c.env, user(c));
  schedulePush(c);
  return c.json(result);
}

export async function createTopup(c: C) {
  const parsed = createTopupSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) throw new HTTPException(400, { message: "Validation failed" });
  return c.json(await service.create(c.env, user(c), parsed.data), 201);
}

export async function getTopup(c: C) {
  const result = await service.getTopup(c.env, user(c), id(c));
  schedulePush(c);
  return c.json(result);
}

export async function issueTopupLink(c: C) {
  return c.json(await service.link(c.env, user(c), id(c)));
}
