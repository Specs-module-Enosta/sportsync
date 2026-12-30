import { and, asc, desc, eq, gte, inArray, ne, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { HTTPException } from "hono/http-exception";
import type { Db, Tx } from "../../../db/client.js";
import { getTeamChatSummary, getUnreadCounts } from "../chat/chat.repository.js";
import { isActiveChatMember, isChatReadOnly } from "../chat/chat.policy.js";
import { debitWallet } from "../wallets/wallets.repository.js";
import { getAppliedSettings } from "../../system/settings/settings.service.js";
import {
  courtBookings, courts, courtSlots, matchAttendance, matchParticipants, matchPayments,
  matchRefunds, matchReviews, matchRooms, playerSportProfiles, reputationEvents, sports,
  urgentPlayerRequests, users, venues,
} from "../../../db/schema/index.js";

function conflict(message: string): never {
  throw new HTTPException(409, { message });
}

const iso = (value: Date | null | undefined) => (value ? value.toISOString() : null);

export type PlayerTeam = {
  id: string;
  hostUserId: string;
  hostName: string;
  isHost: boolean;
  status: string;
  participantStatus: string | null;
  startsAt: string;
  endsAt: string;
  cutoffAt: string;
  sportCode: string;
  sportName: string;
  venueId: string;
  venueName: string;
  areaName: string;
  city: string;
  courtName: string;
  minPlayers: number;
  maxPlayers: number;
  activePlayers: number;
  depositAmount: number | null;
  courtPrice: number | null;
  paymentStatus: string | null;
  myPaymentAmount: number | null;
  attendanceStatus: string | null;
  attendedAt: string | null;
  needsReview: boolean;
  cancelReason: string | null;
  refundTotal: number;
  pendingRefundCount: number;
  chatUnreadCount: number;
};

const ACTIVE = new Set(["HOLD", "PAID"]);

export async function getProfileRow(db: Db, userId: string) {
  const [row] = await db.select({
    id: users.id,
    displayName: users.displayName,
    bio: users.bio,
    readyToPlay: users.readyToPlay,
    reputationScore: users.reputationScore,
    reputationUpdatedAt: users.reputationUpdatedAt,
  }).from(users).where(eq(users.id, userId));
  if (!row) throw new HTTPException(404, { message: "User not found" });
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [delta] = await db.select({ total: sql<number>`coalesce(sum(${reputationEvents.scoreDelta}), 0)` })
    .from(reputationEvents)
    .where(and(eq(reputationEvents.userId, userId), gte(reputationEvents.createdAt, since)));
  return {
    id: row.id,
    displayName: row.displayName,
    bio: row.bio,
    readyToPlay: row.readyToPlay,
    reputationScore: row.reputationScore,
    reputationUpdatedAt: iso(row.reputationUpdatedAt),
    reputationDelta30d: Number(delta?.total ?? 0),
  };
}

export async function listTeams(db: Db, actorId: string): Promise<PlayerTeam[]> {
  const now = new Date();
  const myRows = await db.select().from(matchParticipants)
    .where(eq(matchParticipants.userId, actorId))
    .orderBy(desc(matchParticipants.joinedAt));
  const myPartByRoom = new Map<string, typeof myRows[number]>();
  for (const row of myRows) {
    if (!myPartByRoom.has(row.matchRoomId)) myPartByRoom.set(row.matchRoomId, row);
  }
  const participantRoomIds = [...myPartByRoom.keys()];
  const where = participantRoomIds.length
    ? or(eq(matchRooms.hostUserId, actorId), inArray(matchRooms.id, participantRoomIds))
    : eq(matchRooms.hostUserId, actorId);

  const rooms = await db.select({
    id: matchRooms.id,
    hostUserId: matchRooms.hostUserId,
    hostName: users.displayName,
    status: matchRooms.status,
    cutoffAt: matchRooms.cutoffAt,
    minPlayers: matchRooms.minPlayers,
    maxPlayers: matchRooms.maxPlayers,
    depositAmount: matchRooms.depositAmount,
    courtPrice: matchRooms.courtPrice,
    cancelReason: matchRooms.cancelReason,
    startsAt: courtSlots.startsAt,
    endsAt: courtSlots.endsAt,
    venueId: venues.id,
    venueName: venues.name,
    areaName: venues.areaName,
    city: venues.city,
    courtName: courts.name,
    sportCode: sports.code,
    sportName: sports.name,
  }).from(matchRooms)
    .innerJoin(courtBookings, eq(courtBookings.id, matchRooms.courtBookingId))
    .innerJoin(courtSlots, eq(courtSlots.id, courtBookings.courtSlotId))
    .innerJoin(courts, eq(courts.id, courtSlots.courtId))
    .innerJoin(venues, eq(venues.id, courts.venueId))
    .innerJoin(sports, eq(sports.id, courts.sportId))
    .innerJoin(users, eq(users.id, matchRooms.hostUserId))
    .where(where)
    .orderBy(asc(courtSlots.startsAt));

  const roomIds = rooms.map((room) => room.id);
  if (roomIds.length === 0) return [];

  const myPartIds = [...myPartByRoom.values()].map((row) => row.id);
  const unreadByRoom = await getUnreadCounts(db, roomIds, actorId);
  const [allParticipants, myPayments, myAttendance, myReviews, refunds] = await Promise.all([
    db.select({
      id: matchParticipants.id,
      matchRoomId: matchParticipants.matchRoomId,
      userId: matchParticipants.userId,
      status: matchParticipants.status,
      holdExpiresAt: matchParticipants.holdExpiresAt,
    }).from(matchParticipants).where(inArray(matchParticipants.matchRoomId, roomIds)),
    myPartIds.length
      ? db.select({
        matchParticipantId: matchPayments.matchParticipantId,
        status: matchPayments.status,
        amount: matchPayments.amount,
        kind: matchPayments.kind,
      }).from(matchPayments)
        .where(and(inArray(matchPayments.matchParticipantId, myPartIds), eq(matchPayments.kind, "DEPOSIT")))
        .orderBy(desc(matchPayments.createdAt))
      : [],
    myPartIds.length
      ? db.select({
        matchParticipantId: matchAttendance.matchParticipantId,
        attendanceStatus: matchAttendance.attendanceStatus,
        checkedAt: matchAttendance.checkedAt,
      }).from(matchAttendance).where(inArray(matchAttendance.matchParticipantId, myPartIds))
      : [],
    myPartIds.length
      ? db.select({
        matchRoomId: matchReviews.matchRoomId,
        reviewerParticipantId: matchReviews.reviewerParticipantId,
        revieweeParticipantId: matchReviews.revieweeParticipantId,
      }).from(matchReviews).where(inArray(matchReviews.reviewerParticipantId, myPartIds))
      : [],
    db.select({
      matchRoomId: matchRefunds.matchRoomId,
      userId: matchRefunds.userId,
      amount: matchRefunds.amount,
      status: matchRefunds.status,
    }).from(matchRefunds).where(inArray(matchRefunds.matchRoomId, roomIds)),
  ]);

  const activeCount = new Map<string, number>();
  const activeOtherCount = new Map<string, number>();
  for (const participant of allParticipants) {
    const active = participant.status === "PAID" ||
      (participant.status === "HOLD" && (!participant.holdExpiresAt || participant.holdExpiresAt > now));
    if (active) {
      activeCount.set(participant.matchRoomId, (activeCount.get(participant.matchRoomId) ?? 0) + 1);
      if (participant.userId !== actorId) {
        activeOtherCount.set(participant.matchRoomId, (activeOtherCount.get(participant.matchRoomId) ?? 0) + 1);
      }
    }
  }

  const paymentByParticipant = new Map<string, { status: string; amount: number }>();
  for (const payment of myPayments) {
    if (payment.matchParticipantId && !paymentByParticipant.has(payment.matchParticipantId)) {
      paymentByParticipant.set(payment.matchParticipantId, { status: payment.status, amount: payment.amount });
    }
  }

  const attendanceByParticipant = new Map(myAttendance.map((row) => [row.matchParticipantId, row]));

  const reviewedCount = new Map<string, number>();
  for (const review of myReviews) {
    reviewedCount.set(review.matchRoomId, (reviewedCount.get(review.matchRoomId) ?? 0) + 1);
  }

  const refundSummary = new Map<string, { total: number; pending: number }>();
  for (const refund of refunds) {
    const entry = refundSummary.get(refund.matchRoomId) ?? { total: 0, pending: 0 };
    entry.total += refund.amount;
    if (refund.status === "PENDING") entry.pending += 1;
    refundSummary.set(refund.matchRoomId, entry);
  }

  return rooms.map((room) => {
    const isHost = room.hostUserId === actorId;
    const myPart = myPartByRoom.get(room.id);
    const myStatus = isHost ? "HOST" : myPart?.status ?? null;
    const payment = myPart ? paymentByParticipant.get(myPart.id) : undefined;
    const attendance = myPart ? attendanceByParticipant.get(myPart.id) : undefined;
    const activeOtherParticipants = activeOtherCount.get(room.id) ?? 0;
    const started = room.startsAt.getTime() < now.getTime();
    const cancelled = ["CANCELLED", "CLOSED", "EXPIRED"].includes(room.status);
    const needsReview = started && !cancelled && activeOtherParticipants > 0 &&
      (reviewedCount.get(room.id) ?? 0) < activeOtherParticipants;
    const summary = refundSummary.get(room.id) ?? { total: 0, pending: 0 };
    return {
      id: room.id,
      hostUserId: room.hostUserId,
      hostName: room.hostName,
      isHost,
      status: room.status,
      participantStatus: myStatus,
      startsAt: room.startsAt.toISOString(),
      endsAt: room.endsAt.toISOString(),
      cutoffAt: room.cutoffAt.toISOString(),
      sportCode: room.sportCode,
      sportName: room.sportName,
      venueId: room.venueId,
      venueName: room.venueName,
      areaName: room.areaName,
      city: room.city,
      courtName: room.courtName,
      minPlayers: room.minPlayers,
      maxPlayers: room.maxPlayers,
      activePlayers: activeCount.get(room.id) ?? 0,
      depositAmount: room.depositAmount,
      courtPrice: room.courtPrice,
      paymentStatus: payment?.status ?? null,
      myPaymentAmount: payment?.amount ?? null,
      attendanceStatus: attendance?.attendanceStatus ?? null,
      attendedAt: iso(attendance?.checkedAt ?? null),
      needsReview,
      cancelReason: room.cancelReason,
      refundTotal: summary.total,
      pendingRefundCount: summary.pending,
      chatUnreadCount: unreadByRoom.get(room.id) ?? 0,
    };
  });
}

export async function getTeamDetail(db: Db, actorId: string, roomId: string) {
  const [room] = await db.select({
    id: matchRooms.id,
    hostUserId: matchRooms.hostUserId,
    hostName: users.displayName,
    status: matchRooms.status,
    cutoffAt: matchRooms.cutoffAt,
    minPlayers: matchRooms.minPlayers,
    maxPlayers: matchRooms.maxPlayers,
    depositAmount: matchRooms.depositAmount,
    courtPrice: matchRooms.courtPrice,
    cancelReason: matchRooms.cancelReason,
    startsAt: courtSlots.startsAt,
    endsAt: courtSlots.endsAt,
    venueId: venues.id,
    venueName: venues.name,
    areaName: venues.areaName,
    city: venues.city,
    courtName: courts.name,
    sportCode: sports.code,
    sportName: sports.name,
  }).from(matchRooms)
    .innerJoin(courtBookings, eq(courtBookings.id, matchRooms.courtBookingId))
    .innerJoin(courtSlots, eq(courtSlots.id, courtBookings.courtSlotId))
    .innerJoin(courts, eq(courts.id, courtSlots.courtId))
    .innerJoin(venues, eq(venues.id, courts.venueId))
    .innerJoin(sports, eq(sports.id, courts.sportId))
    .innerJoin(users, eq(users.id, matchRooms.hostUserId))
    .where(eq(matchRooms.id, roomId));
  if (!room) throw new HTTPException(404, { message: "Team not found" });

  const participants = await db.select({
    id: matchParticipants.id,
    userId: matchParticipants.userId,
    displayName: users.displayName,
    status: matchParticipants.status,
    waitlistPosition: matchParticipants.waitlistPosition,
    joinedAt: matchParticipants.joinedAt,
    holdExpiresAt: matchParticipants.holdExpiresAt,
    leftAt: matchParticipants.leftAt,
    attendanceStatus: matchAttendance.attendanceStatus,
    checkedAt: matchAttendance.checkedAt,
    paymentStatus: matchPayments.status,
    paymentAmount: matchPayments.amount,
  }).from(matchParticipants)
    .innerJoin(users, eq(users.id, matchParticipants.userId))
    .leftJoin(matchAttendance, eq(matchAttendance.matchParticipantId, matchParticipants.id))
    .leftJoin(matchPayments, and(
      eq(matchPayments.matchParticipantId, matchParticipants.id),
      eq(matchPayments.kind, "DEPOSIT"),
    ))
    .where(eq(matchParticipants.matchRoomId, roomId))
    .orderBy(asc(matchParticipants.joinedAt));

  const isHost = room.hostUserId === actorId;
  const isMember = participants.some((participant) => participant.userId === actorId);
  if (!isHost && !isMember) throw new HTTPException(403, { message: "Permission denied" });

  const now = new Date();
  const canChat = isHost || participants.some((participant) =>
    participant.userId === actorId && isActiveChatMember(participant, now));
  const chatSummary = canChat
    ? await getTeamChatSummary(db, roomId, actorId)
    : { unreadCount: 0, lastMessage: null };

  const refunds = await db.select({
    id: matchRefunds.id,
    userId: matchRefunds.userId,
    amount: matchRefunds.amount,
    reason: matchRefunds.reason,
    status: matchRefunds.status,
    createdAt: matchRefunds.createdAt,
  }).from(matchRefunds).where(eq(matchRefunds.matchRoomId, roomId))
    .orderBy(desc(matchRefunds.createdAt));

  // Keep only the latest deposit payment per participant (the left join repeats rows over time).
  const latestPayment = new Map<string, { status: string | null; amount: number | null }>();
  for (const participant of [...participants].sort((a, b) => b.joinedAt.getTime() - a.joinedAt.getTime())) {
    if (!latestPayment.has(participant.id)) {
      latestPayment.set(participant.id, { status: participant.paymentStatus, amount: participant.paymentAmount });
    }
  }
  const seen = new Set<string>();
  const cleanParticipants = participants.filter((participant) => {
    if (seen.has(participant.id)) return false;
    seen.add(participant.id);
    return true;
  }).map((participant) => ({
    id: participant.id,
    userId: participant.userId,
    displayName: participant.displayName,
    status: participant.status,
    waitlistPosition: participant.waitlistPosition,
    joinedAt: participant.joinedAt.toISOString(),
    leftAt: iso(participant.leftAt),
    attendanceStatus: participant.attendanceStatus,
    checkedAt: iso(participant.checkedAt),
    paymentStatus: latestPayment.get(participant.id)?.status ?? null,
    paymentAmount: latestPayment.get(participant.id)?.amount ?? null,
  }));

  return {
    team: {
      id: room.id,
      hostUserId: room.hostUserId,
      hostName: room.hostName,
      isHost,
      status: room.status,
      cutoffAt: room.cutoffAt.toISOString(),
      startsAt: room.startsAt.toISOString(),
      endsAt: room.endsAt.toISOString(),
      minPlayers: room.minPlayers,
      maxPlayers: room.maxPlayers,
      depositAmount: room.depositAmount,
      courtPrice: room.courtPrice,
      cancelReason: room.cancelReason,
      sportCode: room.sportCode,
      sportName: room.sportName,
      venueId: room.venueId,
      venueName: room.venueName,
      areaName: room.areaName,
      city: room.city,
      courtName: room.courtName,
    },
    participants: cleanParticipants,
    chat: {
      canChat,
      canSend: canChat && !isChatReadOnly(room.status),
      unreadCount: chatSummary.unreadCount,
      lastMessage: chatSummary.lastMessage,
    },
    refunds: refunds.map((refund) => ({
      id: refund.id,
      userId: refund.userId,
      amount: refund.amount,
      reason: refund.reason,
      status: refund.status,
      createdAt: refund.createdAt.toISOString(),
    })),
  };
}

export type PlayerSkill = {
  sportId: number;
  sportCode: string;
  sportName: string;
  selfLevel: number | null;
  selfAssessedAt: string | null;
  peerLevel: number | null;
  peerCount: number;
};

export async function getSkills(db: Db, userId: string): Promise<PlayerSkill[]> {
  const sportRows = await db.select({ id: sports.id, code: sports.code, name: sports.name })
    .from(sports).where(eq(sports.isActive, true)).orderBy(asc(sports.id));
  const selfRows = await db.select({
    sportId: playerSportProfiles.sportId,
    skillLevel: playerSportProfiles.skillLevel,
    assessedAt: playerSportProfiles.assessedAt,
  }).from(playerSportProfiles)
    .where(eq(playerSportProfiles.userId, userId))
    .orderBy(desc(playerSportProfiles.assessedAt));
  const selfBySport = new Map<number, { level: number; at: string | null }>();
  for (const row of selfRows) {
    if (!selfBySport.has(row.sportId)) {
      selfBySport.set(row.sportId, { level: Number(row.skillLevel), at: iso(row.assessedAt) });
    }
  }

  const reviewee = alias(matchParticipants, "skill_reviewee_participant");
  const reviewRows = await db.select({
    sportId: courts.sportId,
    recommendedLevel: matchReviews.recommendedLevel,
  }).from(matchReviews)
    .innerJoin(reviewee, eq(reviewee.id, matchReviews.revieweeParticipantId))
    .innerJoin(matchRooms, eq(matchRooms.id, matchReviews.matchRoomId))
    .innerJoin(courtBookings, eq(courtBookings.id, matchRooms.courtBookingId))
    .innerJoin(courtSlots, eq(courtSlots.id, courtBookings.courtSlotId))
    .innerJoin(courts, eq(courts.id, courtSlots.courtId))
    .where(and(eq(reviewee.userId, userId), ne(matchReviews.moderationStatus, "HIDDEN")));
  const peer = new Map<number, { sum: number; count: number }>();
  for (const row of reviewRows) {
    if (row.recommendedLevel == null) continue;
    const level = Number(row.recommendedLevel);
    if (!Number.isFinite(level)) continue;
    const entry = peer.get(row.sportId) ?? { sum: 0, count: 0 };
    entry.sum += level;
    entry.count += 1;
    peer.set(row.sportId, entry);
  }

  return sportRows.map((sport) => {
    const self = selfBySport.get(sport.id);
    const peerEntry = peer.get(sport.id);
    return {
      sportId: sport.id,
      sportCode: sport.code,
      sportName: sport.name,
      selfLevel: self ? self.level : null,
      selfAssessedAt: self?.at ?? null,
      peerLevel: peerEntry && peerEntry.count > 0 ? peerEntry.sum / peerEntry.count : null,
      peerCount: peerEntry?.count ?? 0,
    };
  });
}

export async function upsertSkill(db: Db, userId: string, sportCode: string, level: number) {
  const [sport] = await db.select({ id: sports.id, code: sports.code, name: sports.name })
    .from(sports).where(and(eq(sports.code, sportCode), eq(sports.isActive, true)));
  if (!sport) throw new HTTPException(404, { message: "Sport not found" });
  const now = new Date();
  const [existing] = await db.select().from(playerSportProfiles)
    .where(and(eq(playerSportProfiles.userId, userId), eq(playerSportProfiles.sportId, sport.id)))
    .orderBy(desc(playerSportProfiles.assessedAt)).limit(1);
  if (existing) {
    await db.update(playerSportProfiles).set({
      skillLevel: level.toFixed(1),
      assessmentSource: "SELF",
      assessedAt: now,
      lastAssessedByReviewId: null,
    }).where(eq(playerSportProfiles.id, existing.id));
  } else {
    await db.insert(playerSportProfiles).values({
      userId,
      sportId: sport.id,
      skillLevel: level.toFixed(1),
      assessmentSource: "SELF",
      assessedAt: now,
    });
  }
  const skills = await getSkills(db, userId);
  return skills.find((item) => item.sportCode === sport.code) ?? null;
}

export async function listBookings(db: Db, userId: string, bookingId?: string) {
  const where = bookingId
    ? and(eq(courtBookings.bookedByUserId, userId), eq(courtBookings.id, bookingId))
    : eq(courtBookings.bookedByUserId, userId);
  const rows = await db.select({
    id: courtBookings.id,
    bookingType: courtBookings.bookingType,
    status: courtBookings.status,
    startsAt: courtSlots.startsAt,
    endsAt: courtSlots.endsAt,
    venueId: venues.id,
    venueName: venues.name,
    areaName: venues.areaName,
    city: venues.city,
    courtName: courts.name,
    sportName: sports.name,
    totalPrice: courtBookings.totalPrice,
    depositAmount: courtBookings.depositAmount,
    paymentMethod: courtBookings.paymentMethod,
    paymentStatus: courtBookings.paymentStatus,
    matchId: matchRooms.id,
    note: courtBookings.note,
    createdAt: courtBookings.createdAt,
  }).from(courtBookings)
    .innerJoin(courtSlots, eq(courtSlots.id, courtBookings.courtSlotId))
    .innerJoin(courts, eq(courts.id, courtSlots.courtId))
    .innerJoin(venues, eq(venues.id, courts.venueId))
    .innerJoin(sports, eq(sports.id, courts.sportId))
    .leftJoin(matchRooms, eq(matchRooms.courtBookingId, courtBookings.id))
    .where(where)
    .orderBy(desc(courtSlots.startsAt)).limit(100);
  return rows.map((row) => ({
    id: row.id,
    bookingType: row.bookingType,
    status: row.status,
    startsAt: row.startsAt.toISOString(),
    endsAt: row.endsAt.toISOString(),
    venueId: row.venueId,
    venueName: row.venueName,
    areaName: row.areaName,
    city: row.city,
    courtName: row.courtName,
    sportName: row.sportName,
    totalPrice: Number(row.totalPrice),
    depositAmount: Number(row.depositAmount),
    paymentMethod: row.paymentMethod,
    paymentStatus: row.paymentStatus,
    matchId: row.matchId,
    note: row.note,
    createdAt: row.createdAt.toISOString(),
  }));
}

export async function joinWaitlist(db: Db, actorId: string, roomId: string) {
  return db.transaction(async (tx) => {
    const now = new Date();
    const [room] = await tx.select().from(matchRooms).where(eq(matchRooms.id, roomId));
    if (!room) throw new HTTPException(404, { message: "Team not found" });
    if (room.status !== "OPEN" || room.cutoffAt <= now) conflict("Registration is closed");
    const existing = await tx.select().from(matchParticipants)
      .where(and(eq(matchParticipants.matchRoomId, roomId), eq(matchParticipants.userId, actorId)));
    if (existing.some((row) => ACTIVE.has(row.status) || row.status === "WAITLISTED")) {
      conflict("You already joined this team");
    }
    const members = await tx.select({ id: matchParticipants.id, status: matchParticipants.status, holdExpiresAt: matchParticipants.holdExpiresAt })
      .from(matchParticipants).where(eq(matchParticipants.matchRoomId, roomId));
    const totalActive = members.filter((row) =>
      row.status === "PAID" || (row.status === "HOLD" && (!row.holdExpiresAt || row.holdExpiresAt > now))).length;
    if (totalActive < room.maxPlayers) conflict("Team still has open slots");
    const waiting = await tx.select({ waitlistPosition: matchParticipants.waitlistPosition })
      .from(matchParticipants)
      .where(and(eq(matchParticipants.matchRoomId, roomId), eq(matchParticipants.status, "WAITLISTED")));
    const nextPosition = waiting.reduce((max, row) => Math.max(max, row.waitlistPosition ?? 0), 0) + 1;
    const [row] = await tx.insert(matchParticipants).values({
      matchRoomId: roomId,
      userId: actorId,
      status: "WAITLISTED",
      waitlistPosition: nextPosition,
      joinedAt: now,
    }).returning();
    return row;
  });
}

export async function leaveWaitlist(db: Db, actorId: string, roomId: string) {
  const now = new Date();
  const updated = await db.update(matchParticipants)
    .set({ status: "WITHDRAWN", waitlistPosition: null, leftAt: now })
    .where(and(
      eq(matchParticipants.matchRoomId, roomId),
      eq(matchParticipants.userId, actorId),
      eq(matchParticipants.status, "WAITLISTED"),
    )).returning();
  if (updated.length === 0) conflict("You are not on the waitlist");
  return updated[0];
}

export async function removeWaitlisted(db: Db, actorId: string, roomId: string, participantId: string) {
  const [room] = await db.select({ hostUserId: matchRooms.hostUserId }).from(matchRooms)
    .where(eq(matchRooms.id, roomId));
  if (!room) throw new HTTPException(404, { message: "Team not found" });
  if (room.hostUserId !== actorId) throw new HTTPException(403, { message: "Permission denied" });
  const [removed] = await db.update(matchParticipants)
    .set({ status: "REMOVED", waitlistPosition: null, leftAt: new Date() })
    .where(and(
      eq(matchParticipants.id, participantId),
      eq(matchParticipants.matchRoomId, roomId),
      eq(matchParticipants.status, "WAITLISTED"),
    )).returning();
  if (!removed) conflict("Waitlist entry not found");
  return removed;
}

export async function findActiveParticipant(db: Db, roomId: string, userId: string) {
  const rows = await db.select().from(matchParticipants)
    .where(and(eq(matchParticipants.matchRoomId, roomId), eq(matchParticipants.userId, userId)))
    .orderBy(desc(matchParticipants.joinedAt)).limit(1);
  return rows[0] ?? null;
}

export async function getRoomContext(db: Db | Tx, roomId: string) {
  const [row] = await db.select({
    id: matchRooms.id,
    hostUserId: matchRooms.hostUserId,
    status: matchRooms.status,
    cutoffAt: matchRooms.cutoffAt,
    startsAt: courtSlots.startsAt,
    endsAt: courtSlots.endsAt,
  }).from(matchRooms)
    .innerJoin(courtBookings, eq(courtBookings.id, matchRooms.courtBookingId))
    .innerJoin(courtSlots, eq(courtSlots.id, courtBookings.courtSlotId))
    .where(eq(matchRooms.id, roomId));
  return row ?? null;
}

export async function saveAttendance(db: Db, participantId: string, actorId: string) {
  const now = new Date();
  const [existing] = await db.select().from(matchAttendance)
    .where(eq(matchAttendance.matchParticipantId, participantId));
  if (existing) {
    const [updated] = await db.update(matchAttendance).set({
      attendanceStatus: "PRESENT",
      checkedByUserId: actorId,
      checkedAt: now,
    }).where(eq(matchAttendance.id, existing.id)).returning();
    return updated;
  }
  const [created] = await db.insert(matchAttendance).values({
    matchParticipantId: participantId,
    attendanceStatus: "PRESENT",
    checkedByUserId: actorId,
    checkedAt: now,
  }).returning();
  return created;
}

export async function createSosRequest(db: Db, actorId: string, input: {
  matchRoomId: string; neededPlayers: number; radiusKm: number; expectedFee: number;
}) {
  return db.transaction(async (tx) => {
    // Serialize requests for the same team before checking for an existing post or debiting the wallet.
    await tx.execute(sql`SELECT id FROM match_rooms WHERE id = ${input.matchRoomId} FOR UPDATE`);
    const room = await getRoomContext(tx, input.matchRoomId);
    if (!room) throw new HTTPException(404, { message: "Team not found" });
    if (room.hostUserId !== actorId) throw new HTTPException(403, { message: "Only the team captain can post SOS" });
    const now = new Date();
    if (room.status !== "OPEN" || room.cutoffAt <= now || room.startsAt <= now) {
      conflict("SOS is only available for open teams before the cutoff");
    }
    const [existing] = await tx.select({ id: urgentPlayerRequests.id }).from(urgentPlayerRequests)
      .where(and(
        eq(urgentPlayerRequests.matchRoomId, input.matchRoomId),
        eq(urgentPlayerRequests.hostUserId, actorId),
        eq(urgentPlayerRequests.status, "OPEN"),
      ));
    if (existing) conflict("An open SOS request already exists for this team");
    const [capacity] = await tx.select({ maxPlayers: matchRooms.maxPlayers }).from(matchRooms)
      .where(eq(matchRooms.id, input.matchRoomId));
    const [active] = await tx.select({ count: sql<number>`count(*)::int` }).from(matchParticipants)
      .where(and(eq(matchParticipants.matchRoomId, input.matchRoomId),
        or(eq(matchParticipants.status, "PAID"),
          and(eq(matchParticipants.status, "HOLD"), gte(matchParticipants.holdExpiresAt, now)))));
    if (!capacity || input.neededPlayers > capacity.maxPlayers - Number(active?.count ?? 0)) {
      conflict("Not enough places available for this SOS request");
    }
    const { sosPostingFee } = await getAppliedSettings(tx);
    if (input.expectedFee !== sosPostingFee) conflict("SOS posting fee has changed");
    if (sosPostingFee > 0) {
      await debitWallet(tx, {
        userId: actorId, amount: sosPostingFee, transactionType: "SOS_POST_FEE",
        description: `Phí đăng tin tìm người SOS cho đội ${input.matchRoomId}`,
      });
    }
    const [created] = await tx.insert(urgentPlayerRequests).values({
      hostUserId: actorId,
      matchRoomId: input.matchRoomId,
      neededPlayers: input.neededPlayers,
      radiusKm: input.radiusKm,
    }).returning();
    return { created, feeCharged: sosPostingFee };
  });
}

export async function listMySos(db: Db, actorId: string) {
  const rows = await db.select({
    id: urgentPlayerRequests.id,
    matchRoomId: urgentPlayerRequests.matchRoomId,
    neededPlayers: urgentPlayerRequests.neededPlayers,
    radiusKm: urgentPlayerRequests.radiusKm,
    status: urgentPlayerRequests.status,
    createdAt: urgentPlayerRequests.createdAt,
    closedAt: urgentPlayerRequests.closedAt,
    startsAt: courtSlots.startsAt,
    venueName: venues.name,
    sportName: sports.name,
  }).from(urgentPlayerRequests)
    .innerJoin(matchRooms, eq(matchRooms.id, urgentPlayerRequests.matchRoomId))
    .innerJoin(courtBookings, eq(courtBookings.id, matchRooms.courtBookingId))
    .innerJoin(courtSlots, eq(courtSlots.id, courtBookings.courtSlotId))
    .innerJoin(courts, eq(courts.id, courtSlots.courtId))
    .innerJoin(venues, eq(venues.id, courts.venueId))
    .innerJoin(sports, eq(sports.id, courts.sportId))
    .where(eq(urgentPlayerRequests.hostUserId, actorId))
    .orderBy(desc(urgentPlayerRequests.createdAt)).limit(50);
  return rows.map((row) => ({
    id: row.id,
    matchRoomId: row.matchRoomId,
    neededPlayers: row.neededPlayers,
    radiusKm: row.radiusKm,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    closedAt: iso(row.closedAt),
    startsAt: row.startsAt.toISOString(),
    venueName: row.venueName,
    sportName: row.sportName,
  }));
}

export async function closeSos(db: Db, actorId: string, sosId: string) {
  const [closed] = await db.update(urgentPlayerRequests)
    .set({ status: "CLOSED", closedAt: new Date() })
    .where(and(
      eq(urgentPlayerRequests.id, sosId),
      eq(urgentPlayerRequests.hostUserId, actorId),
      eq(urgentPlayerRequests.status, "OPEN"),
    )).returning();
  if (!closed) throw new HTTPException(404, { message: "SOS request not found" });
  return closed;
}

