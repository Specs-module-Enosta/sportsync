import { Hono } from "hono";
import { requireAuth } from "../../middlewares/auth.js";
import { requireTrustedOrigin } from "../../middlewares/trusted-origin.js";
import type { AppEnv } from "../../types.js";
import { getAdminVenues, postVenueDecision } from "./admin-venues.controller.js";

export const adminVenueRoutes = new Hono<AppEnv>();
adminVenueRoutes.use("*", requireAuth, async (c, next) => {
  if (c.get("authUser").role !== "ADMIN") return c.json({ error: "Forbidden" }, 403);
  await next();
}, requireTrustedOrigin);
adminVenueRoutes.get("/", getAdminVenues);
adminVenueRoutes.post("/:venueId/decision", postVenueDecision);
