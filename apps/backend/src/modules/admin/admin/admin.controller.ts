import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import { z } from "zod";
import { withDb } from "../../../db/client.js";
import type { AppEnv } from "../../../types.js";
import {
  adminAppealDecisionSchema,
  adminAuditQuerySchema,
  adminBroadcastSchema,
  adminMaintenanceSchema,
  adminPlayersQuerySchema,
  adminPlayerStatusSchema,
  adminRefundReconcileSchema,
  adminReportsQuerySchema,
  adminReportStatusSchema,
  adminReviewModerationSchema,
  adminReviewsQuerySchema,
  adminSettingsUpdateSchema,
  adminTeamVisibilitySchema,
  adminTeamsQuerySchema,
  adminTransactionsQuerySchema,
  adminTrustScoreQuerySchema,
  createReputationAppealSchema,
  createViolationReportSchema,
} from "./admin.schema.js";
import * as service from "./admin.service.js";
import { schedulePendingNotificationDispatch } from "../../system/notifications/fcm.service.js";

type C = Context<AppEnv>;

function query(c: C) {
  return Object.fromEntries(new URL(c.req.url).searchParams);
}

async function json(c: C): Promise<unknown> {
  const text = await c.req.text().catch(() => "");
  if (!text.trim()) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function idParam(c: C, name: string, label: string) {
  const parsed = z.uuid().safeParse(c.req.param(name));
  if (!parsed.success) throw new HTTPException(400, { message: `Invalid ${label} id` });
  return parsed.data;
}

function actor(c: C) {
  return c.get("authUser");
}

export async function getOverview(c: C) {
  return c.json(await withDb(c.env.DATABASE_URL, (db) => service.getAdminOverview(db)));
}

export async function getPlayers(c: C) {
  const input = adminPlayersQuerySchema.safeParse(query(c));
  if (!input.success) throw new HTTPException(400, { message: "Invalid query" });
  const players = await withDb(c.env.DATABASE_URL, (db) => service.listPlayers(db, input.data));
  return c.json({ players });
}

export async function postPlayerStatus(c: C) {
  const playerId = idParam(c, "id", "player");
  const input = adminPlayerStatusSchema.safeParse(await json(c));
  if (!input.success) throw new HTTPException(400, { message: "Validation failed" });
  const player = await withDb(c.env.DATABASE_URL, (db) =>
    service.setPlayerStatus(db, playerId, actor(c).id, input.data));
  return c.json({ player });
}

export async function getTeams(c: C) {
  const input = adminTeamsQuerySchema.safeParse(query(c));
  if (!input.success) throw new HTTPException(400, { message: "Invalid query" });
  const teams = await withDb(c.env.DATABASE_URL, (db) => service.listTeams(db, input.data));
  return c.json({ teams });
}

export async function postTeamVisibility(c: C) {
  const matchId = idParam(c, "id", "team");
  const input = adminTeamVisibilitySchema.safeParse(await json(c));
  if (!input.success) throw new HTTPException(400, { message: "Validation failed" });
  const team = await withDb(c.env.DATABASE_URL, (db) =>
    service.setTeamVisibility(db, matchId, actor(c).id, input.data));
  try {
    const context = (c as unknown as { executionCtx?: { waitUntil(promise: Promise<unknown>): void } }).executionCtx;
    schedulePendingNotificationDispatch(c.env, context);
  } catch { schedulePendingNotificationDispatch(c.env); }
  return c.json({ team });
}

export async function getTransactions(c: C) {
  const input = adminTransactionsQuerySchema.safeParse(query(c));
  if (!input.success) throw new HTTPException(400, { message: "Invalid query" });
  const result = await withDb(c.env.DATABASE_URL, async (db) => {
    const [summary, transactions] = await Promise.all([
      service.transactionSummary(db),
      service.listTransactions(db, input.data),
    ]);
    return { summary, transactions };
  });
  return c.json(result);
}

export async function getRefundDetails(c: C) {
  const matchId = idParam(c, "matchId", "match");
  const result = await withDb(c.env.DATABASE_URL, (db) => service.getRefundDetail(db, matchId));
  return c.json(result);
}

export async function postReconcileRefund(c: C) {
  const refundId = idParam(c, "id", "refund");
  const input = adminRefundReconcileSchema.safeParse(await json(c));
  if (!input.success) throw new HTTPException(400, { message: "Validation failed" });
  const refund = await withDb(c.env.DATABASE_URL, (db) =>
    service.reconcileRefund(db, refundId, actor(c).id, input.data));
  return c.json({ refund });
}

export async function getTrustScore(c: C) {
  const input = adminTrustScoreQuerySchema.safeParse(query(c));
  if (!input.success) throw new HTTPException(400, { message: "Invalid query" });
  const result = await withDb(c.env.DATABASE_URL, (db) => service.listTrustScore(db, input.data.search));
  return c.json(result);
}

export async function postAppealDecision(c: C) {
  const appealId = idParam(c, "id", "appeal");
  const input = adminAppealDecisionSchema.safeParse(await json(c));
  if (!input.success) throw new HTTPException(400, { message: "Validation failed" });
  const appeal = await withDb(c.env.DATABASE_URL, (db) =>
    service.decideAppeal(db, appealId, actor(c).id, input.data));
  return c.json({ appeal });
}

export async function getReviews(c: C) {
  const input = adminReviewsQuerySchema.safeParse(query(c));
  if (!input.success) throw new HTTPException(400, { message: "Invalid query" });
  const reviews = await withDb(c.env.DATABASE_URL, (db) => service.listReviews(db, input.data));
  return c.json({ reviews });
}

export async function postModerateReview(c: C) {
  const reviewId = idParam(c, "id", "review");
  const input = adminReviewModerationSchema.safeParse(await json(c));
  if (!input.success) throw new HTTPException(400, { message: "Validation failed" });
  const review = await withDb(c.env.DATABASE_URL, (db) =>
    service.moderateReview(db, reviewId, actor(c).id, input.data));
  return c.json({ review });
}

export async function getViolationReports(c: C) {
  const input = adminReportsQuerySchema.safeParse(query(c));
  if (!input.success) throw new HTTPException(400, { message: "Invalid query" });
  return c.json(await withDb(c.env.DATABASE_URL, (db) => service.listViolationReports(db, input.data)));
}

export async function postViolationReportStatus(c: C) {
  const reportId = idParam(c, "id", "report");
  const input = adminReportStatusSchema.safeParse(await json(c));
  if (!input.success) throw new HTTPException(400, { message: "Validation failed" });
  const report = await withDb(c.env.DATABASE_URL, (db) =>
    service.updateViolationReport(db, reportId, actor(c).id, input.data));
  return c.json({ report });
}

export async function postUserViolationReport(c: C) {
  const input = createViolationReportSchema.safeParse(await json(c));
  if (!input.success) throw new HTTPException(400, { message: "Validation failed" });
  const report = await withDb(c.env.DATABASE_URL, (db) =>
    service.createViolationReport(db, actor(c).id, input.data));
  return c.json({ report }, 201);
}

export async function postUserReputationAppeal(c: C) {
  const input = createReputationAppealSchema.safeParse(await json(c));
  if (!input.success) throw new HTTPException(400, { message: "Validation failed" });
  const appeal = await withDb(c.env.DATABASE_URL, (db) =>
    service.createReputationAppeal(db, actor(c).id, input.data));
  return c.json({ appeal }, 201);
}

export async function getMyReputation(c: C) {
  return c.json(await withDb(c.env.DATABASE_URL, (db) =>
    service.getMyReputation(db, actor(c).id)));
}

export async function getReportOptions(c: C) {
  const options = await withDb(c.env.DATABASE_URL, (db) =>
    service.listReportOptions(db, actor(c).id));
  return c.json({ options });
}

export async function getSettings(c: C) {
  return c.json({ settings: await withDb(c.env.DATABASE_URL, (db) => service.getSettings(db)) });
}

export async function patchSettings(c: C) {
  const input = adminSettingsUpdateSchema.safeParse(await json(c));
  if (!input.success) throw new HTTPException(400, { message: "Validation failed" });
  const settings = await withDb(c.env.DATABASE_URL, (db) =>
    service.updateSettings(db, actor(c).id, input.data));
  return c.json({ settings });
}

export async function patchMaintenance(c: C) {
  const input = adminMaintenanceSchema.safeParse(await json(c));
  if (!input.success) throw new HTTPException(400, { message: "Validation failed" });
  const settings = await withDb(c.env.DATABASE_URL, (db) =>
    service.activateMaintenance(db, actor(c).id, input.data));
  return c.json({ settings });
}

export async function getAuditLogs(c: C) {
  const input = adminAuditQuerySchema.safeParse(query(c));
  if (!input.success) throw new HTTPException(400, { message: "Invalid query" });
  const logs = await withDb(c.env.DATABASE_URL, (db) => service.listAuditLogs(db, input.data));
  return c.json({ logs });
}

export async function postBroadcastNotifications(c: C) {
  const input = adminBroadcastSchema.safeParse(await json(c));
  if (!input.success) throw new HTTPException(400, { message: "Validation failed" });
  const result = await withDb(c.env.DATABASE_URL, (db) =>
    service.broadcastNotifications(db, actor(c).id, input.data));
  try {
    const context = (c as unknown as { executionCtx?: { waitUntil(promise: Promise<unknown>): void } }).executionCtx;
    schedulePendingNotificationDispatch(c.env, context);
  } catch {
    schedulePendingNotificationDispatch(c.env);
  }
  return c.json(result, 201);
}
