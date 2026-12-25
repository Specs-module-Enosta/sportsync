import { Hono } from "hono";
import { requireAuth } from "../../middlewares/auth.js";
import { requireTrustedOrigin } from "../../middlewares/trusted-origin.js";
import type { AppEnv } from "../../types.js";
import { createDirectBookingSchema } from "./direct-bookings.schema.js";
import { createDirectBooking } from "./direct-bookings.service.js";

export const directBookingRoutes = new Hono<AppEnv>();
directBookingRoutes.use("*", requireAuth, requireTrustedOrigin);
directBookingRoutes.post("/direct", async (c) => {
  const parsed = createDirectBookingSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Validation failed" }, 400);
  const booking = await createDirectBooking(c.env, c.get("authUser"), parsed.data.courtSlotId);
  return c.json({ booking }, 201);
});
