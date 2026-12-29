import { Hono } from "hono";
import { requireAuth } from "../../middlewares/auth.js";
import { requireTrustedOrigin } from "../../middlewares/trusted-origin.js";
import type { AppEnv } from "../../types.js";
import {
  cancelMatch, cancelOwnerBooking, collectBookingPayment, createGuestBooking, createMatch, decideBooking,
  getBooking, getMatch, getRefunds, issuePaymentLink, issueSettlement, joinMatch, listBookings, listMatches,
  listSlots, listSportConfigs, payMatchWithWallet, receiveWebhook, updateSportConfig, withdrawMatch,
} from "./matches.controller.js";

export const matchesRoutes = new Hono<AppEnv>();
matchesRoutes.use("*", requireAuth, requireTrustedOrigin);
matchesRoutes.get("/", listMatches);
matchesRoutes.post("/", createMatch);
matchesRoutes.get("/:id", getMatch);
matchesRoutes.post("/:id/join", joinMatch);
matchesRoutes.post("/:id/payment-link", issuePaymentLink);
matchesRoutes.post("/:id/payments/wallet", payMatchWithWallet);
matchesRoutes.post("/:id/settlement", issueSettlement);
matchesRoutes.post("/:id/withdraw", withdrawMatch);
matchesRoutes.post("/:id/cancel", cancelMatch);
matchesRoutes.get("/:id/refunds", getRefunds);

export const bookingDecisionRoutes = new Hono<AppEnv>();
bookingDecisionRoutes.use("*", requireAuth, requireTrustedOrigin);
bookingDecisionRoutes.get("/", listBookings);
bookingDecisionRoutes.post("/guest", createGuestBooking);
bookingDecisionRoutes.get("/:id", getBooking);
bookingDecisionRoutes.post("/:id/decision", decideBooking);
bookingDecisionRoutes.post("/:id/payment", collectBookingPayment);
bookingDecisionRoutes.post("/:id/cancel", cancelOwnerBooking);
export const adminSportRoutes = new Hono<AppEnv>();
adminSportRoutes.use("*", requireAuth, async (c, next) => {
  if (c.get("authUser").role !== "ADMIN") return c.json({ error: "Forbidden" }, 403);
  await next();
}, requireTrustedOrigin);
adminSportRoutes.get("/", listSportConfigs);
adminSportRoutes.patch("/:code", updateSportConfig);
export const paymentWebhookRoutes = new Hono<AppEnv>();
paymentWebhookRoutes.post("/payos/webhook", receiveWebhook);
export const slotRoutes = new Hono<AppEnv>();
slotRoutes.use("*", requireAuth);
slotRoutes.get("/", listSlots);
