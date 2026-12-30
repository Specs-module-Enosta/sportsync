import { neon } from "@neondatabase/serverless";
import { Hono } from "hono";
import { corsMiddleware } from "./middlewares/cors.js";
import { errorHandler } from "./middlewares/error-handler.js";
import { maintenanceMiddleware } from "./middlewares/maintenance.js";
import { authRoutes } from "./modules/system/auth/auth.routes.js";
import { courtsRoutes } from "./modules/venue/courts/courts.routes.js";
import { adminVenueRoutes } from "./modules/venue/courts/admin-venues.routes.js";
import { usersRoutes } from "./modules/system/users/users.routes.js";
import { matchesRoutes, bookingDecisionRoutes, adminSportRoutes, paymentWebhookRoutes, slotRoutes } from "./modules/player/matches/matches.routes.js";
import { walletRoutes } from "./modules/player/wallets/wallets.routes.js";
import { notificationsRoutes } from "./modules/system/notifications/notifications.routes.js";
import { adminRevenueRoutes, revenueRoutes } from "./modules/venue/revenue/revenue.routes.js";
import { publicVenueRoutes } from "./modules/public/public-venues/public-venues.routes.js";
import { publicSportsRoutes } from "./modules/public/public-sports/public-sports.routes.js";
import { publicSosRoutes, publicTeamRoutes } from "./modules/public/public-discovery/public-discovery.routes.js";
import { publicSettingsRoutes } from "./modules/system/settings/public-settings.routes.js";
import { directBookingRoutes } from "./modules/venue/direct-bookings/direct-bookings.routes.js";
import { adminRoutes, reputationAppealRoutes, violationReportRoutes } from "./modules/admin/admin/admin.routes.js";
import { reviewsRoutes } from "./modules/player/reviews/reviews.routes.js";
import { chatRoutes } from "./modules/player/chat/chat.routes.js";
import { playerRoutes } from "./modules/player/player/player.routes.js";
import type { AppEnv } from "./types.js";

export const app = new Hono<AppEnv>();

app.use(corsMiddleware);
app.use("*", maintenanceMiddleware);

app.get("/health", (c) => c.json({ status: "ok", service: "sportsync-backend" }));

app.get("/health/ready", async (c) => {
  if (!c.env.DATABASE_URL) {
    return c.json({ status: "unavailable", database: "not_configured" }, 503);
  }
  try {
    await neon(c.env.DATABASE_URL)`SELECT 1`;
    return c.json({ status: "ok", database: "connected" });
  } catch {
    return c.json({ status: "unavailable", database: "unreachable" }, 503);
  }
});

app.route("/users", usersRoutes);
app.route("/users", authRoutes);
app.route("/courts", courtsRoutes);
app.route("/admin/venues", adminVenueRoutes);
app.route("/revenue", revenueRoutes);
app.route("/admin/revenue", adminRevenueRoutes);
app.route("/matches", matchesRoutes);
app.route("/bookings", bookingDecisionRoutes);
app.route("/bookings", directBookingRoutes);
app.route("/admin/sports", adminSportRoutes);
app.route("/payments", paymentWebhookRoutes);
app.route("/wallets", walletRoutes);
app.route("/notifications", notificationsRoutes);
app.route("/court-slots", slotRoutes);
app.route("/public/venues", publicVenueRoutes);
app.route("/public/sports", publicSportsRoutes);
app.route("/public/teams", publicTeamRoutes);
app.route("/public/sos", publicSosRoutes);
app.route("/public/settings", publicSettingsRoutes);
app.route("/admin", adminRoutes);
app.route("/reports", violationReportRoutes);
app.route("/reputation", reputationAppealRoutes);
app.route("/reviews", reviewsRoutes);
app.route("/players/teams", chatRoutes);
app.route("/players", playerRoutes);

app.notFound((c) => c.json({ error: "Not found" }, 404));

app.onError(errorHandler);
