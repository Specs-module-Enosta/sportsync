import { Hono } from "hono";
import { requireAuth } from "../../../middlewares/auth.js";
import { requireTrustedOrigin } from "../../../middlewares/trusted-origin.js";
import type { AppEnv } from "../../../types.js";
import {
  getAdminStatements,
  getRevenueOverview,
  postConfirmStatement,
  postDisputeStatement,
  postResolveStatement,
} from "./revenue.controller.js";

type AuthContext = Parameters<typeof requireAuth>[0];

const requireVenueOwner = async (c: AuthContext, next: () => Promise<void>) => {
  if (c.get("authUser").role !== "VENUE_OWNER") return c.json({ error: "Forbidden" }, 403);
  await next();
};

const requireAdmin = async (c: AuthContext, next: () => Promise<void>) => {
  if (c.get("authUser").role !== "ADMIN") return c.json({ error: "Forbidden" }, 403);
  await next();
};

export const revenueRoutes = new Hono<AppEnv>();
revenueRoutes.use("*", requireAuth, requireVenueOwner, requireTrustedOrigin);
revenueRoutes.get("/overview", getRevenueOverview);
revenueRoutes.post("/statements/:id/confirm", postConfirmStatement);
revenueRoutes.post("/statements/:id/dispute", postDisputeStatement);

export const adminRevenueRoutes = new Hono<AppEnv>();
adminRevenueRoutes.use("*", requireAuth, requireAdmin, requireTrustedOrigin);
adminRevenueRoutes.get("/statements", getAdminStatements);
adminRevenueRoutes.post("/statements/:id/resolve", postResolveStatement);
