import { Hono } from "hono";
import { z } from "zod";
import { requireAuth } from "../../../middlewares/auth.js";
import { requireTrustedOrigin } from "../../../middlewares/trusted-origin.js";
import type { AppEnv } from "../../../types.js";
import { schedulePendingNotificationDispatch } from "../../system/notifications/fcm.service.js";
import { cancelDirectBookingSchema, createDirectBookingSchema } from "./direct-bookings.schema.js";
import { cancelDirectBooking, createDirectBooking } from "./direct-bookings.service.js";

export const directBookingRoutes = new Hono<AppEnv>();
directBookingRoutes.use("*", requireAuth, requireTrustedOrigin);
directBookingRoutes.post("/direct", async (c) => {
  const parsed = createDirectBookingSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Validation failed" }, 400);
  const booking = await createDirectBooking(c.env, c.get("authUser"), parsed.data.courtSlotId);
  try {
    const context = (c as unknown as { executionCtx?: { waitUntil(promise: Promise<unknown>): void } }).executionCtx;
    schedulePendingNotificationDispatch(c.env, context);
  } catch { schedulePendingNotificationDispatch(c.env); }
  return c.json({ booking }, 201);
});

directBookingRoutes.post("/direct/:bookingId/cancel", async (c) => {
  const parsedId = z.uuid().safeParse(c.req.param("bookingId"));
  if (!parsedId.success) return c.json({ error: "Invalid booking id" }, 400);
  const parsed = cancelDirectBookingSchema.safeParse(await c.req.json().catch(() => ({})));
  if (!parsed.success) return c.json({ error: "Validation failed" }, 400);
  const result = await cancelDirectBooking(c.env, c.get("authUser"), parsedId.data, parsed.data.reason);
  try {
    const context = (c as unknown as { executionCtx?: { waitUntil(promise: Promise<unknown>): void } }).executionCtx;
    schedulePendingNotificationDispatch(c.env, context);
  } catch { schedulePendingNotificationDispatch(c.env); }
  return c.json(result);
});
