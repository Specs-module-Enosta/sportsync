import { Hono } from "hono";
import { requireAuth } from "../../../middlewares/auth.js";
import { requireTrustedOrigin } from "../../../middlewares/trusted-origin.js";
import type { AppEnv } from "../../../types.js";
import * as controller from "./admin.controller.js";

type AuthContext = Parameters<typeof requireAuth>[0];

const requireAdmin = async (c: AuthContext, next: () => Promise<void>) => {
  if (c.get("authUser").role !== "ADMIN") return c.json({ error: "Forbidden" }, 403);
  await next();
};

export const adminRoutes = new Hono<AppEnv>();
adminRoutes.use("*", requireAuth, requireAdmin, requireTrustedOrigin);
adminRoutes.get("/overview", controller.getOverview);
adminRoutes.get("/players", controller.getPlayers);
adminRoutes.post("/players/:id/status", controller.postPlayerStatus);
adminRoutes.get("/teams", controller.getTeams);
adminRoutes.post("/teams/:id/visibility", controller.postTeamVisibility);
adminRoutes.get("/transactions", controller.getTransactions);
adminRoutes.get("/transactions/:matchId/refunds", controller.getRefundDetails);
adminRoutes.post("/refunds/:id/reconcile", controller.postReconcileRefund);
adminRoutes.get("/trust-score", controller.getTrustScore);
adminRoutes.post("/trust-score/appeals/:id/decision", controller.postAppealDecision);
adminRoutes.get("/reviews", controller.getReviews);
adminRoutes.post("/reviews/:id/moderate", controller.postModerateReview);
adminRoutes.get("/violation-reports", controller.getViolationReports);
adminRoutes.post("/violation-reports/:id/status", controller.postViolationReportStatus);
adminRoutes.get("/settings", controller.getSettings);
adminRoutes.patch("/settings", controller.patchSettings);
adminRoutes.patch("/settings/maintenance", controller.patchMaintenance);
adminRoutes.get("/audit-log", controller.getAuditLogs);
adminRoutes.post("/notifications/broadcast", controller.postBroadcastNotifications);

export const violationReportRoutes = new Hono<AppEnv>();
violationReportRoutes.use("*", requireAuth, requireTrustedOrigin);
violationReportRoutes.get("/options", controller.getReportOptions);
violationReportRoutes.post("/", controller.postUserViolationReport);

export const reputationAppealRoutes = new Hono<AppEnv>();
reputationAppealRoutes.use("*", requireAuth, requireTrustedOrigin);
reputationAppealRoutes.get("/me", controller.getMyReputation);
reputationAppealRoutes.post("/appeals", controller.postUserReputationAppeal);
