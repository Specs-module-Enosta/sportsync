import { HTTPException } from "hono/http-exception";
import type { Db } from "../../../db/client.js";
import * as repo from "./admin.repository.js";
import type { PlatformSettingsValues } from "../../../db/schema/index.js";

function badRequest(message: string): never {
  throw new HTTPException(400, { message });
}

export async function getAdminOverview(db: Db) {
  const [
    activePlayers,
    openMatches,
    todayPayments,
    pendingReports,
    pendingVenues,
    disputedStatements,
    pendingRefunds,
    alertsVenues,
    alertsReports,
    alertsRefunds,
    teams,
  ] = await Promise.all([
    repo.countActivePlayers(db),
    repo.countOpenMatches(db),
    repo.todayPaymentSummary(db),
    repo.countPendingReports(db),
    repo.countPendingVenues(db),
    repo.countDisputedStatements(db),
    repo.refundReconciliationSummary(db),
    repo.latestPendingVenues(db),
    repo.latestPendingReports(db),
    repo.latestPendingRefunds(db),
    repo.attentionMatches(db),
  ]);
  return {
    stats: {
      activePlayers,
      openMatches,
      todayPaymentsCount: todayPayments.count,
      todayPaymentsAmount: todayPayments.amount,
      pendingReports,
      pendingVenues,
      disputedStatements,
      pendingRefunds: pendingRefunds.count,
      pendingRefundAmount: pendingRefunds.amount,
    },
    alerts: {
      pendingVenues: alertsVenues,
      pendingReports: alertsReports,
      pendingRefunds: alertsRefunds,
    },
    attentionMatches: teams,
  };
}

function validateSettingsValues(values: PlatformSettingsValues) {
  const start = values.maintenanceStartAt;
  const end = values.maintenanceEndAt;
  if ((start && !end) || (!start && end)) {
    badRequest("Both maintenance start and end are required");
  }
  if (start && end && new Date(end) <= new Date(start)) {
    badRequest("Maintenance end must be after start");
  }
  if (start && end && !values.maintenanceMessage.trim()) {
    badRequest("Maintenance message is required when a maintenance window is set");
  }
}

export async function updateSettings(
  db: Db,
  actorId: string,
  input: { action: "SAVE_DRAFT" | "APPLY"; note?: string; values: PlatformSettingsValues },
) {
  if (input.action === "APPLY") validateSettingsValues(input.values);
  return repo.updateSettings(db, actorId, input);
}

export async function createViolationReport(
  db: Db,
  reporterId: string,
  input: { reportedUserId: string; matchRoomId?: string | null; category: string; description: string },
) {
  if (input.reportedUserId === reporterId) badRequest("You cannot report your own account");
  const reported = await repo.findUserBasicById(db, input.reportedUserId);
  if (!reported) throw new HTTPException(404, { message: "Reported user not found" });
  if (input.matchRoomId) {
    const room = await repo.findMatchRoomBasicById(db, input.matchRoomId);
    if (!room) throw new HTTPException(404, { message: "Match not found" });
  }
  const report = await repo.insertViolationReport(db, reporterId, input);
  return { id: report.id, status: report.status, createdAt: report.createdAt };
}

export const listPlayers = repo.listPlayers;
export const setPlayerStatus = repo.setPlayerStatus;
export const listTeams = repo.listTeams;
export const setTeamVisibility = repo.setTeamVisibility;
export const listTransactions = repo.listTransactions;
export const transactionSummary = repo.transactionSummary;
export const getRefundDetail = repo.getRefundDetail;
export const reconcileRefund = repo.reconcileRefund;
export const listTrustScore = repo.listTrustScore;
export const decideAppeal = repo.decideAppeal;
export const createReputationAppeal = repo.createReputationAppeal;
export const listReviews = repo.listReviews;
export const moderateReview = repo.moderateReview;
export const listViolationReports = repo.listViolationReports;
export const updateViolationReport = repo.updateViolationReport;
export const getSettings = repo.getSettings;
export const activateMaintenance = repo.activateMaintenance;
export const listAuditLogs = repo.listAuditLogs;
export const broadcastNotifications = repo.broadcastNotifications;
export const getMyReputation = repo.getMyReputation;
export const listReportOptions = repo.listReportOptions;
