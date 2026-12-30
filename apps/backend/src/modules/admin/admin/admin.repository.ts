import { and, asc, desc, eq, gte, ilike, inArray, isNull, ne, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { HTTPException } from "hono/http-exception";
import type { Db, Tx } from "../../../db/client.js";
import {
  adminAuditLog,
  courtBookings,
  courts,
  courtSlots,
  matchAuditLog,
  matchParticipants,
  matchPayments,
  matchRefunds,
  matchReviews,
  matchRooms,
  platformSettings,
  reconciliationStatements,
  reputationAppeals,
  reputationEvents,
  users,
  venues,
  violationReports,
  type PlatformSettingsValues,
} from "../../../db/schema/index.js";
import { ACTIVE_USER_STATUSES, clampReputation, refundNeedsReconciliation, vietnamDayStart } from "./admin.policy.js";
import { createNotification, createNotifications } from "../../system/notifications/notifications.service.js";
import { invalidateMaintenanceCache } from "../../system/settings/settings.service.js";

function notFound(message: string): never {
  throw new HTTPException(404, { message });
}
function conflict(message: string): never {
  throw new HTTPException(409, { message });
}

function pattern(value: string): string {
  return `%${value.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

function safeCount(value: unknown): number {
  const number = typeof value === "number" ? value : Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
}

async function audit(
  db: Db | Tx,
  actorUserId: string,
  entityType: string,
  entityId: string,
  action: string,
  note?: string | null,
) {
  await db.insert(adminAuditLog).values({
    actorUserId,
    entityType,
    entityId,
    action,
    note: note?.trim() || null,
  });
}

const playerFields = {
  id: users.id,
  email: users.email,
  displayName: users.displayName,
  phone: users.phone,
  role: users.role,
  status: users.status,
  reputationScore: users.reputationScore,
  createdAt: users.createdAt,
  updatedAt: users.updatedAt,
};

const adminVenueFields = {
  id: venues.id,
  name: venues.name,
  address: venues.address,
  areaName: venues.areaName,
  city: venues.city,
  status: venues.status,
  createdAt: venues.createdAt,
  suspendedAt: venues.suspendedAt,
  suspensionReason: venues.suspensionReason,
};

export async function countActivePlayers(db: Db) {
  const [row] = await db.select({ value: sql<number>`COUNT(*)::int` }).from(users)
    .where(and(eq(users.role, "PLAYER"), inArray(users.status, [...ACTIVE_USER_STATUSES])));
  return safeCount(row?.value);
}

export async function countOpenMatches(db: Db) {
  const [row] = await db.select({ value: sql<number>`COUNT(*)::int` }).from(matchRooms)
    .where(and(eq(matchRooms.status, "OPEN"), isNull(matchRooms.hiddenAt)));
  return safeCount(row?.value);
}

export async function todayPaymentSummary(db: Db, now = new Date()) {
  const start = vietnamDayStart(now);
  const [row] = await db.select({
    count: sql<number>`COUNT(*)::int`,
    amount: sql<number>`CAST(COALESCE(SUM(${matchPayments.amount}), 0) AS int)`,
  }).from(matchPayments).where(and(eq(matchPayments.status, "PAID"), gte(matchPayments.paidAt, start)));
  return { count: safeCount(row?.count), amount: safeCount(row?.amount) };
}

export async function countPendingReports(db: Db) {
  const [row] = await db.select({ value: sql<number>`COUNT(*)::int` }).from(violationReports)
    .where(eq(violationReports.status, "PENDING"));
  return safeCount(row?.value);
}

export async function countPendingVenues(db: Db) {
  const [row] = await db.select({ value: sql<number>`COUNT(*)::int` }).from(venues)
    .where(eq(venues.status, "PENDING_REVIEW"));
  return safeCount(row?.value);
}

export async function countDisputedStatements(db: Db) {
  const [row] = await db.select({ value: sql<number>`COUNT(*)::int` }).from(reconciliationStatements)
    .where(eq(reconciliationStatements.status, "DISPUTED"));
  return safeCount(row?.value);
}

export async function refundReconciliationSummary(db: Db) {
  const [row] = await db.select({
    count: sql<number>`COUNT(*)::int`,
    amount: sql<number>`CAST(COALESCE(SUM(${matchRefunds.amount}), 0) AS int)`,
  }).from(matchRefunds).where(or(ne(matchRefunds.status, "COMPLETED"), eq(matchRefunds.reconciliationStatus, "REQUESTED")));
  return { count: safeCount(row?.count), amount: safeCount(row?.amount) };
}

export async function latestPendingVenues(db: Db, limit = 3) {
  return db.select({ id: venues.id, name: venues.name, createdAt: venues.createdAt }).from(venues)
    .where(eq(venues.status, "PENDING_REVIEW")).orderBy(desc(venues.createdAt)).limit(limit);
}

export async function latestPendingReports(db: Db, limit = 3) {
  return db.select({
    id: violationReports.id,
    category: violationReports.category,
    description: violationReports.description,
    createdAt: violationReports.createdAt,
    reportedName: users.displayName,
    reportedEmail: users.email,
  }).from(violationReports)
    .innerJoin(users, eq(users.id, violationReports.reportedUserId))
    .where(eq(violationReports.status, "PENDING"))
    .orderBy(desc(violationReports.createdAt)).limit(limit);
}

export async function latestPendingRefunds(db: Db, limit = 3) {
  return db.select({
    id: matchRefunds.id,
    amount: matchRefunds.amount,
    status: matchRefunds.status,
    reconciliationStatus: matchRefunds.reconciliationStatus,
    createdAt: matchRefunds.createdAt,
    userName: users.displayName,
    userEmail: users.email,
  }).from(matchRefunds)
    .innerJoin(users, eq(users.id, matchRefunds.userId))
    .where(or(ne(matchRefunds.status, "COMPLETED"), eq(matchRefunds.reconciliationStatus, "REQUESTED")))
    .orderBy(desc(matchRefunds.createdAt)).limit(limit);
}

export async function attentionMatches(db: Db, limit = 5) {
  return db.select({
    id: matchRooms.id,
    status: matchRooms.status,
    minPlayers: matchRooms.minPlayers,
    maxPlayers: matchRooms.maxPlayers,
    cutoffAt: matchRooms.cutoffAt,
    createdAt: matchRooms.createdAt,
    hiddenAt: matchRooms.hiddenAt,
    hiddenReason: matchRooms.hiddenReason,
    venueId: venues.id,
    venueName: venues.name,
    courtName: courts.name,
    startsAt: courtSlots.startsAt,
    hostUserId: users.id,
    hostName: users.displayName,
    hostEmail: users.email,
    participantCount: sql<number>`(SELECT COUNT(*)::int FROM match_participants p WHERE p.match_room_id = ${matchRooms.id} AND p.status IN ('PAID', 'HOLD'))`,
  }).from(matchRooms)
    .innerJoin(courtBookings, eq(courtBookings.id, matchRooms.courtBookingId))
    .innerJoin(courtSlots, eq(courtSlots.id, courtBookings.courtSlotId))
    .innerJoin(courts, eq(courts.id, courtSlots.courtId))
    .innerJoin(venues, eq(venues.id, courts.venueId))
    .innerJoin(users, eq(users.id, matchRooms.hostUserId))
    .where(or(inArray(matchRooms.status, ["OPEN", "PENDING_SETTLEMENT"]), sql`${matchRooms.hiddenAt} IS NOT NULL`))
    .orderBy(desc(matchRooms.createdAt)).limit(limit);
}

export async function listPlayers(db: Db, input: { search: string; status: "ALL" | "ACTIVE" | "LOCKED" }) {
  const conditions = [eq(users.role, "PLAYER")];
  if (input.status === "ACTIVE") conditions.push(inArray(users.status, [...ACTIVE_USER_STATUSES]));
  if (input.status === "LOCKED") conditions.push(eq(users.status, "LOCKED"));
  if (input.search) {
    const value = pattern(input.search);
    conditions.push(or(
      ilike(users.email, value),
      ilike(users.displayName, value),
      ilike(users.phone, value),
      sql`${users.id}::text ILIKE ${value}`,
    )!);
  }
  return db.select(playerFields).from(users).where(and(...conditions))
    .orderBy(asc(users.displayName), asc(users.email)).limit(100);
}

export async function setPlayerStatus(
  db: Db,
  playerId: string,
  actorId: string,
  input: { action: "LOCK" | "UNLOCK"; note: string },
) {
  return db.transaction(async (tx) => {
    await tx.execute(sql`SELECT id FROM users WHERE id = ${playerId} FOR UPDATE`);
    const [player] = await tx.select(playerFields).from(users).where(eq(users.id, playerId));
    if (!player) notFound("Player not found");
    if (player.role !== "PLAYER") conflict("Only player accounts can be moderated here");
    const isActive = (ACTIVE_USER_STATUSES as readonly string[]).includes(player.status);
    if (input.action === "LOCK" && (!isActive || player.status === "LOCKED")) {
      conflict("Player account is not active");
    }
    if (input.action === "UNLOCK" && player.status !== "LOCKED") {
      conflict("Player account is not locked");
    }
    const [updated] = await tx.update(users).set({
      status: input.action === "LOCK" ? "LOCKED" : "ACTIVE",
      updatedAt: new Date(),
    }).where(eq(users.id, playerId)).returning(playerFields);
    await audit(tx, actorId, "user", playerId, input.action === "LOCK" ? "PLAYER_LOCKED" : "PLAYER_UNLOCKED", input.note);
    return updated;
  });
}

export async function listTeams(
  db: Db,
  input: { search: string; status: "ALL" | "DRAFT" | "OPEN" | "PENDING_SETTLEMENT" | "CONFIRMED" | "CANCELLED" },
) {
  const conditions = [];
  if (input.status !== "ALL") conditions.push(eq(matchRooms.status, input.status));
  if (input.search) {
    const value = pattern(input.search);
    conditions.push(or(
      ilike(venues.name, value),
      ilike(users.displayName, value),
      ilike(users.email, value),
      sql`${matchRooms.id}::text ILIKE ${value}`,
    )!);
  }
  return db.select({
    id: matchRooms.id,
    status: matchRooms.status,
    minPlayers: matchRooms.minPlayers,
    maxPlayers: matchRooms.maxPlayers,
    cutoffAt: matchRooms.cutoffAt,
    createdAt: matchRooms.createdAt,
    hiddenAt: matchRooms.hiddenAt,
    hiddenReason: matchRooms.hiddenReason,
    venueId: venues.id,
    venueName: venues.name,
    courtName: courts.name,
    startsAt: courtSlots.startsAt,
    hostUserId: users.id,
    hostName: users.displayName,
    hostEmail: users.email,
    participantCount: sql<number>`(SELECT COUNT(*)::int FROM match_participants p WHERE p.match_room_id = ${matchRooms.id} AND p.status IN ('PAID', 'HOLD'))`,
  }).from(matchRooms)
    .innerJoin(courtBookings, eq(courtBookings.id, matchRooms.courtBookingId))
    .innerJoin(courtSlots, eq(courtSlots.id, courtBookings.courtSlotId))
    .innerJoin(courts, eq(courts.id, courtSlots.courtId))
    .innerJoin(venues, eq(venues.id, courts.venueId))
    .innerJoin(users, eq(users.id, matchRooms.hostUserId))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(matchRooms.createdAt)).limit(100);
}

export async function setTeamVisibility(
  db: Db,
  matchId: string,
  actorId: string,
  input: { action: "HIDE" | "RESTORE"; note: string },
) {
  return db.transaction(async (tx) => {
    await tx.execute(sql`SELECT id FROM match_rooms WHERE id = ${matchId} FOR UPDATE`);
    const [room] = await tx.select({
      id: matchRooms.id,
      hostUserId: matchRooms.hostUserId,
      hiddenAt: matchRooms.hiddenAt,
      hiddenReason: matchRooms.hiddenReason,
      status: matchRooms.status,
    }).from(matchRooms).where(eq(matchRooms.id, matchId));
    if (!room) notFound("Team not found");
    if (input.action === "HIDE" && room.hiddenAt) conflict("Team is already hidden");
    if (input.action === "RESTORE" && !room.hiddenAt) conflict("Team is not hidden");
    const now = new Date();
    const [updated] = await tx.update(matchRooms).set({
      hiddenAt: input.action === "HIDE" ? now : null,
      hiddenByUserId: input.action === "HIDE" ? actorId : null,
      hiddenReason: input.action === "HIDE" ? input.note.trim() : null,
    }).where(eq(matchRooms.id, matchId)).returning({
      id: matchRooms.id,
      hiddenAt: matchRooms.hiddenAt,
      hiddenReason: matchRooms.hiddenReason,
      status: matchRooms.status,
    });
    await audit(tx, actorId, "match_room", matchId, input.action === "HIDE" ? "TEAM_HIDDEN" : "TEAM_RESTORED", input.note);
    await createNotification(tx, {
      userId: room.hostUserId,
      matchRoomId: room.id,
      type: "MATCH_MODERATION",
      category: "MATCH",
      title: input.action === "HIDE" ? "Đội đã bị ẩn khỏi công khai" : "Đội đã được hiển thị lại",
      body: input.action === "HIDE"
        ? `Đội của bạn đã bị ẩn khỏi danh sách khám phá: ${input.note.trim()}. Thành viên vẫn xem được thông tin đội.`
        : `Đội của bạn đã được hiển thị lại: ${input.note.trim()}.`,
      entityType: "MATCH",
      entityId: room.id,
      targetUrl: `/nguoi-choi/chi-tiet-doi-cua-toi?matchId=${encodeURIComponent(room.id)}`,
      dedupeKey: `match:moderation:${room.id}:${input.action}:${now.toISOString()}`,
    });
    return updated;
  });
}

export async function listTransactions(
  db: Db,
  input: { search: string; type: "ALL" | "PAYMENT" | "REFUND" },
) {
  const payments = input.type === "REFUND" ? [] : await (() => {
    const conditions = [];
    if (input.search) {
      const value = pattern(input.search);
      conditions.push(or(
        ilike(users.email, value),
        ilike(users.displayName, value),
        ilike(venues.name, value),
        sql`${matchPayments.id}::text ILIKE ${value}`,
        sql`${matchPayments.orderCode}::text ILIKE ${value}`,
      )!);
    }
    return db.select({
      id: matchPayments.id,
      transactionType: sql<string>`'PAYMENT'`,
      status: matchPayments.status,
      amount: matchPayments.amount,
      paymentKind: matchPayments.kind,
      orderCode: matchPayments.orderCode,
      createdAt: matchPayments.createdAt,
      paidAt: matchPayments.paidAt,
      userId: users.id,
      userName: users.displayName,
      userEmail: users.email,
      matchRoomId: matchRooms.id,
      venueName: venues.name,
      reason: sql<string | null>`NULL`,
      reconciliationStatus: sql<string>`'NONE'`,
      reconciliationNote: sql<string | null>`NULL`,
    }).from(matchPayments)
      .innerJoin(users, eq(users.id, matchPayments.userId))
      .innerJoin(matchRooms, eq(matchRooms.id, matchPayments.matchRoomId))
      .innerJoin(courtBookings, eq(courtBookings.id, matchRooms.courtBookingId))
      .innerJoin(courtSlots, eq(courtSlots.id, courtBookings.courtSlotId))
      .innerJoin(courts, eq(courts.id, courtSlots.courtId))
      .innerJoin(venues, eq(venues.id, courts.venueId))
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(matchPayments.createdAt)).limit(150);
  })();

  const refunds = input.type === "PAYMENT" ? [] : await (() => {
    const conditions = [];
    if (input.search) {
      const value = pattern(input.search);
      conditions.push(or(
        ilike(users.email, value),
        ilike(users.displayName, value),
        ilike(venues.name, value),
        ilike(matchRefunds.reason, value),
        sql`${matchRefunds.id}::text ILIKE ${value}`,
      )!);
    }
    return db.select({
      id: matchRefunds.id,
      transactionType: sql<string>`'REFUND'`,
      status: matchRefunds.status,
      amount: matchRefunds.amount,
      paymentKind: sql<string | null>`NULL`,
      orderCode: matchPayments.orderCode,
      createdAt: matchRefunds.createdAt,
      paidAt: sql<Date | null>`NULL`,
      userId: users.id,
      userName: users.displayName,
      userEmail: users.email,
      matchRoomId: matchRooms.id,
      venueName: venues.name,
      reason: matchRefunds.reason,
      reconciliationStatus: matchRefunds.reconciliationStatus,
      reconciliationNote: matchRefunds.reconciliationNote,
    }).from(matchRefunds)
      .innerJoin(users, eq(users.id, matchRefunds.userId))
      .innerJoin(matchPayments, eq(matchPayments.id, matchRefunds.paymentId))
      .innerJoin(matchRooms, eq(matchRooms.id, matchRefunds.matchRoomId))
      .innerJoin(courtBookings, eq(courtBookings.id, matchRooms.courtBookingId))
      .innerJoin(courtSlots, eq(courtSlots.id, courtBookings.courtSlotId))
      .innerJoin(courts, eq(courts.id, courtSlots.courtId))
      .innerJoin(venues, eq(venues.id, courts.venueId))
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(matchRefunds.createdAt)).limit(150);
  })();

  return [...payments, ...refunds]
    .sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime())
    .slice(0, 150);
}

export async function transactionSummary(db: Db, now = new Date()) {
  const start = vietnamDayStart(now);
  const [payments] = await db.select({
    count: sql<number>`COUNT(*)::int`,
    amount: sql<number>`CAST(COALESCE(SUM(${matchPayments.amount}), 0) AS int)`,
  }).from(matchPayments).where(and(eq(matchPayments.status, "PAID"), gte(matchPayments.paidAt, start)));
  const [refunds] = await db.select({
    count: sql<number>`COUNT(*)::int`,
  }).from(matchRefunds).where(gte(matchRefunds.createdAt, start));
  const [pending] = await db.select({
    count: sql<number>`COUNT(*)::int`,
    amount: sql<number>`CAST(COALESCE(SUM(${matchRefunds.amount}), 0) AS int)`,
  }).from(matchRefunds).where(or(ne(matchRefunds.status, "COMPLETED"), eq(matchRefunds.reconciliationStatus, "REQUESTED")));
  return {
    todayCount: safeCount(payments?.count) + safeCount(refunds?.count),
    todayPaymentAmount: safeCount(payments?.amount),
    reconcilingCount: safeCount(pending?.count),
    pendingRefundCount: safeCount(pending?.count),
    pendingRefundAmount: safeCount(pending?.amount),
  };
}

export async function getRefundDetail(db: Db, matchId: string) {
  const [match] = await db.select({
    id: matchRooms.id,
    status: matchRooms.status,
    createdAt: matchRooms.createdAt,
    closedAt: matchRooms.closedAt,
    cancelReason: matchRooms.cancelReason,
    courtPrice: matchRooms.courtPrice,
    depositAmount: matchRooms.depositAmount,
    startsAt: courtSlots.startsAt,
    endsAt: courtSlots.endsAt,
    courtName: courts.name,
    venueId: venues.id,
    venueName: venues.name,
    venueAddress: venues.address,
    venueAreaName: venues.areaName,
    venueCity: venues.city,
    hostId: users.id,
    hostName: users.displayName,
    hostEmail: users.email,
  }).from(matchRooms)
    .innerJoin(courtBookings, eq(courtBookings.id, matchRooms.courtBookingId))
    .innerJoin(courtSlots, eq(courtSlots.id, courtBookings.courtSlotId))
    .innerJoin(courts, eq(courts.id, courtSlots.courtId))
    .innerJoin(venues, eq(venues.id, courts.venueId))
    .innerJoin(users, eq(users.id, matchRooms.hostUserId))
    .where(eq(matchRooms.id, matchId));
  if (!match) notFound("Refund record not found");

  const refunds = await db.select({
    id: matchRefunds.id,
    paymentId: matchRefunds.paymentId,
    userId: users.id,
    userName: users.displayName,
    userEmail: users.email,
    amount: matchRefunds.amount,
    reason: matchRefunds.reason,
    status: matchRefunds.status,
    reconciliationStatus: matchRefunds.reconciliationStatus,
    reconciliationNote: matchRefunds.reconciliationNote,
    reconciliationRequestedAt: matchRefunds.reconciliationRequestedAt,
    reconciliationResolvedAt: matchRefunds.reconciliationResolvedAt,
    createdAt: matchRefunds.createdAt,
    paymentStatus: matchPayments.status,
    paymentKind: matchPayments.kind,
    orderCode: matchPayments.orderCode,
  }).from(matchRefunds)
    .innerJoin(users, eq(users.id, matchRefunds.userId))
    .innerJoin(matchPayments, eq(matchPayments.id, matchRefunds.paymentId))
    .where(eq(matchRefunds.matchRoomId, matchId))
    .orderBy(asc(matchRefunds.createdAt));

  const payments = await db.select({
    id: matchPayments.id,
    userId: users.id,
    userName: users.displayName,
    userEmail: users.email,
    kind: matchPayments.kind,
    amount: matchPayments.amount,
    status: matchPayments.status,
    orderCode: matchPayments.orderCode,
    refundedAmount: matchPayments.refundedAmount,
    paidAt: matchPayments.paidAt,
    createdAt: matchPayments.createdAt,
  }).from(matchPayments)
    .innerJoin(users, eq(users.id, matchPayments.userId))
    .where(eq(matchPayments.matchRoomId, matchId))
    .orderBy(asc(matchPayments.createdAt));

  const events = await db.select({
    id: matchAuditLog.id,
    action: matchAuditLog.action,
    details: matchAuditLog.details,
    createdAt: matchAuditLog.createdAt,
    actorName: users.displayName,
    actorEmail: users.email,
  }).from(matchAuditLog)
    .leftJoin(users, eq(users.id, matchAuditLog.actorUserId))
    .where(eq(matchAuditLog.matchRoomId, matchId))
    .orderBy(asc(matchAuditLog.createdAt));

  return { match, refunds, payments, events };
}

export async function reconcileRefund(
  db: Db,
  refundId: string,
  actorId: string,
  input: { action: "REQUEST" | "RESOLVE"; note: string },
) {
  return db.transaction(async (tx) => {
    await tx.execute(sql`SELECT id FROM match_refunds WHERE id = ${refundId} FOR UPDATE`);
    const [refund] = await tx.select().from(matchRefunds).where(eq(matchRefunds.id, refundId));
    if (!refund) notFound("Refund not found");
    const now = new Date();
    if (input.action === "REQUEST") {
      if (refund.reconciliationStatus === "REQUESTED") conflict("Refund reconciliation is already requested");
      const [updated] = await tx.update(matchRefunds).set({
        reconciliationStatus: "REQUESTED",
        reconciliationNote: input.note.trim(),
        reconciliationRequestedAt: now,
        reconciliationRequestedByUserId: actorId,
        reconciliationResolvedAt: null,
        reconciliationResolvedByUserId: null,
      }).where(eq(matchRefunds.id, refundId)).returning();
      await audit(tx, actorId, "match_refund", refundId, "REFUND_RECONCILIATION_REQUESTED", input.note);
      return updated;
    }
    if (refund.reconciliationStatus !== "REQUESTED") conflict("Refund reconciliation is not requested");
    const [updated] = await tx.update(matchRefunds).set({
      reconciliationStatus: "RESOLVED",
      reconciliationNote: input.note.trim(),
      reconciliationResolvedAt: now,
      reconciliationResolvedByUserId: actorId,
    }).where(eq(matchRefunds.id, refundId)).returning();
    await audit(tx, actorId, "match_refund", refundId, "REFUND_RECONCILIATION_RESOLVED", input.note);
    return updated;
  });
}

export async function listTrustScore(db: Db, search: string) {
  const searchPattern = search ? pattern(search) : "";
  const userCondition = search
    ? or(
      ilike(users.email, searchPattern),
      ilike(users.displayName, searchPattern),
      sql`${users.id}::text ILIKE ${searchPattern}`,
    )
    : undefined;

  const players = await db.select({
    ...playerFields,
    reputationUpdatedAt: users.reputationUpdatedAt,
  }).from(users).where(and(eq(users.role, "PLAYER"), userCondition))
    .orderBy(asc(users.reputationScore), asc(users.displayName)).limit(100);

  const appeals = await db.select({
    id: reputationAppeals.id,
    userId: users.id,
    userName: users.displayName,
    userEmail: users.email,
    reputationEventId: reputationAppeals.reputationEventId,
    reason: reputationAppeals.reason,
    evidence: reputationAppeals.evidence,
    status: reputationAppeals.status,
    decisionNote: reputationAppeals.decisionNote,
    decidedAt: reputationAppeals.decidedAt,
    createdAt: reputationAppeals.createdAt,
  }).from(reputationAppeals)
    .innerJoin(users, eq(users.id, reputationAppeals.userId))
    .where(and(eq(reputationAppeals.status, "PENDING"), userCondition))
    .orderBy(asc(reputationAppeals.createdAt)).limit(100);

  const events = await db.select({
    id: reputationEvents.id,
    userId: users.id,
    userName: users.displayName,
    userEmail: users.email,
    scoreDelta: reputationEvents.scoreDelta,
    scoreBefore: reputationEvents.scoreBefore,
    scoreAfter: reputationEvents.scoreAfter,
    reason: reputationEvents.reason,
    eventType: reputationEvents.eventType,
    createdAt: reputationEvents.createdAt,
  }).from(reputationEvents)
    .innerJoin(users, eq(users.id, reputationEvents.userId))
    .where(userCondition)
    .orderBy(desc(reputationEvents.createdAt)).limit(50);

  const history = await db.select({
    id: reputationAppeals.id,
    userId: users.id,
    userName: users.displayName,
    userEmail: users.email,
    status: reputationAppeals.status,
    decisionNote: reputationAppeals.decisionNote,
    decidedAt: reputationAppeals.decidedAt,
    createdAt: reputationAppeals.createdAt,
  }).from(reputationAppeals)
    .innerJoin(users, eq(users.id, reputationAppeals.userId))
    .where(and(ne(reputationAppeals.status, "PENDING"), userCondition))
    .orderBy(desc(reputationAppeals.decidedAt)).limit(30);

  return { players, appeals, events, history };
}

export async function decideAppeal(
  db: Db,
  appealId: string,
  actorId: string,
  input: { decision: "ACCEPT" | "REJECT"; note: string },
) {
  return db.transaction(async (tx) => {
    await tx.execute(sql`SELECT id FROM reputation_appeals WHERE id = ${appealId} FOR UPDATE`);
    const [appeal] = await tx.select().from(reputationAppeals).where(eq(reputationAppeals.id, appealId));
    if (!appeal) notFound("Appeal not found");
    if (appeal.status !== "PENDING") conflict("Appeal is already decided");
    const now = new Date();
    if (input.decision === "ACCEPT" && appeal.reputationEventId) {
      const [event] = await tx.select().from(reputationEvents)
        .where(eq(reputationEvents.id, appeal.reputationEventId));
      if (event && event.userId === appeal.userId) {
        await tx.execute(sql`SELECT id FROM users WHERE id = ${appeal.userId} FOR UPDATE`);
        const [user] = await tx.select({ reputationScore: users.reputationScore })
          .from(users).where(eq(users.id, appeal.userId));
        if (user) {
          const before = user.reputationScore;
          const after = clampReputation(before - event.scoreDelta);
          await tx.insert(reputationEvents).values({
            userId: appeal.userId,
            matchReviewId: event.matchReviewId,
            matchParticipantId: event.matchParticipantId,
            scoreDelta: after - before,
            reason: `Appeal accepted: ${input.note.trim()}`,
            eventType: "APPEAL_REVERSAL",
            scoreBefore: before,
            scoreAfter: after,
            idempotencyKey: `appeal-${appeal.id}`,
            createdByUserId: actorId,
          }).onConflictDoNothing({ target: reputationEvents.idempotencyKey });
          await tx.update(users).set({
            reputationScore: after,
            reputationUpdatedAt: now,
            updatedAt: now,
          }).where(eq(users.id, appeal.userId));
        }
      }
    }
    const [updated] = await tx.update(reputationAppeals).set({
      status: input.decision === "ACCEPT" ? "ACCEPTED" : "REJECTED",
      decisionNote: input.note.trim(),
      decidedByUserId: actorId,
      decidedAt: now,
      updatedAt: now,
    }).where(eq(reputationAppeals.id, appealId)).returning();
    await audit(tx, actorId, "reputation_appeal", appealId, `APPEAL_${input.decision}`, input.note);
    return updated;
  });
}

export async function createReputationAppeal(
  db: Db,
  userId: string,
  input: { reputationEventId: string; reason: string; evidence?: string },
) {
  return db.transaction(async (tx) => {
    const [event] = await tx.select({ id: reputationEvents.id, userId: reputationEvents.userId })
      .from(reputationEvents).where(eq(reputationEvents.id, input.reputationEventId));
    if (!event || event.userId !== userId) notFound("Reputation event not found");
    const [pending] = await tx.select({ id: reputationAppeals.id }).from(reputationAppeals)
      .where(and(
        eq(reputationAppeals.userId, userId),
        eq(reputationAppeals.reputationEventId, input.reputationEventId),
        eq(reputationAppeals.status, "PENDING"),
      ));
    if (pending) conflict("An appeal for this event is already pending");
    const [appeal] = await tx.insert(reputationAppeals).values({
      userId,
      reputationEventId: input.reputationEventId,
      reason: input.reason.trim(),
      evidence: input.evidence?.trim() || null,
    }).returning();
    return appeal;
  });
}

export async function listReviews(
  db: Db,
  input: { search: string; status: "ALL" | "VISIBLE" | "APPROVED" | "HIDDEN" },
) {
  const reviewerUser = alias(users, "reviewer_user");
  const revieweeUser = alias(users, "reviewee_user");
  const reviewerParticipant = alias(matchParticipants, "reviewer_participant");
  const revieweeParticipant = alias(matchParticipants, "reviewee_participant");
  const conditions = [];
  if (input.status !== "ALL") conditions.push(eq(matchReviews.moderationStatus, input.status));
  if (input.search) {
    const value = pattern(input.search);
    conditions.push(or(
      ilike(matchReviews.comment, value),
      ilike(reviewerUser.displayName, value),
      ilike(reviewerUser.email, value),
      ilike(revieweeUser.displayName, value),
      ilike(revieweeUser.email, value),
      sql`${matchReviews.id}::text ILIKE ${value}`,
    )!);
  }
  return db.select({
    id: matchReviews.id,
    matchRoomId: matchReviews.matchRoomId,
    rating: matchReviews.rating,
    comment: matchReviews.comment,
    recommendedLevel: matchReviews.recommendedLevel,
    createdAt: matchReviews.createdAt,
    moderationStatus: matchReviews.moderationStatus,
    moderationNote: matchReviews.moderationNote,
    moderatedAt: matchReviews.moderatedAt,
    venueName: venues.name,
    startsAt: courtSlots.startsAt,
    reviewerId: reviewerUser.id,
    reviewerName: reviewerUser.displayName,
    reviewerEmail: reviewerUser.email,
    revieweeId: revieweeUser.id,
    revieweeName: revieweeUser.displayName,
    revieweeEmail: revieweeUser.email,
  }).from(matchReviews)
    .innerJoin(matchRooms, eq(matchRooms.id, matchReviews.matchRoomId))
    .innerJoin(courtBookings, eq(courtBookings.id, matchRooms.courtBookingId))
    .innerJoin(courtSlots, eq(courtSlots.id, courtBookings.courtSlotId))
    .innerJoin(courts, eq(courts.id, courtSlots.courtId))
    .innerJoin(venues, eq(venues.id, courts.venueId))
    .innerJoin(reviewerParticipant, eq(reviewerParticipant.id, matchReviews.reviewerParticipantId))
    .innerJoin(revieweeParticipant, eq(revieweeParticipant.id, matchReviews.revieweeParticipantId))
    .innerJoin(reviewerUser, eq(reviewerUser.id, reviewerParticipant.userId))
    .innerJoin(revieweeUser, eq(revieweeUser.id, revieweeParticipant.userId))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(matchReviews.createdAt)).limit(100);
}

export async function moderateReview(
  db: Db,
  reviewId: string,
  actorId: string,
  input: { action: "HIDE" | "KEEP"; note: string },
) {
  return db.transaction(async (tx) => {
    await tx.execute(sql`SELECT id FROM match_reviews WHERE id = ${reviewId} FOR UPDATE`);
    const [review] = await tx.select().from(matchReviews).where(eq(matchReviews.id, reviewId));
    if (!review) notFound("Review not found");
    if (input.action === "HIDE" && review.moderationStatus === "HIDDEN") conflict("Review is already hidden");
    if (input.action === "KEEP" && review.moderationStatus === "APPROVED") conflict("Review is already approved");
    const [updated] = await tx.update(matchReviews).set({
      moderationStatus: input.action === "HIDE" ? "HIDDEN" : "APPROVED",
      moderationNote: input.note.trim(),
      moderatedAt: new Date(),
      moderatedByUserId: actorId,
    }).where(eq(matchReviews.id, reviewId)).returning();
    await audit(tx, actorId, "match_review", reviewId, input.action === "HIDE" ? "REVIEW_HIDDEN" : "REVIEW_APPROVED", input.note);
    return updated;
  });
}

export async function findUserBasicById(db: Db, userId: string) {
  const [user] = await db.select({ id: users.id, role: users.role, email: users.email, displayName: users.displayName })
    .from(users).where(eq(users.id, userId));
  return user;
}

export async function findMatchRoomBasicById(db: Db, matchId: string) {
  const [room] = await db.select({ id: matchRooms.id }).from(matchRooms).where(eq(matchRooms.id, matchId));
  return room;
}

export async function insertViolationReport(
  db: Db,
  reporterUserId: string,
  input: { reportedUserId: string; matchRoomId?: string | null; category: string; description: string },
) {
  const [report] = await db.insert(violationReports).values({
    reporterUserId,
    reportedUserId: input.reportedUserId,
    matchRoomId: input.matchRoomId || null,
    category: input.category,
    description: input.description.trim(),
  }).returning();
  return report;
}

export async function listViolationReports(
  db: Db,
  input: { search: string; status: "ALL" | "PENDING" | "UNDER_VERIFICATION" | "CLOSED" },
) {
  const reporterUser = alias(users, "reporter_user");
  const reportedUser = alias(users, "reported_user");
  const conditions = [];
  if (input.status !== "ALL") conditions.push(eq(violationReports.status, input.status));
  if (input.search) {
    const value = pattern(input.search);
    conditions.push(or(
      ilike(violationReports.description, value),
      ilike(violationReports.category, value),
      ilike(reporterUser.displayName, value),
      ilike(reporterUser.email, value),
      ilike(reportedUser.displayName, value),
      ilike(reportedUser.email, value),
      sql`${violationReports.id}::text ILIKE ${value}`,
    )!);
  }
  const reports = await db.select({
    id: violationReports.id,
    category: violationReports.category,
    description: violationReports.description,
    status: violationReports.status,
    resolutionNote: violationReports.resolutionNote,
    createdAt: violationReports.createdAt,
    updatedAt: violationReports.updatedAt,
    closedAt: violationReports.closedAt,
    reporterId: reporterUser.id,
    reporterName: reporterUser.displayName,
    reporterEmail: reporterUser.email,
    reportedId: reportedUser.id,
    reportedName: reportedUser.displayName,
    reportedEmail: reportedUser.email,
    matchRoomId: violationReports.matchRoomId,
    venueName: venues.name,
  }).from(violationReports)
    .innerJoin(reporterUser, eq(reporterUser.id, violationReports.reporterUserId))
    .innerJoin(reportedUser, eq(reportedUser.id, violationReports.reportedUserId))
    .leftJoin(matchRooms, eq(matchRooms.id, violationReports.matchRoomId))
    .leftJoin(courtBookings, eq(courtBookings.id, matchRooms.courtBookingId))
    .leftJoin(courtSlots, eq(courtSlots.id, courtBookings.courtSlotId))
    .leftJoin(courts, eq(courts.id, courtSlots.courtId))
    .leftJoin(venues, eq(venues.id, courts.venueId))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(violationReports.createdAt)).limit(100);

  const counts = await db.select({
    status: violationReports.status,
    count: sql<number>`COUNT(*)::int`,
  }).from(violationReports).groupBy(violationReports.status);
  const countMap: Record<string, number> = { PENDING: 0, UNDER_VERIFICATION: 0, CLOSED: 0 };
  for (const row of counts) countMap[row.status] = safeCount(row.count);
  return {
    reports,
    counts: {
      pending: countMap.PENDING,
      underVerification: countMap.UNDER_VERIFICATION,
      closed: countMap.CLOSED,
      all: countMap.PENDING + countMap.UNDER_VERIFICATION + countMap.CLOSED,
    },
  };
}

export async function updateViolationReport(
  db: Db,
  reportId: string,
  actorId: string,
  input: { status: "UNDER_VERIFICATION" | "CLOSED"; note: string },
) {
  return db.transaction(async (tx) => {
    await tx.execute(sql`SELECT id FROM violation_reports WHERE id = ${reportId} FOR UPDATE`);
    const [report] = await tx.select().from(violationReports).where(eq(violationReports.id, reportId));
    if (!report) notFound("Report not found");
    if (report.status === "CLOSED") conflict("Report is already closed");
    if (report.status === input.status) conflict("Report is already in this status");
    if (input.status === "UNDER_VERIFICATION" && report.status !== "PENDING") {
      conflict("Only pending reports can move to verification");
    }
    const now = new Date();
    const [updated] = await tx.update(violationReports).set({
      status: input.status,
      resolutionNote: input.note.trim(),
      handledByUserId: actorId,
      updatedAt: now,
      closedAt: input.status === "CLOSED" ? now : null,
    }).where(eq(violationReports.id, reportId)).returning();
    await audit(tx, actorId, "violation_report", reportId, `REPORT_${input.status}`, input.note);
    return updated;
  });
}

async function ensureSettings(db: Db | Tx) {
  await db.insert(platformSettings).values({ id: true }).onConflictDoNothing({ target: platformSettings.id });
}

function serializeSettings(row: typeof platformSettings.$inferSelect) {
  return {
    values: {
      systemName: row.systemName,
      supportEmail: row.supportEmail ?? "",
      supportPhone: row.supportPhone ?? "",
      maintenanceStartAt: row.maintenanceStartAt ? row.maintenanceStartAt.toISOString() : null,
      maintenanceEndAt: row.maintenanceEndAt ? row.maintenanceEndAt.toISOString() : null,
      maintenanceMessage: row.maintenanceMessage,
      paymentTimeoutMinutes: row.paymentTimeoutMinutes,
      withdrawalCutoffHours: row.withdrawalCutoffHours,
      bookingCancelCutoffHours: row.bookingCancelCutoffHours,
      sosPostingFee: row.sosPostingFee,
      cancellationPolicy: row.cancellationPolicy,
    } satisfies PlatformSettingsValues,
    draft: row.draft ? { ...row.draft, sosPostingFee: row.draft.sosPostingFee ?? row.sosPostingFee } : null,
    maintenanceActive: row.maintenanceActive,
    lastApplyNote: row.lastApplyNote,
    lastAppliedAt: row.lastAppliedAt,
    updatedAt: row.updatedAt,
  };
}

export async function getSettings(db: Db) {
  await ensureSettings(db);
  const [row] = await db.select().from(platformSettings).where(eq(platformSettings.id, true));
  if (!row) notFound("Settings not found");
  return serializeSettings(row);
}

function valuesToColumns(values: PlatformSettingsValues) {
  return {
    systemName: values.systemName.trim(),
    supportEmail: values.supportEmail?.trim() || null,
    supportPhone: values.supportPhone?.trim() || null,
    maintenanceStartAt: values.maintenanceStartAt ? new Date(values.maintenanceStartAt) : null,
    maintenanceEndAt: values.maintenanceEndAt ? new Date(values.maintenanceEndAt) : null,
    maintenanceMessage: values.maintenanceMessage.trim(),
    paymentTimeoutMinutes: values.paymentTimeoutMinutes,
    withdrawalCutoffHours: values.withdrawalCutoffHours,
    bookingCancelCutoffHours: values.bookingCancelCutoffHours,
    sosPostingFee: values.sosPostingFee,
    cancellationPolicy: values.cancellationPolicy.trim(),
  };
}

export async function updateSettings(
  db: Db,
  actorId: string,
  input: { action: "SAVE_DRAFT" | "APPLY"; note?: string; values: PlatformSettingsValues },
) {
  const result = await db.transaction(async (tx) => {
    await ensureSettings(tx);
    await tx.execute(sql`SELECT id FROM platform_settings WHERE id = true FOR UPDATE`);
    const now = new Date();
    const [row] = input.action === "SAVE_DRAFT"
      ? await tx.update(platformSettings).set({
        draft: input.values,
        updatedAt: now,
        updatedByUserId: actorId,
      }).where(eq(platformSettings.id, true)).returning()
      : await tx.update(platformSettings).set({
        ...valuesToColumns(input.values),
        maintenanceActive: Boolean(input.values.maintenanceStartAt && input.values.maintenanceEndAt),
        draft: null,
        lastApplyNote: input.note?.trim() || null,
        lastAppliedAt: now,
        lastAppliedByUserId: actorId,
        updatedAt: now,
        updatedByUserId: actorId,
      }).where(eq(platformSettings.id, true)).returning();
    if (!row) notFound("Settings not found");
    await audit(tx, actorId, "platform_settings", "global", input.action === "SAVE_DRAFT" ? "SETTINGS_DRAFT_SAVED" : "SETTINGS_APPLIED", input.note);
    return serializeSettings(row);
  });
  if (input.action === "APPLY") invalidateMaintenanceCache();
  return result;
}

export async function activateMaintenance(
  db: Db,
  actorId: string,
  input: { startAt: string; endAt: string; message: string; note: string },
) {
  const result = await db.transaction(async (tx) => {
    await ensureSettings(tx);
    await tx.execute(sql`SELECT id FROM platform_settings WHERE id = true FOR UPDATE`);
    const now = new Date();
    const [row] = await tx.update(platformSettings).set({
      maintenanceStartAt: new Date(input.startAt),
      maintenanceEndAt: new Date(input.endAt),
      maintenanceMessage: input.message.trim(),
      maintenanceActive: true,
      lastApplyNote: input.note.trim(),
      lastAppliedAt: now,
      lastAppliedByUserId: actorId,
      updatedAt: now,
      updatedByUserId: actorId,
    }).where(eq(platformSettings.id, true)).returning();
    if (!row) notFound("Settings not found");
    await audit(tx, actorId, "platform_settings", "global", "MAINTENANCE_ACTIVATED", input.note);
    return serializeSettings(row);
  });
  invalidateMaintenanceCache();
  return result;
}

export async function suspendVenue(db: Db, venueId: string, actorId: string, note: string) {
  return db.transaction(async (tx) => {
    await tx.execute(sql`SELECT id FROM venues WHERE id = ${venueId} FOR UPDATE`);
    const [owner] = await tx.select({ id: venues.id, ownerUserId: venues.ownerUserId, name: venues.name })
      .from(venues).where(eq(venues.id, venueId));
    const [updated] = await tx.update(venues).set({
      status: "INACTIVE",
      suspendedAt: new Date(),
      suspendedByUserId: actorId,
      suspensionReason: note.trim(),
    }).where(and(eq(venues.id, venueId), eq(venues.status, "ACTIVE"))).returning(adminVenueFields);
    if (!updated) {
      const [venue] = await tx.select({ id: venues.id, status: venues.status }).from(venues).where(eq(venues.id, venueId));
      if (!venue) notFound("Venue not found");
      conflict("Venue is not active");
    }
    await audit(tx, actorId, "venue", venueId, "VENUE_SUSPENDED", note);
    if (owner) await createNotification(tx, {
      userId: owner.ownerUserId,
      type: "VENUE_SUSPENDED",
      category: "VENUE",
      title: "Cụm sân đã tạm ngưng",
      body: `Cụm sân ${owner.name} đã tạm ngưng hoạt động.${note.trim() ? ` Lý do: ${note.trim()}` : ""}`,
      entityType: "VENUE",
      entityId: owner.id,
      targetUrl: "/doi-tac/thong-tin-cum-san",
      dedupeKey: `venue:suspended:${owner.id}:${updated.suspendedAt?.toISOString() ?? Date.now()}`,
    });
    return updated;
  });
}

export async function restoreVenue(db: Db, venueId: string, actorId: string, note: string) {
  return db.transaction(async (tx) => {
    await tx.execute(sql`SELECT id FROM venues WHERE id = ${venueId} FOR UPDATE`);
    const [owner] = await tx.select({ id: venues.id, ownerUserId: venues.ownerUserId, name: venues.name })
      .from(venues).where(eq(venues.id, venueId));
    const [updated] = await tx.update(venues).set({
      status: "ACTIVE",
      suspendedAt: null,
      suspendedByUserId: null,
      suspensionReason: null,
    }).where(and(
      eq(venues.id, venueId),
      eq(venues.status, "INACTIVE"),
      sql`${venues.suspendedAt} IS NOT NULL`,
    )).returning(adminVenueFields);
    if (!updated) {
      const [venue] = await tx.select({ id: venues.id, status: venues.status, suspendedAt: venues.suspendedAt })
        .from(venues).where(eq(venues.id, venueId));
      if (!venue) notFound("Venue not found");
      conflict("Venue is not suspended");
    }
    await audit(tx, actorId, "venue", venueId, "VENUE_RESTORED", note);
    if (owner) await createNotification(tx, {
      userId: owner.ownerUserId,
      type: "VENUE_RESTORED",
      category: "VENUE",
      title: "Cụm sân đã hoạt động trở lại",
      body: `Cụm sân ${owner.name} đã được khôi phục hoạt động.`,
      entityType: "VENUE",
      entityId: owner.id,
      targetUrl: "/doi-tac/thong-tin-cum-san",
      dedupeKey: `venue:restored:${owner.id}:${Date.now()}`,
    });
    return updated;
  });
}

export async function getMyReputation(db: Db, userId: string) {
  const [user] = await db.select({
    id: users.id,
    email: users.email,
    displayName: users.displayName,
    reputationScore: users.reputationScore,
    reputationUpdatedAt: users.reputationUpdatedAt,
  }).from(users).where(eq(users.id, userId));
  if (!user) notFound("User not found");
  const appeals = await db.select({
    id: reputationAppeals.id,
    reputationEventId: reputationAppeals.reputationEventId,
    reason: reputationAppeals.reason,
    evidence: reputationAppeals.evidence,
    status: reputationAppeals.status,
    decisionNote: reputationAppeals.decisionNote,
    decidedAt: reputationAppeals.decidedAt,
    createdAt: reputationAppeals.createdAt,
  }).from(reputationAppeals).where(eq(reputationAppeals.userId, userId))
    .orderBy(desc(reputationAppeals.createdAt));
  const events = await db.select({
    id: reputationEvents.id,
    scoreDelta: reputationEvents.scoreDelta,
    scoreBefore: reputationEvents.scoreBefore,
    scoreAfter: reputationEvents.scoreAfter,
    reason: reputationEvents.reason,
    eventType: reputationEvents.eventType,
    createdAt: reputationEvents.createdAt,
  }).from(reputationEvents).where(eq(reputationEvents.userId, userId))
    .orderBy(desc(reputationEvents.createdAt)).limit(100);
  const pending = new Set(appeals.filter((appeal) => appeal.status === "PENDING" && appeal.reputationEventId)
    .map((appeal) => appeal.reputationEventId));
  return {
    user,
    events: events.map((event) => ({ ...event, canAppeal: !pending.has(event.id) })),
    appeals,
  };
}

export async function listReportOptions(db: Db, userId: string) {
  const mine = await db.select({ matchRoomId: matchParticipants.matchRoomId })
    .from(matchParticipants).where(eq(matchParticipants.userId, userId));
  const matchIds = [...new Set(mine.map((item) => item.matchRoomId))];
  if (matchIds.length === 0) return [];
  const other = alias(matchParticipants, "other_participant");
  return db.select({
    matchRoomId: other.matchRoomId,
    reportedUserId: other.userId,
    reportedName: users.displayName,
    startsAt: courtSlots.startsAt,
    venueName: venues.name,
  }).from(other)
    .innerJoin(users, eq(users.id, other.userId))
    .innerJoin(matchRooms, eq(matchRooms.id, other.matchRoomId))
    .innerJoin(courtBookings, eq(courtBookings.id, matchRooms.courtBookingId))
    .innerJoin(courtSlots, eq(courtSlots.id, courtBookings.courtSlotId))
    .innerJoin(courts, eq(courts.id, courtSlots.courtId))
    .innerJoin(venues, eq(venues.id, courts.venueId))
    .where(and(
      inArray(other.matchRoomId, matchIds),
      ne(other.userId, userId),
      inArray(other.status, ["PAID", "HOLD"]),
    ))
    .orderBy(desc(courtSlots.startsAt)).limit(100);
}

export async function listAuditLogs(db: Db, input: { search: string; entityType: string; action: string }) {
  const conditions = [];
  if (input.entityType) conditions.push(eq(adminAuditLog.entityType, input.entityType));
  if (input.action) conditions.push(eq(adminAuditLog.action, input.action));
  if (input.search) {
    const value = pattern(input.search);
    conditions.push(or(
      ilike(adminAuditLog.entityId, value),
      ilike(adminAuditLog.action, value),
      ilike(adminAuditLog.note, value),
      ilike(users.email, value),
      ilike(users.displayName, value),
    )!);
  }
  return db.select({
    id: adminAuditLog.id,
    actorUserId: adminAuditLog.actorUserId,
    actorName: users.displayName,
    actorEmail: users.email,
    entityType: adminAuditLog.entityType,
    entityId: adminAuditLog.entityId,
    action: adminAuditLog.action,
    note: adminAuditLog.note,
    createdAt: adminAuditLog.createdAt,
  }).from(adminAuditLog)
    .leftJoin(users, eq(users.id, adminAuditLog.actorUserId))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(adminAuditLog.createdAt)).limit(200);
}

export async function broadcastNotifications(db: Db, actorId: string, input: {
  audience: "ALL" | "PLAYER" | "VENUE_OWNER" | "ADMIN";
  title: string;
  body: string;
  note?: string;
}) {
  return db.transaction(async (tx) => {
    const conditions = [inArray(users.status, [...ACTIVE_USER_STATUSES])];
    if (input.audience !== "ALL") conditions.push(eq(users.role, input.audience));
    const recipients = await tx.select({ id: users.id, role: users.role }).from(users).where(and(...conditions));
    if (recipients.length === 0) conflict("No active recipients");
    const broadcastId = crypto.randomUUID();
    await createNotifications(tx, recipients.map((recipient) => ({
      userId: recipient.id,
      type: "ADMIN_BROADCAST",
      category: "SYSTEM" as const,
      title: input.title.trim(),
      body: input.body.trim(),
      entityType: "BROADCAST",
      entityId: broadcastId,
      targetUrl: recipient.role === "ADMIN" ? "/quan-tri/thong-bao"
        : recipient.role === "VENUE_OWNER" ? "/doi-tac/tong-quan" : "/nguoi-choi/tong-quan",
      dedupeKey: `broadcast:${broadcastId}:${recipient.id}`,
    })));
    await audit(tx, actorId, "notification", "broadcast", "NOTIFICATION_BROADCAST",
      `${input.audience}: ${recipients.length} recipients${input.note?.trim() ? ` · ${input.note.trim()}` : ""}`);
    return { audience: input.audience, recipientCount: recipients.length };
  });
}

export async function listAdminAudit(db: Db, entityType: string, entityId: string, limit = 30) {
  return db.select({
    id: adminAuditLog.id,
    action: adminAuditLog.action,
    note: adminAuditLog.note,
    createdAt: adminAuditLog.createdAt,
    actorName: users.displayName,
    actorEmail: users.email,
  }).from(adminAuditLog)
    .leftJoin(users, eq(users.id, adminAuditLog.actorUserId))
    .where(and(eq(adminAuditLog.entityType, entityType), eq(adminAuditLog.entityId, entityId)))
    .orderBy(desc(adminAuditLog.createdAt)).limit(limit);
}

export { adminVenueFields, refundNeedsReconciliation };
