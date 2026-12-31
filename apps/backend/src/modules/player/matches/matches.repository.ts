import { neon } from "@neondatabase/serverless";
import { and, eq, gt, gte, inArray, isNotNull, isNull, lt, lte, or, sql } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";
import { HTTPException } from "hono/http-exception";
import type { Db, Tx } from "../../../db/client.js";
import {
  bookingManualEvents, courtBookings, courts, courtSlots, matchAuditLog, matchParticipants, matchPaymentWebhooks,
  matchPayments, matchRefunds, matchRooms, notifications, sports, users, venues, walletTransactions, wallets,
} from "../../../db/schema/index.js";
import { cutoffDecision } from "./matches.policy.js";
import { creditWallet, debitWallet } from "../wallets/wallets.repository.js";
import { createNotification } from "../../system/notifications/notifications.service.js";

type Connection = Db | Tx;
const HOLD = "HOLD";
const PAID = "PAID";
const OPEN = "OPEN";
const DRAFT = "DRAFT";
const CANCELLED = "CANCELLED";
const SUPPORTED_SPORT_CODES = ["FOOTBALL", "PICKLEBALL", "BADMINTON"];

function conflict(message: string): never {
  throw new HTTPException(409, { message });
}
function notFound(): never {
  throw new HTTPException(404, { message: "Match not found" });
}
export function assertRole(role: string, allowed: string[]) {
  if (!allowed.includes(role)) throw new HTTPException(403, { message: "Permission denied" });
}
function orderCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return bytes.reduce((number, byte) => number * 256 + byte, 0);
}
async function lockRoom(tx: Tx, id: string) {
  await tx.execute(sql`SELECT id FROM match_rooms WHERE id = ${id} FOR UPDATE`);
  const [room] = await tx.select().from(matchRooms).where(eq(matchRooms.id, id));
  if (!room) notFound();
  return room;
}
function courtPrice(room: typeof matchRooms.$inferSelect) {
  if (!room.courtPrice || !Number.isSafeInteger(room.courtPrice)) {
    conflict("Match price snapshot is missing");
  }
  return room.courtPrice;
}
function depositAmount(room: typeof matchRooms.$inferSelect) {
  if (!room.depositAmount || !Number.isSafeInteger(room.depositAmount)) {
    conflict("Match deposit snapshot is missing");
  }
  return room.depositAmount;
}
async function log(tx: Tx, roomId: string, action: string, actorUserId: string | null, details: string) {
  await tx.insert(matchAuditLog).values({ matchRoomId: roomId, action, actorUserId, details });
}
async function notice(tx: Tx, userId: string, roomId: string, type: string, body: string, dedupeKey: string,
  options: { category?: "BOOKING" | "PAYMENT" | "MATCH"; entityType?: string; entityId?: string; targetUrl?: string } = {}) {
  const category = options.category ?? (type.includes("BOOKING") || type.startsWith("VENUE_REMINDER") ? "BOOKING"
    : ["PAYMENT_CONFIRMED", "PAYMENT_RECONCILIATION", "REFUND", "SETTLEMENT_REQUIRED"].includes(type) ? "PAYMENT" : "MATCH");
  const targetUrl = options.targetUrl ?? (category === "PAYMENT"
    ? type === "PAYMENT_RECONCILIATION" ? "/quan-tri/giao-dich-hoan-tien" : "/nguoi-choi/giao-dich-cua-toi"
    : category === "BOOKING" ? "/doi-tac/quan-ly-luot-dat"
      : `/nguoi-choi/chi-tiet-doi-cua-toi?matchId=${encodeURIComponent(roomId)}`);
  await createNotification(tx, {
    userId, matchRoomId: roomId, type, title: "Thông báo trận đấu", body, category,
    entityType: options.entityType ?? (category === "BOOKING" ? "BOOKING" : "MATCH"),
    entityId: options.entityId ?? roomId,
    targetUrl,
    dedupeKey,
  });
}
async function notifyParticipants(tx: Tx, roomId: string, type: string, body: string, dedupeKey: string) {
  const participants = await tx.select({ userId: matchParticipants.userId })
    .from(matchParticipants).where(eq(matchParticipants.matchRoomId, roomId));
  for (const userId of new Set(participants.map((item) => item.userId))) {
    await notice(tx, userId, roomId, type, body, `${dedupeKey}:${userId}`);
  }
}
// A match can reserve several consecutive slots. The first booking is stored on the room;
// the other bookings point back to the room through match_room_id.
function roomBookingsFilter(roomId: string, courtBookingId: string | null) {
  return courtBookingId
    ? or(eq(courtBookings.id, courtBookingId), eq(courtBookings.matchRoomId, roomId))
    : eq(courtBookings.matchRoomId, roomId);
}
async function confirmRoomBookings(tx: Tx, room: typeof matchRooms.$inferSelect) {
  if (!room.courtBookingId) return;
  await tx.update(courtBookings).set({ status: "CONFIRMED" })
    .where(roomBookingsFilter(room.id, room.courtBookingId));
}
async function venueOwner(tx: Connection, bookingId: string) {
  const [venue] = await tx.select({ ownerId: venues.ownerUserId }).from(venues)
    .innerJoin(courts, eq(courts.venueId, venues.id))
    .innerJoin(courtSlots, eq(courtSlots.courtId, courts.id))
    .innerJoin(courtBookings, eq(courtBookings.courtSlotId, courtSlots.id))
    .where(eq(courtBookings.id, bookingId));
  return venue?.ownerId;
}
function participantActive(status: string, holdExpiresAt: Date | null, now: Date) {
  return status === PAID || (status === HOLD && Boolean(holdExpiresAt && holdExpiresAt > now));
}
async function expireHolds(tx: Tx, roomId: string, now: Date) {
  const expired = await tx.update(matchParticipants).set({ status: "EXPIRED", leftAt: now })
    .where(and(eq(matchParticipants.matchRoomId, roomId),
      eq(matchParticipants.status, HOLD), lte(matchParticipants.holdExpiresAt, now)))
    .returning({ id: matchParticipants.id });
  if (expired.length) await tx.update(matchPayments).set({ status: "EXPIRED" })
    .where(and(inArray(matchPayments.matchParticipantId, expired.map((item) => item.id)),
      eq(matchPayments.status, "PENDING")));
}
async function paymentFor(tx: Connection, participantId: string, kind = "DEPOSIT") {
  const [payment] = await tx.select().from(matchPayments)
    .where(and(eq(matchPayments.matchParticipantId, participantId), eq(matchPayments.kind, kind)))
    .orderBy(sql`${matchPayments.createdAt} DESC`).limit(1);
  return payment;
}
async function createPayment(tx: Tx, roomId: string, userId: string, participantId: string | null,
  kind: string, amount: number, expiresAt: Date) {
  const [payment] = await tx.insert(matchPayments).values({
    matchRoomId: roomId, userId, matchParticipantId: participantId, kind, amount,
    orderCode: orderCode(), status: "PENDING", expiresAt,
  }).returning();
  return payment;
}
async function refundsFor(tx: Connection, roomId: string) {
  return tx.select({ id: matchRefunds.id, amount: matchRefunds.amount,
    status: matchRefunds.status, reason: matchRefunds.reason, createdAt: matchRefunds.createdAt,
    userId: matchRefunds.userId }).from(matchRefunds).where(eq(matchRefunds.matchRoomId, roomId));
}
async function refundPayment(tx: Tx, payment: typeof matchPayments.$inferSelect, reason: string) {
  if (payment.status !== PAID || payment.refundedAmount >= payment.amount) return;
  const amount = payment.amount - payment.refundedAmount;
  const [inserted] = await tx.insert(matchRefunds).values({
    paymentId: payment.id, matchRoomId: payment.matchRoomId, userId: payment.userId,
    amount, reason, status: "COMPLETED",
  }).onConflictDoNothing({ target: matchRefunds.paymentId }).returning();
  if (!inserted) return;
  await tx.update(matchPayments).set({ refundedAmount: payment.amount, status: "REFUNDED" })
    .where(eq(matchPayments.id, payment.id));
  let [wallet] = await tx.select().from(wallets).where(eq(wallets.userId, payment.userId));
  if (!wallet) {
    [wallet] = await tx.insert(wallets).values({ userId: payment.userId, walletType: "PERSONAL" })
      .onConflictDoNothing({ target: wallets.userId }).returning();
    if (!wallet) [wallet] = await tx.select().from(wallets).where(eq(wallets.userId, payment.userId));
  }
  await tx.update(wallets).set({ balance: sql`${wallets.balance} + ${amount}`, updatedAt: new Date() })
    .where(eq(wallets.id, wallet.id));
  await tx.insert(walletTransactions).values({
    toWalletId: wallet.id, initiatedByUserId: payment.userId,
    matchParticipantId: payment.matchParticipantId, matchPaymentId: payment.id,
    transactionType: "REFUND",
    amount: String(amount), status: "COMPLETED", completedAt: new Date(),
    description: `Refund ${payment.id}`,
  });
  await notice(tx, payment.userId, payment.matchRoomId, "REFUND",
    `Đã hoàn ${amount} VND vào ví do ${reason}.`, `refund:${inserted.id}`, {
      category: "PAYMENT", entityType: "MATCH_REFUND", entityId: inserted.id,
      targetUrl: "/nguoi-choi/giao-dich-cua-toi",
    });
  await log(tx, payment.matchRoomId, "REFUND", null, `payment=${payment.id}, amount=${amount}, reason=${reason}`);
}
async function applyPaidPayment(tx: Tx, room: typeof matchRooms.$inferSelect,
  payment: typeof matchPayments.$inferSelect, now: Date, method: "PAYOS" | "WALLET") {
  await tx.update(matchPayments).set({ status: PAID, paidAt: now, method })
    .where(eq(matchPayments.id, payment.id));
  const paid = { ...payment, status: PAID, paidAt: now, method };
  const sourceLabel = method === "WALLET" ? "qua ví" : "qua PayOS";
  if (payment.kind === "DEPOSIT") {
    const [participant] = await tx.select().from(matchParticipants)
      .where(eq(matchParticipants.id, payment.matchParticipantId!));
    if (!participant || participant.status !== HOLD || !participant.holdExpiresAt ||
      participant.holdExpiresAt <= now || room.cutoffAt <= now ||
      ![DRAFT, OPEN].includes(room.status)) {
      await refundPayment(tx, paid, "LATE_OR_CANCELLED_PAYMENT");
    } else {
      await tx.update(matchParticipants).set({ status: PAID, holdExpiresAt: null })
        .where(eq(matchParticipants.id, participant.id));
      if (room.status === DRAFT && room.hostUserId === payment.userId) {
        await tx.update(matchRooms).set({ status: OPEN }).where(eq(matchRooms.id, room.id));
      }
      await notice(tx, payment.userId, room.id, "PAYMENT_CONFIRMED", `Đã xác nhận tiền cọc ${sourceLabel}.`,
        `match-payment:confirmed:${payment.id}`, {
          category: "PAYMENT", entityType: "MATCH_PAYMENT", entityId: payment.id,
          targetUrl: "/nguoi-choi/giao-dich-cua-toi",
        });
      if (participant.userId !== room.hostUserId) {
        await notice(tx, room.hostUserId, room.id, "MATCH_PLAYER_JOINED",
          "Một người chơi đã xác nhận tham gia đội của bạn.", `match-participant:joined:${participant.id}`,
          { category: "MATCH", entityType: "MATCH_PARTICIPANT", entityId: participant.id });
      }
    }
  } else if (payment.kind === "SETTLEMENT") {
    if (room.status !== "PENDING_SETTLEMENT" || !room.settlementDeadline ||
      room.settlementDeadline <= now || room.hostUserId !== payment.userId) {
      await refundPayment(tx, paid, "LATE_OR_CANCELLED_PAYMENT");
    } else {
      const payments = await tx.select().from(matchPayments).where(and(
        eq(matchPayments.matchRoomId, room.id), eq(matchPayments.status, PAID)));
      const total = payments.reduce((sum, item) => sum + item.amount - item.refundedAmount, 0);
      if (total > courtPrice(room)) {
        await refundPayment(tx, paid, "EXCESS_SETTLEMENT");
      } else if (total === courtPrice(room)) {
        await tx.update(matchRooms).set({ status: "CONFIRMED", closedAt: now })
          .where(eq(matchRooms.id, room.id));
        await confirmRoomBookings(tx, room);
        await notifyParticipants(tx, room.id, "MATCH_CONFIRMED",
          room.courtBookingId ? "Trận đã đủ tiền và được sân duyệt." : "Trận đã đủ tiền và được xác nhận.",
          `match:${room.id}:confirmed`);
        await log(tx, room.id, "MATCH_CONFIRMED", null, "Settlement paid");
      }
    }
  } else {
    conflict("Unknown payment type");
  }
  await log(tx, room.id, "PAYMENT_RECEIVED", null, `payment=${payment.id}, amount=${payment.amount}`);
}
async function completeWalletPayment(tx: Tx, room: typeof matchRooms.$inferSelect,
  payment: typeof matchPayments.$inferSelect, actorId: string, now: Date) {
  await debitWallet(tx, {
    userId: actorId, amount: payment.amount,
    transactionType: payment.kind === "DEPOSIT" ? "DEPOSIT_PAYMENT" : "SETTLEMENT_PAYMENT",
    description: `Match ${payment.kind === "DEPOSIT" ? "deposit" : "settlement"} ${room.id}`,
    matchParticipantId: payment.matchParticipantId, courtBookingId: room.courtBookingId,
    matchPaymentId: payment.id,
  });
  await applyPaidPayment(tx, room, payment, now, "WALLET");
  const [updated] = await tx.select().from(matchPayments).where(eq(matchPayments.id, payment.id));
  return { payment: updated ?? payment };
}
async function cancelLocked(tx: Tx, room: typeof matchRooms.$inferSelect, reason: string,
  actorUserId: string | null, now: Date, adminOverride = false) {
  if (room.status === CANCELLED) return;
  if (room.status === "CONFIRMED" && !adminOverride) conflict("Confirmed match cannot be cancelled automatically");
  await tx.update(matchRooms).set({ status: CANCELLED, cancelReason: reason, closedAt: now })
    .where(eq(matchRooms.id, room.id));
  await tx.update(matchPayments).set({ status: "CANCELLED" }).where(and(
    eq(matchPayments.matchRoomId, room.id), eq(matchPayments.status, "PENDING")));
  await tx.update(courtBookings).set({ status: CANCELLED })
    .where(roomBookingsFilter(room.id, room.courtBookingId));
  const paid = await tx.select().from(matchPayments).where(and(eq(matchPayments.matchRoomId, room.id),
    eq(matchPayments.status, PAID)));
  for (const payment of paid) await refundPayment(tx, payment, reason);
  await notifyParticipants(tx, room.id, "MATCH_CANCELLED", `Trận đã hủy: ${reason}.`, `match:${room.id}:cancelled`);
  const ownerId = room.courtBookingId ? await venueOwner(tx, room.courtBookingId) : undefined;
  if (ownerId) await notice(tx, ownerId, room.id, "MATCH_CANCELLED", `Yêu cầu đặt sân đã hủy: ${reason}.`,
    `match:${room.id}:booking-owner-cancelled`, {
      category: "BOOKING", entityType: "BOOKING", entityId: room.courtBookingId!,
      targetUrl: `/doi-tac/chi-tiet-luot-dat?bookingId=${encodeURIComponent(room.courtBookingId!)}`,
    });
  await log(tx, room.id, "MATCH_CANCELLED", actorUserId, reason);
}
type TeamDetailsInput = {
  teamName?: string; description?: string; playType?: string; level?: string;
};
type CreateRoomInput = TeamDetailsInput & (
  | { courtSlotId?: string; courtSlotIds?: string[]; minPlayers: number; maxPlayers: number }
  | { locationType: "MANUAL"; sportCode: string; locationName: string; locationAddress: string;
      startsAt: string; endsAt: string; courtPrice: number; minPlayers: number; maxPlayers: number });

export async function createRoom(db: Db, actorId: string, input: CreateRoomInput,
  holdMinutesOverride?: number | null) {
  return db.transaction(async (tx) => {
    const now = new Date();
    let location: { sportId: number; locationName: string; locationAddress: string;
      startsAt: Date; endsAt: Date; courtPrice: number; deposit: number;
      cutoffMinutes: number; holdMinutes: number; settlementTimeoutMinutes: number };
    let partnerSlots: { id: string; price: string }[] = [];
    if ("locationType" in input) {
      const [sport] = await tx.select().from(sports)
        .where(and(eq(sports.code, input.sportCode), eq(sports.isActive, true)));
      if (!sport) conflict("Sport is not active or not found");
      if (!SUPPORTED_SPORT_CODES.includes(sport.code) || !sport.defaultDepositAmount ||
        !sport.cutoffMinutes || !sport.holdMinutes || !sport.settlementTimeoutMinutes) {
        conflict("Sport payment configuration is incomplete");
      }
      const startsAt = new Date(input.startsAt);
      const endsAt = new Date(input.endsAt);
      if (!Number.isFinite(startsAt.getTime()) || !Number.isFinite(endsAt.getTime()) || endsAt <= startsAt) {
        conflict("Match time range is invalid");
      }
      location = {
        sportId: sport.id, locationName: input.locationName, locationAddress: input.locationAddress,
        startsAt, endsAt, courtPrice: input.courtPrice, deposit: sport.defaultDepositAmount,
        cutoffMinutes: sport.cutoffMinutes, holdMinutes: sport.holdMinutes,
        settlementTimeoutMinutes: sport.settlementTimeoutMinutes,
      };
    } else {
      const slotIds = [...new Set(input.courtSlotIds?.length
        ? input.courtSlotIds
        : input.courtSlotId ? [input.courtSlotId] : [])].sort();
      if (slotIds.length === 0) conflict("Hãy chọn ít nhất một khung giờ.");
      if (slotIds.length > 6) conflict("Mỗi trận chỉ đặt tối đa 6 khung giờ liền nhau.");
      // Lock in a stable order so two multi-slot requests cannot deadlock each other.
      for (const id of slotIds) {
        await tx.execute(sql`SELECT id FROM court_slots WHERE id = ${id} FOR UPDATE`);
      }
      const slots = await tx.select({
        id: courtSlots.id, courtId: courtSlots.courtId,
        startsAt: courtSlots.startsAt, endsAt: courtSlots.endsAt, price: courtSlots.price,
        lockedAt: courtSlots.lockedAt,
        openTime: venues.openTime, closeTime: venues.closeTime,
        courtStatus: courts.status, venueStatus: venues.status, venueId: venues.id,
        venueName: venues.name, venueAddress: venues.address,
        sportId: sports.id, sportCode: sports.code, active: sports.isActive,
        deposit: sports.defaultDepositAmount,
        cutoffMinutes: sports.cutoffMinutes, holdMinutes: sports.holdMinutes,
        settlementTimeoutMinutes: sports.settlementTimeoutMinutes,
      }).from(courtSlots).innerJoin(courts, eq(courts.id, courtSlots.courtId))
        .innerJoin(venues, eq(venues.id, courts.venueId))
        .innerJoin(sports, eq(sports.id, courts.sportId))
        .where(inArray(courtSlots.id, slotIds))
        .orderBy(courtSlots.startsAt);
      if (slots.length !== slotIds.length) throw new HTTPException(404, { message: "Court slot not found" });
      const [firstSlot] = slots;
      const lastSlot = slots[slots.length - 1];
      await tx.select({ id: venues.id }).from(venues)
        .where(eq(venues.id, firstSlot.venueId)).for("share");
      for (const slot of slots) {
        if (slot.courtId !== firstSlot.courtId) conflict("Các khung giờ đã chọn phải cùng một sân.");
        if (slot.venueStatus !== "ACTIVE" || slot.courtStatus !== "ACTIVE") {
          conflict("Court or venue is not active");
        }
        if (slot.lockedAt) conflict("Court slot is locked by the venue");
        if (!isWithinVenueHours(slot.startsAt, slot.endsAt, slot)) conflict("Khung giờ nằm ngoài giờ hoạt động của cụm sân.");
        if (!slot.active || !SUPPORTED_SPORT_CODES.includes(slot.sportCode) ||
          !slot.deposit || !slot.cutoffMinutes || !slot.holdMinutes || !slot.settlementTimeoutMinutes) {
          conflict("Sport payment configuration is incomplete");
        }
      }
      for (let index = 1; index < slots.length; index += 1) {
        if (slots[index - 1].endsAt.getTime() !== slots[index].startsAt.getTime()) {
          conflict("Các khung giờ đã chọn phải liền nhau.");
        }
      }
      location = {
        sportId: firstSlot.sportId, locationName: firstSlot.venueName, locationAddress: firstSlot.venueAddress,
        startsAt: firstSlot.startsAt, endsAt: lastSlot.endsAt,
        courtPrice: slots.reduce((sum, slot) => sum + Number(slot.price), 0),
        deposit: firstSlot.deposit!,
        cutoffMinutes: firstSlot.cutoffMinutes!, holdMinutes: firstSlot.holdMinutes!,
        settlementTimeoutMinutes: firstSlot.settlementTimeoutMinutes!,
      };
      partnerSlots = slots.map((slot) => ({ id: slot.id, price: slot.price }));
    }
    const courtPrice = location.courtPrice;
    if (!Number.isSafeInteger(courtPrice) || courtPrice <= 0 || courtPrice > 2_147_483_647 ||
      input.maxPlayers * location.deposit > courtPrice) conflict("Deposits exceed court price");
    const cutoffAt = new Date(location.startsAt.getTime() - location.cutoffMinutes * 60_000);
    if (cutoffAt <= now) conflict("Registration cutoff has passed");
    const holdMinutes = holdMinutesOverride ?? location.holdMinutes;
    const holdExpiresAt = new Date(Math.min(cutoffAt.getTime(), now.getTime() + holdMinutes * 60_000));
    let bookingStatus = "APPROVED";
    let bookingId: string | null = null;
    const extraBookingIds: string[] = [];
    for (const partnerSlot of partnerSlots) {
      const [booking] = await tx.insert(courtBookings).values({
        courtSlotId: partnerSlot.id, bookedByUserId: actorId, bookingType: "MATCH",
        status: "PENDING_APPROVAL", totalPrice: partnerSlot.price, depositAmount: String(location.deposit),
        holdExpiresAt: cutoffAt,
      }).onConflictDoNothing().returning();
      if (!booking) conflict("Court slot is already reserved");
      if (!bookingId) {
        bookingId = booking.id;
        bookingStatus = booking.status;
      } else {
        extraBookingIds.push(booking.id);
      }
    }
    const [room] = await tx.insert(matchRooms).values({
      hostUserId: actorId, courtBookingId: bookingId,
      locationType: partnerSlots.length ? "PARTNER_VENUE" : "MANUAL",
      sportId: location.sportId, locationName: location.locationName, locationAddress: location.locationAddress,
      teamName: input.teamName ?? "", description: input.description ?? "",
      playType: input.playType ?? "FRIENDLY", level: input.level ?? "ANY",
      startsAt: location.startsAt, endsAt: location.endsAt,
      minPlayers: input.minPlayers, maxPlayers: input.maxPlayers,
      minLevel: "0", maxLevel: "10", cutoffAt, status: DRAFT,
      depositAmount: location.deposit, courtPrice,
      holdMinutes, settlementTimeoutMinutes: location.settlementTimeoutMinutes,
    }).returning();
    if (extraBookingIds.length) {
      await tx.update(courtBookings).set({ matchRoomId: room.id })
        .where(inArray(courtBookings.id, extraBookingIds));
    }
    const [participant] = await tx.insert(matchParticipants).values({
      matchRoomId: room.id, userId: actorId, status: HOLD, joinedAt: now, holdExpiresAt,
    }).returning();
    // The host pays the deposit plus the top-up for a full team up front, so the court price is covered.
    const captainAmount = courtPrice - (input.maxPlayers - 1) * location.deposit;
    const payment = await createPayment(tx, room.id, actorId, participant.id, "DEPOSIT", captainAmount, holdExpiresAt);
    if (bookingId) {
      const ownerId = await venueOwner(tx, bookingId);
      if (ownerId) await notice(tx, ownerId, room.id, "BOOKING_REQUEST", "Có yêu cầu đặt sân mới cần duyệt.",
        `match-booking:request:${bookingId}`, {
          category: "BOOKING", entityType: "BOOKING", entityId: bookingId,
          targetUrl: `/doi-tac/chi-tiet-luot-dat?bookingId=${encodeURIComponent(bookingId)}`,
        });
    }
    await log(tx, room.id, "MATCH_CREATED", actorId,
      bookingId ? `booking=${bookingId}` : `manual=${location.locationName}`);
    return { match: room, participant, payment, bookingStatus, startsAt: location.startsAt };
  });
}
export async function createGuestBooking(db: Db, actorId: string, input: {
  courtSlotId: string; guestName: string; guestPhone: string; note?: string;
  paymentMethod: "CASH" | "BANK_TRANSFER"; paymentStatus: "UNCOLLECTED" | "COLLECTED";
}) {
  return db.transaction(async (tx) => {
    await tx.execute(sql`SELECT id FROM court_slots WHERE id = ${input.courtSlotId} FOR UPDATE`);
    const [slot] = await tx.select({
      id: courtSlots.id,
      startsAt: courtSlots.startsAt,
      endsAt: courtSlots.endsAt,
      price: courtSlots.price,
      lockedAt: courtSlots.lockedAt,
      courtId: courts.id,
      courtName: courts.name,
      courtStatus: courts.status,
      venueId: venues.id,
      venueName: venues.name,
      venueStatus: venues.status,
      ownerId: venues.ownerUserId,
    }).from(courtSlots)
      .innerJoin(courts, eq(courts.id, courtSlots.courtId))
      .innerJoin(venues, eq(venues.id, courts.venueId))
      .where(eq(courtSlots.id, input.courtSlotId));
    if (!slot || slot.ownerId !== actorId) {
      throw new HTTPException(404, { message: "Court slot not found" });
    }
    if (slot.venueStatus !== "ACTIVE" || slot.courtStatus !== "ACTIVE") {
      conflict("Venue and court must be active");
    }
    if (slot.lockedAt) conflict("Court slot is locked by the venue");
    const now = new Date();
    if (slot.startsAt <= now) conflict("Court slot has already started");
    const price = Number(slot.price);
    if (!Number.isFinite(price) || price <= 0 || price > 9_999_999_999.99) {
      conflict("Court slot price is invalid");
    }
    const [booking] = await tx.insert(courtBookings).values({
      courtSlotId: slot.id,
      bookedByUserId: actorId,
      bookingType: "GUEST",
      status: "CONFIRMED",
      totalPrice: slot.price,
      depositAmount: "0",
      guestName: input.guestName,
      guestPhone: input.guestPhone,
      note: input.note?.trim() || null,
      paymentMethod: input.paymentMethod,
      paymentStatus: input.paymentStatus,
    }).onConflictDoNothing().returning();
    if (!booking) conflict("Court slot is already booked");
    if (input.paymentStatus === "COLLECTED") {
      await tx.insert(bookingManualEvents).values({
        bookingId: booking.id,
        actorUserId: actorId,
        action: "PAYMENT_COLLECTED",
        paymentMethod: input.paymentMethod,
        amount: booking.totalPrice,
        note: booking.note,
      });
    }
    return {
      id: booking.id,
      bookingType: booking.bookingType,
      matchId: null,
      status: booking.status,
      startsAt: slot.startsAt,
      endsAt: slot.endsAt,
      venueName: slot.venueName,
      courtName: slot.courtName,
      totalPrice: booking.totalPrice,
      guestName: booking.guestName,
      guestPhone: booking.guestPhone,
      note: booking.note,
      paymentMethod: booking.paymentMethod,
      paymentStatus: booking.paymentStatus,
    };
  });
}

export async function getRoom(db: Db, id: string, actorId: string) {
  const [row] = await db.select({ match: matchRooms, bookingStatus: courtBookings.status })
    .from(matchRooms)
    .leftJoin(courtBookings, eq(courtBookings.id, matchRooms.courtBookingId))
    .where(eq(matchRooms.id, id));
  if (!row || (row.match.status === DRAFT && row.match.hostUserId !== actorId)) notFound();
  const [participant] = await db.select().from(matchParticipants)
    .where(and(eq(matchParticipants.matchRoomId, id), eq(matchParticipants.userId, actorId)))
    .orderBy(sql`${matchParticipants.joinedAt} DESC`).limit(1);
  const payment = participant ? await paymentFor(db, participant.id) : undefined;
  const [settlementPayment] = row.match.hostUserId === actorId ?
    await db.select().from(matchPayments).where(and(
      eq(matchPayments.matchRoomId, id), eq(matchPayments.kind, "SETTLEMENT")))
      .orderBy(sql`${matchPayments.createdAt} DESC`).limit(1) : [];
  return { match: { ...row.match, bookingStatus: row.bookingStatus ?? "APPROVED", startsAt: row.match.startsAt },
    participant: participant ?? null, payment: payment ?? null, settlementPayment: settlementPayment ?? null };
}
export async function joinRoom(db: Db, id: string, actorId: string, holdMinutesOverride?: number | null) {
  return db.transaction(async (tx) => {
    const room = await lockRoom(tx, id);
    const now = new Date();
    if (room.status !== OPEN || room.cutoffAt <= now) conflict("Registration is closed");
    await expireHolds(tx, id, now);
    const existing = await tx.select().from(matchParticipants).where(and(
      eq(matchParticipants.matchRoomId, id), eq(matchParticipants.userId, actorId)))
      .orderBy(sql`${matchParticipants.joinedAt} DESC`).limit(1);
    if (existing[0] && participantActive(existing[0].status, existing[0].holdExpiresAt, now)) {
      const payment = await paymentFor(tx, existing[0].id);
      return { participant: existing[0], payment };
    }
    if (actorId === room.hostUserId) conflict("Host already has a reservation");
    const active = await tx.select({ id: matchParticipants.id, status: matchParticipants.status,
      holdExpiresAt: matchParticipants.holdExpiresAt })
      .from(matchParticipants).where(eq(matchParticipants.matchRoomId, id));
    if (active.filter((item) => participantActive(item.status, item.holdExpiresAt, now)).length >= room.maxPlayers) {
      conflict("Match is full");
    }
    if (!room.holdMinutes) conflict("Match hold duration snapshot is missing");
    const holdMinutes = holdMinutesOverride ?? room.holdMinutes;
    const holdExpiresAt = new Date(Math.min(room.cutoffAt.getTime(), now.getTime() + holdMinutes * 60_000));
    const [participant] = await tx.insert(matchParticipants).values({
      matchRoomId: id, userId: actorId, status: HOLD, joinedAt: now, holdExpiresAt,
    }).returning();
    const payment = await createPayment(tx, id, actorId, participant.id, "DEPOSIT", depositAmount(room), holdExpiresAt);
    return { participant, payment };
  });
}
export async function getOwnedPayment(db: Db, roomId: string, actorId: string, kind: string) {
  return db.transaction(async (tx) => {
    const room = await lockRoom(tx, roomId);
    const now = new Date();
    if (kind === "SETTLEMENT") {
      if (room.hostUserId !== actorId || room.status !== "PENDING_SETTLEMENT" ||
        !room.settlementDeadline || room.settlementDeadline <= now) conflict("Settlement is closed");
      const [existing] = await tx.select().from(matchPayments).where(and(
        eq(matchPayments.matchRoomId, roomId), eq(matchPayments.kind, kind), eq(matchPayments.status, "PENDING")))
        .limit(1);
      if (existing) return existing;
      const paid = await tx.select().from(matchPayments).where(and(
        eq(matchPayments.matchRoomId, roomId), eq(matchPayments.status, PAID)));
      const remaining = Math.max(0, courtPrice(room) - paid.reduce((sum, item) =>
        sum + item.amount - item.refundedAmount, 0));
      if (!remaining) conflict("Settlement is already complete");
      return createPayment(tx, roomId, actorId, null, kind, remaining, room.settlementDeadline);
    }
    const [participant] = await tx.select().from(matchParticipants).where(and(
      eq(matchParticipants.matchRoomId, roomId), eq(matchParticipants.userId, actorId),
      eq(matchParticipants.status, HOLD))).orderBy(sql`${matchParticipants.joinedAt} DESC`).limit(1);
    if (!participant || !participant.holdExpiresAt || participant.holdExpiresAt <= now ||
      ![DRAFT, OPEN].includes(room.status) || room.cutoffAt <= now) conflict("Reservation expired");
    const payment = await paymentFor(tx, participant.id);
    if (!payment || payment.status !== "PENDING") conflict("Payment is not pending");
    return payment;
  });
}
/** Pending match payments that already hold a provider link; used to reconcile with PayOS. */
export function syncCandidatePayments(db: Db, roomId: string) {
  return db.select({
    orderCode: matchPayments.orderCode, status: matchPayments.status, checkoutUrl: matchPayments.checkoutUrl,
  }).from(matchPayments).where(and(
    eq(matchPayments.matchRoomId, roomId), isNotNull(matchPayments.checkoutUrl),
    inArray(matchPayments.status, ["PENDING", "EXPIRED"])));
}
export async function savePaymentLink(db: Db, paymentId: string, link: { checkoutUrl: string; qrCode: string }) {
  const [payment] = await db.update(matchPayments).set(link)
    .where(and(eq(matchPayments.id, paymentId), eq(matchPayments.status, "PENDING")))
    .returning();
  return payment ?? null;
}
export async function withdrawRoom(db: Db, roomId: string, actorId: string, cutoffHours?: number | null) {
  return db.transaction(async (tx) => {
    const room = await lockRoom(tx, roomId);
    const now = new Date();
    if (room.hostUserId === actorId || ![DRAFT, OPEN].includes(room.status) || room.cutoffAt <= now) {
      conflict("Withdrawal is closed");
    }
    if (cutoffHours && cutoffHours > 0) {
      const [slot] = await tx.select({ startsAt: courtSlots.startsAt }).from(matchRooms)
        .innerJoin(courtBookings, eq(courtBookings.id, matchRooms.courtBookingId))
        .innerJoin(courtSlots, eq(courtSlots.id, courtBookings.courtSlotId))
        .where(eq(matchRooms.id, roomId));
      if (slot && now > new Date(slot.startsAt.getTime() - cutoffHours * 3_600_000)) {
        conflict("Withdrawal cutoff has passed");
      }
    }
    const [participant] = await tx.select().from(matchParticipants).where(and(
      eq(matchParticipants.matchRoomId, roomId), eq(matchParticipants.userId, actorId),
      inArray(matchParticipants.status, [HOLD, PAID]))).orderBy(sql`${matchParticipants.joinedAt} DESC`).limit(1);
    if (!participant) conflict("No active participation");
    await tx.update(matchParticipants).set({ status: "WITHDRAWN", leftAt: now })
      .where(eq(matchParticipants.id, participant.id));
    const payment = await paymentFor(tx, participant.id);
    if (payment) await refundPayment(tx, payment, "WITHDRAWAL");
    if (payment?.status === "PENDING") await tx.update(matchPayments).set({ status: "CANCELLED" })
      .where(eq(matchPayments.id, payment.id));
    await log(tx, roomId, "WITHDRAWN", actorId, `participant=${participant.id}`);
    return { participant: { ...participant, status: "WITHDRAWN", leftAt: now },
      refunds: (await refundsFor(tx, roomId)).filter((refund) => refund.userId === actorId) };
  });
}
export async function cancelRoom(db: Db, roomId: string, actorId: string, role: string,
  reason: string) {
  return db.transaction(async (tx) => {
    const room = await lockRoom(tx, roomId);
    const now = new Date();
    if (role !== "ADMIN" && (room.hostUserId !== actorId || room.cutoffAt <= now)) {
      throw new HTTPException(403, { message: "Cannot cancel this match" });
    }
    await cancelLocked(tx, room, reason, actorId, now, role === "ADMIN");
    return { status: CANCELLED };
  });
}
export async function decideRoomBooking(db: Db, bookingId: string, actorId: string,
  decision: "APPROVED" | "REJECTED", reason: string | undefined) {
  return db.transaction(async (tx) => {
    const [found] = await tx.select({ roomId: courtBookings.matchRoomId, ownerId: venues.ownerUserId })
      .from(courtBookings)
      .innerJoin(courtSlots, eq(courtSlots.id, courtBookings.courtSlotId))
      .innerJoin(courts, eq(courts.id, courtSlots.courtId))
      .innerJoin(venues, eq(venues.id, courts.venueId))
      .where(eq(courtBookings.id, bookingId));
    if (!found) throw new HTTPException(404, { message: "Booking not found" });
    if (found.ownerId !== actorId) throw new HTTPException(403, { message: "Not your venue" });
    const [owner] = await tx.select({ roomId: matchRooms.id }).from(matchRooms)
      .where(eq(matchRooms.courtBookingId, bookingId));
    const roomId = found.roomId ?? owner?.roomId;
    if (!roomId) throw new HTTPException(404, { message: "Booking not found" });
    const room = await lockRoom(tx, roomId);
    const now = new Date();
    const [booking] = await tx.select().from(courtBookings).where(eq(courtBookings.id, bookingId));
    if (booking.status !== "PENDING_APPROVAL" || room.cutoffAt <= now ||
      ![DRAFT, OPEN].includes(room.status)) conflict("Booking approval is closed");
    if (decision === "REJECTED") {
      await cancelLocked(tx, room, reason ?? "VENUE_REJECTED", actorId, now);
    } else {
      await tx.update(courtBookings).set({ status: "APPROVED" })
        .where(roomBookingsFilter(room.id, room.courtBookingId));
      await log(tx, room.id, "BOOKING_APPROVED", actorId, bookingId);
      await notice(tx, room.hostUserId, room.id, "BOOKING_APPROVED", "Đối tác đã duyệt đặt sân.",
        `match-booking:approved:${bookingId}`, {
          category: "BOOKING", entityType: "BOOKING", entityId: bookingId,
          targetUrl: `/nguoi-choi/chi-tiet-doi-cua-toi?matchId=${encodeURIComponent(room.id)}`,
        });
    }
    return { status: decision };
  });
}
export async function listRefunds(db: Db, roomId: string, actorId: string, role: string) {
  const [room] = await db.select().from(matchRooms).where(eq(matchRooms.id, roomId));
  if (!room) notFound();
  if (room.hostUserId !== actorId && role !== "ADMIN") {
    const [participant] = await db.select({ id: matchParticipants.id }).from(matchParticipants)
      .where(and(eq(matchParticipants.matchRoomId, roomId), eq(matchParticipants.userId, actorId)));
    if (!participant) throw new HTTPException(403, { message: "Permission denied" });
  }
  const refunds = await refundsFor(db, roomId);
  return { refunds: room.hostUserId === actorId || role === "ADMIN" ?
    refunds : refunds.filter((refund) => refund.userId === actorId) };
}
export async function listSportConfigs(db: Db) {
  return db.select({
    id: sports.id,
    code: sports.code,
    name: sports.name,
    isActive: sports.isActive,
    defaultDepositAmount: sports.defaultDepositAmount,
    holdMinutes: sports.holdMinutes,
    cutoffMinutes: sports.cutoffMinutes,
    settlementTimeoutMinutes: sports.settlementTimeoutMinutes,
  }).from(sports).orderBy(sports.id);
}

export async function configureSport(db: Db, code: string, input: {
  defaultDepositAmount?: number; cutoffMinutes?: number; settlementTimeoutMinutes?: number; holdMinutes?: number;
}) {
  if (!SUPPORTED_SPORT_CODES.includes(code)) throw new HTTPException(404, { message: "Sport not supported" });
  const [sport] = await db.update(sports).set(input).where(eq(sports.code, code)).returning();
  if (!sport) throw new HTTPException(404, { message: "Sport not found" });
  return sport;
}

export async function availableSlots(db: Db, now = new Date()) {
  const rows = await db.select({
    id: courtSlots.id, startsAt: courtSlots.startsAt, endsAt: courtSlots.endsAt,
    price: courtSlots.price, sportCode: sports.code, venueName: venues.name,
    cutoffMinutes: sports.cutoffMinutes, depositAmount: sports.defaultDepositAmount,
    sportActive: sports.isActive,
  }).from(courtSlots).innerJoin(courts, eq(courts.id, courtSlots.courtId))
    .innerJoin(venues, eq(venues.id, courts.venueId))
    .innerJoin(sports, eq(sports.id, courts.sportId))
    .where(and(eq(venues.status, "ACTIVE"), eq(courts.status, "ACTIVE"),
      isNull(courtSlots.lockedAt), slotWithinVenueHours, gt(courtSlots.startsAt, now), sql`NOT EXISTS (
      SELECT 1 FROM court_bookings b WHERE b.court_slot_id = ${courtSlots.id}
      AND b.status IN ('PENDING_APPROVAL', 'APPROVED', 'CONFIRMED')
    )`)).orderBy(courtSlots.startsAt).limit(100);
  return { slots: rows.filter((row) => row.sportActive && SUPPORTED_SPORT_CODES.includes(row.sportCode) &&
    row.cutoffMinutes && row.depositAmount &&
    row.startsAt.getTime() - row.cutoffMinutes * 60_000 > now.getTime())
    .map(({ cutoffMinutes: _cutoff, depositAmount: _deposit, sportActive: _active, ...slot }) => slot) };
}
export type OpenRoomFilter = {
  sport?: "BADMINTON" | "PICKLEBALL" | "FOOTBALL";
  start?: Date;
  end?: Date;
  viewerId?: string;
};
export async function openRooms(db: Db, now = new Date(), filter: OpenRoomFilter = {}) {
  const rows = await db.select({
    id: matchRooms.id, status: matchRooms.status, depositAmount: matchRooms.depositAmount,
    cutoffAt: matchRooms.cutoffAt, startsAt: matchRooms.startsAt,
    locationType: matchRooms.locationType, locationName: matchRooms.locationName,
    locationAddress: matchRooms.locationAddress,
    sportCode: sports.code, sportName: sports.name,
    teamName: matchRooms.teamName, playType: matchRooms.playType, level: matchRooms.level,
    minPlayers: matchRooms.minPlayers, maxPlayers: matchRooms.maxPlayers,
    filledPlayers: sql<number>`(SELECT COUNT(*)::int FROM match_participants p WHERE p.match_room_id = ${matchRooms.id}
      AND (p.status = 'PAID' OR (p.status = 'HOLD' AND p.hold_expires_at > ${now})))`,
  }).from(matchRooms)
    .innerJoin(sports, eq(sports.id, matchRooms.sportId))
    .where(and(eq(matchRooms.status, OPEN), gt(matchRooms.cutoffAt, now), isNull(matchRooms.hiddenAt),
      ...(filter.sport ? [eq(sports.code, filter.sport)] : []),
      ...(filter.start ? [gte(matchRooms.startsAt, filter.start)] : []),
      ...(filter.end ? [lt(matchRooms.startsAt, filter.end)] : []),
      sql`${matchRooms.depositAmount} IS NOT NULL AND ${matchRooms.courtPrice} IS NOT NULL`,
      sql`(SELECT COUNT(*) FROM match_participants p WHERE p.match_room_id = ${matchRooms.id}
        AND (p.status = 'PAID' OR (p.status = 'HOLD' AND p.hold_expires_at > ${now})))
        < ${matchRooms.maxPlayers}`,
      ...(filter.viewerId ? [sql`NOT EXISTS (SELECT 1 FROM match_participants p
        WHERE p.match_room_id = ${matchRooms.id} AND p.user_id = ${filter.viewerId}
        AND (p.status = 'PAID' OR (p.status = 'HOLD' AND p.hold_expires_at > ${now})))`] : [])))
    .orderBy(matchRooms.startsAt, matchRooms.id).limit(100);
  return { matches: rows };
}
const ownerBookingSelection = {
  id: courtBookings.id,
  bookingType: courtBookings.bookingType,
  matchId: matchRooms.id,
  status: courtBookings.status,
  startsAt: courtSlots.startsAt,
  endsAt: courtSlots.endsAt,
  venueId: venues.id,
  venueName: venues.name,
  courtName: courts.name,
  totalPrice: courtBookings.totalPrice,
  guestName: courtBookings.guestName,
  guestPhone: courtBookings.guestPhone,
  bookerName: users.displayName,
  bookerPhone: users.phone,
  bookerEmail: users.email,
  note: courtBookings.note,
  paymentMethod: courtBookings.paymentMethod,
  paymentStatus: courtBookings.paymentStatus,
};
const manualEventSelection = {
  id: bookingManualEvents.id,
  bookingId: bookingManualEvents.bookingId,
  actorUserId: bookingManualEvents.actorUserId,
  action: bookingManualEvents.action,
  paymentMethod: bookingManualEvents.paymentMethod,
  amount: bookingManualEvents.amount,
  reference: bookingManualEvents.reference,
  note: bookingManualEvents.note,
  createdAt: bookingManualEvents.createdAt,
};

export async function ownerBookings(db: Db, actorId: string, range?: { start: Date; end: Date }) {
  const rows = await db.select(ownerBookingSelection).from(courtBookings)
    .leftJoin(matchRooms, or(eq(matchRooms.courtBookingId, courtBookings.id),
      eq(courtBookings.matchRoomId, matchRooms.id)))
    .leftJoin(users, eq(users.id, courtBookings.bookedByUserId))
    .innerJoin(courtSlots, eq(courtSlots.id, courtBookings.courtSlotId))
    .innerJoin(courts, eq(courts.id, courtSlots.courtId))
    .innerJoin(venues, eq(venues.id, courts.venueId))
    .where(and(
      eq(venues.ownerUserId, actorId),
      ...(range ? [gte(courtSlots.startsAt, range.start), lt(courtSlots.startsAt, range.end)] : []),
    ))
    .orderBy(courtSlots.startsAt).limit(100);
  return { bookings: rows };
}

export async function getOwnerBooking(db: Db, bookingId: string, actorId: string) {
  const [booking] = await db.select(ownerBookingSelection).from(courtBookings)
    .leftJoin(matchRooms, or(eq(matchRooms.courtBookingId, courtBookings.id),
      eq(courtBookings.matchRoomId, matchRooms.id)))
    .leftJoin(users, eq(users.id, courtBookings.bookedByUserId))
    .innerJoin(courtSlots, eq(courtSlots.id, courtBookings.courtSlotId))
    .innerJoin(courts, eq(courts.id, courtSlots.courtId))
    .innerJoin(venues, eq(venues.id, courts.venueId))
    .where(and(eq(courtBookings.id, bookingId), eq(venues.ownerUserId, actorId)));
  if (!booking) throw new HTTPException(404, { message: "Booking not found" });
  const events = await db.select(manualEventSelection).from(bookingManualEvents)
    .where(eq(bookingManualEvents.bookingId, bookingId))
    .orderBy(bookingManualEvents.createdAt);
  return { booking, events };
}

async function lockManualBooking(tx: Tx, bookingId: string) {
  const [found] = await tx.select({
    id: courtBookings.id,
    bookingType: courtBookings.bookingType,
    status: courtBookings.status,
    totalPrice: courtBookings.totalPrice,
    paymentMethod: courtBookings.paymentMethod,
    paymentStatus: courtBookings.paymentStatus,
    guestName: courtBookings.guestName,
    guestPhone: courtBookings.guestPhone,
    bookerName: users.displayName,
    bookerPhone: users.phone,
    bookerEmail: users.email,
    note: courtBookings.note,
    bookedByUserId: courtBookings.bookedByUserId,
    startsAt: courtSlots.startsAt,
    endsAt: courtSlots.endsAt,
    venueId: venues.id,
    venueName: venues.name,
    courtName: courts.name,
    ownerId: venues.ownerUserId,
  }).from(courtBookings)
    .leftJoin(users, eq(users.id, courtBookings.bookedByUserId))
    .innerJoin(courtSlots, eq(courtSlots.id, courtBookings.courtSlotId))
    .innerJoin(courts, eq(courts.id, courtSlots.courtId))
    .innerJoin(venues, eq(venues.id, courts.venueId))
    .where(eq(courtBookings.id, bookingId))
    .for("update", { of: courtBookings });
  return found;
}

function manualBookingProjection(booking: {
  id: string; bookingType: string; status: string; totalPrice: string;
  paymentMethod: string | null; paymentStatus: string | null;
  guestName: string | null; guestPhone: string | null;
  bookerName?: string | null; bookerPhone?: string | null; bookerEmail?: string | null;
  note: string | null;
  startsAt: Date; endsAt: Date; venueId: string; venueName: string; courtName: string;
}, overrides: { status?: string; paymentMethod?: string | null; paymentStatus?: string | null } = {}) {
  return {
    id: booking.id,
    bookingType: booking.bookingType,
    matchId: null,
    status: overrides.status ?? booking.status,
    startsAt: booking.startsAt,
    endsAt: booking.endsAt,
    venueId: booking.venueId,
    venueName: booking.venueName,
    courtName: booking.courtName,
    totalPrice: booking.totalPrice,
    guestName: booking.guestName,
    guestPhone: booking.guestPhone,
    bookerName: booking.bookerName ?? null,
    bookerPhone: booking.bookerPhone ?? null,
    bookerEmail: booking.bookerEmail ?? null,
    note: booking.note,
    paymentMethod: overrides.paymentMethod !== undefined ? overrides.paymentMethod : booking.paymentMethod,
    paymentStatus: overrides.paymentStatus !== undefined ? overrides.paymentStatus : booking.paymentStatus,
  };
}

export async function collectOwnerBookingPayment(db: Db, bookingId: string, actorId: string,
  input: { paymentMethod: "CASH" | "BANK_TRANSFER"; note?: string }) {
  return db.transaction(async (tx) => {
    const booking = await lockManualBooking(tx, bookingId);
    if (!booking || booking.ownerId !== actorId) {
      throw new HTTPException(404, { message: "Booking not found" });
    }
    if (!["DIRECT", "GUEST"].includes(booking.bookingType)) {
      conflict("Only direct or guest bookings support manual payment");
    }
    if (booking.status !== "CONFIRMED") conflict("Booking is not active");
    if (booking.paymentStatus === "COLLECTED") conflict("Payment is already collected");
    if (booking.paymentStatus !== "UNCOLLECTED") conflict("Payment cannot be recorded for this booking");
    const note = input.note?.trim() || null;
    const [updated] = await tx.update(courtBookings)
      .set({ paymentStatus: "COLLECTED", paymentMethod: input.paymentMethod })
      .where(eq(courtBookings.id, bookingId)).returning();
    if (!updated) conflict("Booking is not active");
    const [event] = await tx.insert(bookingManualEvents).values({
      bookingId,
      actorUserId: actorId,
      action: "PAYMENT_COLLECTED",
      paymentMethod: input.paymentMethod,
      amount: updated.totalPrice,
      note,
    }).returning(manualEventSelection);
    return {
      booking: manualBookingProjection(booking, {
        paymentStatus: updated.paymentStatus,
        paymentMethod: updated.paymentMethod,
      }),
      event,
    };
  });
}

export async function cancelOwnerBooking(db: Db, bookingId: string, actorId: string,
  input: { reason: string; refund?: { method: "CASH" | "BANK_TRANSFER"; reference: string; note?: string } },
  cancelCutoffHours?: number | null) {
  return db.transaction(async (tx) => {
    const booking = await lockManualBooking(tx, bookingId);
    if (!booking || booking.ownerId !== actorId) {
      throw new HTTPException(404, { message: "Booking not found" });
    }
    if (!["DIRECT", "GUEST"].includes(booking.bookingType)) {
      conflict("Only direct or guest bookings can be cancelled here");
    }
    if (booking.status !== "CONFIRMED") conflict("Booking is already cancelled or not active");
    const now = new Date();
    const pastStart = booking.startsAt <= now;
    const refund = input.refund;
    const walletPaid = booking.paymentStatus === "COLLECTED" && booking.paymentMethod === "WALLET";
    if (pastStart) {
      // Past play time: owner can cancel (no-show / overdue) with NO refund (player forfeits court fee).
      if (refund) {
        conflict("Cannot refund a booking cancelled after start time");
      }
    } else {
      if (cancelCutoffHours && cancelCutoffHours > 0 &&
        now > new Date(booking.startsAt.getTime() - cancelCutoffHours * 3_600_000)) {
        conflict("Booking cancellation cutoff has passed");
      }
      if (walletPaid && refund) {
        conflict("Wallet payment is refunded automatically to the wallet");
      }
      if (booking.paymentStatus === "COLLECTED" && !walletPaid && !refund) {
        conflict("Collected booking requires a manual refund record before cancellation");
      }
      if (booking.paymentStatus !== "COLLECTED" && refund) {
        conflict("A refund record is only allowed for collected bookings");
      }
    }
    const note = input.reason.trim();
    const events = [];
    if (!pastStart && walletPaid) {
      await creditWallet(tx, {
        userId: booking.bookedByUserId,
        amount: Number(booking.totalPrice),
        transactionType: "BOOKING_REFUND",
        description: `Hoan tien dat san ${booking.venueName} - ${booking.courtName}`.slice(0, 255),
        courtBookingId: bookingId,
      });
      const [refundEvent] = await tx.insert(bookingManualEvents).values({
        bookingId,
        actorUserId: actorId,
        action: "REFUND_RECORDED",
        paymentMethod: "WALLET",
        amount: booking.totalPrice,
        reference: "WALLET",
        note: "Hoàn tiền tự động vào ví SportSync",
      }).returning(manualEventSelection);
      events.push(refundEvent);
    } else if (!pastStart && refund) {
      const [refundEvent] = await tx.insert(bookingManualEvents).values({
        bookingId,
        actorUserId: actorId,
        action: "REFUND_RECORDED",
        paymentMethod: refund.method,
        amount: booking.totalPrice,
        reference: refund.reference.trim(),
        note: refund.note?.trim() || null,
      }).returning(manualEventSelection);
      events.push(refundEvent);
    }
    const [updated] = await tx.update(courtBookings).set({ status: "CANCELLED" })
      .where(eq(courtBookings.id, bookingId)).returning();
    if (!updated) conflict("Booking is not active");
    const [cancelEvent] = await tx.insert(bookingManualEvents).values({
      bookingId,
      actorUserId: actorId,
      action: "CANCELLED",
      note: pastStart ? `${note} (quá giờ chơi — không hoàn tiền)` : note,
    }).returning(manualEventSelection);
    events.push(cancelEvent);
    if (booking.bookingType === "DIRECT" && booking.bookedByUserId !== actorId) {
      await createNotification(tx, {
        userId: booking.bookedByUserId,
        courtBookingId: bookingId,
        type: "BOOKING_CANCELLED",
        category: "BOOKING",
        title: "Lượt đặt sân đã bị hủy",
        body: pastStart
          ? `Chủ sân đã hủy lượt đặt do quá giờ chơi: ${note}. Không hoàn tiền sân theo quy định.`
          : walletPaid
            ? `Chủ sân đã hủy lượt đặt: ${note}. Toàn bộ tiền đã được hoàn vào ví SportSync.`
            : refund
              ? `Chủ sân đã hủy lượt đặt: ${note}. Chủ sân ghi nhận đã hoàn tiền thủ công.`
              : `Chủ sân đã hủy lượt đặt: ${note}.`,
        entityType: "BOOKING",
        entityId: bookingId,
        targetUrl: `/nguoi-choi/trang-thai-dat-san?bookingId=${encodeURIComponent(bookingId)}`,
        dedupeKey: `booking:cancelled:${bookingId}:booker`,
      });
    }
    return {
      booking: manualBookingProjection(booking, { status: updated.status }),
      events,
    };
  });
}

export async function recordPayment(db: Db, order: {
  orderCode: number; amount: number; currency: string; paymentLinkId: string; reference: string;
}) {
  const [candidate] = await db.select({ roomId: matchPayments.matchRoomId })
    .from(matchPayments).where(eq(matchPayments.orderCode, order.orderCode));
  if (!candidate) throw new HTTPException(404, { message: "Payment not found" });
  return db.transaction(async (tx) => {
    const room = await lockRoom(tx, candidate.roomId);
    const now = new Date();
    const [payment] = await tx.select().from(matchPayments)
      .where(eq(matchPayments.orderCode, order.orderCode));
    if (!payment || payment.matchRoomId !== room.id || !order.paymentLinkId || !order.reference) {
      conflict("Payment does not match the order");
    }
    let providerLinkMatches = true;
    if (payment.checkoutUrl) {
      try {
        providerLinkMatches = new URL(payment.checkoutUrl).pathname.split("/").at(-1) === order.paymentLinkId;
      } catch {
        providerLinkMatches = false;
      }
    }
    const needsReview = payment.amount !== order.amount || order.currency !== "VND" ||
      !providerLinkMatches || [PAID, "REFUNDED"].includes(payment.status);
    const [event] = await tx.insert(matchPaymentWebhooks).values({
      paymentId: payment.id, eventKey: `${payment.id}:${order.reference}`,
      amount: order.amount, status: needsReview ? "NEEDS_RECONCILIATION" : "PROCESSED",
      processedAt: needsReview ? null : now,
    }).onConflictDoNothing({ target: matchPaymentWebhooks.eventKey }).returning();
    if (!event) return { received: true, duplicate: true };
    if (needsReview) {
      await log(tx, room.id, "PAYMENT_RECONCILIATION", null, `event=${event.id}, amount=${order.amount}`);
      const admins = await tx.select({ id: users.id }).from(users).where(eq(users.role, "ADMIN"));
      for (const admin of admins) {
        await notice(tx, admin.id, room.id, "PAYMENT_RECONCILIATION",
          `Giao dịch PayOS cần đối soát: ${event.id}.`, `match-payment:reconciliation:${event.id}:${admin.id}`, {
            category: "PAYMENT", entityType: "MATCH_PAYMENT_WEBHOOK", entityId: event.id,
            targetUrl: "/quan-tri/giao-dich-hoan-tien",
          });
      }
      return { received: true, needsReconciliation: true };
    }
    if (!["PENDING", "EXPIRED", "CANCELLED"].includes(payment.status)) conflict("Payment is not pending");
    await applyPaidPayment(tx, room, payment, now, "PAYOS");
    return { received: true, duplicate: false };
  });
}

export async function payWithWallet(db: Db, roomId: string, actorId: string, kind: string) {
  if (kind !== "DEPOSIT" && kind !== "SETTLEMENT") conflict("Unknown payment type");
  return db.transaction(async (tx) => {
    const room = await lockRoom(tx, roomId);
    const now = new Date();
    if (kind === "SETTLEMENT") {
      const [latest] = await tx.select().from(matchPayments).where(and(
        eq(matchPayments.matchRoomId, roomId), eq(matchPayments.kind, "SETTLEMENT")))
        .orderBy(sql`${matchPayments.createdAt} DESC`).limit(1);
      if (latest?.status === PAID) return { payment: latest };
      if (room.hostUserId !== actorId || room.status !== "PENDING_SETTLEMENT" ||
        !room.settlementDeadline || room.settlementDeadline <= now) conflict("Settlement is closed");
      let payment = latest?.status === "PENDING" ? latest : null;
      if (!payment) {
        const paid = await tx.select().from(matchPayments).where(and(
          eq(matchPayments.matchRoomId, roomId), eq(matchPayments.status, PAID)));
        const remaining = Math.max(0, courtPrice(room) - paid.reduce((sum, item) =>
          sum + item.amount - item.refundedAmount, 0));
        if (!remaining) conflict("Settlement is already complete");
        payment = await createPayment(tx, roomId, actorId, null, kind, remaining, room.settlementDeadline);
      }
      return completeWalletPayment(tx, room, payment, actorId, now);
    }
    const [participant] = await tx.select().from(matchParticipants).where(and(
      eq(matchParticipants.matchRoomId, roomId), eq(matchParticipants.userId, actorId)))
      .orderBy(sql`${matchParticipants.joinedAt} DESC`).limit(1);
    const payment = participant ? await paymentFor(tx, participant.id) : undefined;
    if (payment?.status === PAID) return { payment };
    if (!participant || participant.status !== HOLD || !participant.holdExpiresAt ||
      participant.holdExpiresAt <= now || ![DRAFT, OPEN].includes(room.status) ||
      room.cutoffAt <= now) conflict("Reservation expired");
    if (!payment || payment.status !== "PENDING") conflict("Payment is not pending");
    return completeWalletPayment(tx, room, payment, actorId, now);
  });
}

export async function processRoom(db: Db, roomId: string) {
  return db.transaction(async (tx) => {
    const room = await lockRoom(tx, roomId);
    const now = new Date();
    if (!room.depositAmount) return;
    if ([CANCELLED, "CONFIRMED"].includes(room.status)) return;
    await expireHolds(tx, room.id, now);
    const bookings = room.courtBookingId ?
      await tx.select().from(courtBookings).where(roomBookingsFilter(room.id, room.courtBookingId)) : [];
    const booking = bookings.find((item) => item.id === room.courtBookingId);
    const allBookingsApproved = bookings.every((item) =>
      item.status === "APPROVED" || item.status === "CONFIRMED");
    if (room.status === DRAFT) {
      const [host] = await tx.select().from(matchParticipants).where(and(
        eq(matchParticipants.matchRoomId, room.id), eq(matchParticipants.userId, room.hostUserId)));
      if (room.cutoffAt <= now || !host || host.status === "EXPIRED" ||
        (host.status === HOLD && host.holdExpiresAt && host.holdExpiresAt <= now)) {
        await cancelLocked(tx, room, "HOST_DEPOSIT_EXPIRED", null, now);
        return;
      }
    }
    if (room.status === "PENDING_SETTLEMENT") {
      if (room.settlementDeadline && room.settlementDeadline <= now) {
        await cancelLocked(tx, room, "SETTLEMENT_EXPIRED", null, now);
      }
      return;
    }
    if (room.status !== OPEN) return;
    if (booking?.status === "PENDING_APPROVAL" && room.cutoffAt > now) {
      const remaining = room.cutoffAt.getTime() - now.getTime();
      for (const [minutes, type] of [[30, "VENUE_REMINDER_30"], [10, "VENUE_REMINDER_10"]] as const) {
        if (remaining <= minutes * 60_000) {
          const [exists] = await tx.select({ id: notifications.id }).from(notifications)
            .where(and(eq(notifications.matchRoomId, room.id), eq(notifications.type, type))).limit(1);
          if (!exists) {
            const [venue] = await tx.select({ ownerId: venues.ownerUserId }).from(venues)
              .innerJoin(courts, eq(courts.venueId, venues.id))
              .innerJoin(courtSlots, eq(courtSlots.courtId, courts.id))
              .where(eq(courtSlots.id, booking.courtSlotId));
            if (venue) await notice(tx, venue.ownerId, room.id, type,
              `Vui lòng duyệt đặt sân trước hạn ${room.cutoffAt.toISOString()}.`,
              `match-booking:reminder:${room.id}:${type}`, {
                category: "BOOKING", entityType: "BOOKING", entityId: booking.id,
                targetUrl: `/doi-tac/chi-tiet-luot-dat?bookingId=${encodeURIComponent(booking.id)}`,
              });
          }
        }
      }
    }
    if (room.cutoffAt > now) return;
    const participants = await tx.select().from(matchParticipants).where(and(
      eq(matchParticipants.matchRoomId, room.id), eq(matchParticipants.status, PAID)));
    const payments = await tx.select().from(matchPayments).where(and(
      eq(matchPayments.matchRoomId, room.id), eq(matchPayments.status, PAID)));
    const total = payments.reduce((sum, item) => sum + item.amount - item.refundedAmount, 0);
    const decision = cutoffDecision({
      bookingStatus: bookings.length && !allBookingsApproved ? "PENDING_APPROVAL" : "APPROVED",
      paidPlayers: participants.length,
      minPlayers: room.minPlayers, confirmedFunds: total, courtPrice: courtPrice(room),
    });
    if (decision === "VENUE_NOT_APPROVED" || decision === "NOT_ENOUGH_PAID_PLAYERS") {
      await cancelLocked(tx, room, decision, null, now);
      return;
    }
    if (decision === "CONFIRMED") {
      await tx.update(matchRooms).set({ status: "CONFIRMED", closedAt: now })
        .where(eq(matchRooms.id, room.id));
      await confirmRoomBookings(tx, room);
      await notifyParticipants(tx, room.id, "MATCH_CONFIRMED",
        booking ? "Trận đã đủ tiền và được sân duyệt." : "Trận đã đủ tiền và được xác nhận.",
        `match:${room.id}:confirmed`);
      await log(tx, room.id, "MATCH_CONFIRMED", null, "Deposits cover court price");
      return;
    }
    if (!room.settlementTimeoutMinutes) conflict("Settlement duration snapshot missing");
    const settlementDeadline = new Date(room.cutoffAt.getTime() + room.settlementTimeoutMinutes * 60_000);
    if (settlementDeadline <= now) {
      await cancelLocked(tx, room, "SETTLEMENT_EXPIRED", null, now);
      return;
    }
    await tx.update(matchRooms).set({ status: "PENDING_SETTLEMENT", settlementDeadline, closedAt: now })
      .where(eq(matchRooms.id, room.id));
    await notice(tx, room.hostUserId, room.id, "SETTLEMENT_REQUIRED",
      `Cần thanh toán thêm ${courtPrice(room) - total} VND trước ${settlementDeadline.toISOString()}.`,
      `match:settlement-required:${room.id}`, {
        category: "PAYMENT", entityType: "MATCH", entityId: room.id,
        targetUrl: "/nguoi-choi/giao-dich-cua-toi",
      });
    await log(tx, room.id, "PENDING_SETTLEMENT", null, `remaining=${courtPrice(room) - total}`);
  });
}

function dueRoomsCondition(now: Date) {
  const nowIso = now.toISOString();
  const reminder30 = new Date(now.getTime() + 30 * 60_000).toISOString();
  const reminder10 = new Date(now.getTime() + 10 * 60_000).toISOString();
  return sql`
    r.status IN ('DRAFT', 'OPEN', 'PENDING_SETTLEMENT')
    AND r.deposit_amount IS NOT NULL
    AND r.deposit_amount <> 0
    AND (
      EXISTS (
        SELECT 1 FROM match_participants p
        WHERE p.match_room_id = r.id AND p.status = 'HOLD'
          AND p.hold_expires_at <= ${nowIso}::timestamptz
      )
      OR (
        r.status = 'DRAFT' AND (
          r.cutoff_at <= ${nowIso}::timestamptz
          OR NOT EXISTS (
            SELECT 1 FROM match_participants h
            WHERE h.match_room_id = r.id AND h.user_id = r.host_user_id
              AND h.status <> 'EXPIRED'
              AND (h.status <> 'HOLD' OR h.hold_expires_at IS NULL
                OR h.hold_expires_at > ${nowIso}::timestamptz)
          )
        )
      )
      OR (
        r.status = 'OPEN' AND (
          r.cutoff_at <= ${nowIso}::timestamptz
          OR (
            r.cutoff_at > ${nowIso}::timestamptz AND r.cutoff_at <= ${reminder30}::timestamptz
            AND r.court_booking_id IS NOT NULL
            AND EXISTS (
              SELECT 1 FROM court_bookings b
              WHERE b.id = r.court_booking_id AND b.status = 'PENDING_APPROVAL'
            )
            AND (
              (r.cutoff_at <= ${reminder10}::timestamptz AND NOT EXISTS (
                SELECT 1 FROM notifications n
                WHERE n.match_room_id = r.id AND n.type = 'VENUE_REMINDER_10'
              ))
              OR NOT EXISTS (
                SELECT 1 FROM notifications n
                WHERE n.match_room_id = r.id AND n.type = 'VENUE_REMINDER_30'
              )
            )
          )
        )
      )
      OR (r.status = 'PENDING_SETTLEMENT' AND r.settlement_deadline <= ${nowIso}::timestamptz)
    )
  `;
}

export async function hasDueRooms(databaseUrl: string, now = new Date()) {
  const statement = new PgDialect().sqlToQuery(sql`
    SELECT 1 FROM match_rooms r WHERE ${dueRoomsCondition(now)} LIMIT 1
  `);
  const rows = await neon(databaseUrl).query(statement.sql, statement.params);
  return rows.length > 0;
}

export async function processDueRooms(db: Db) {
  let cursor: string | undefined;
  let processed = 0;
  let failed = 0;
  while (true) {
    const now = new Date();
    const cursorCondition = cursor ? sql`AND r.id > ${cursor}` : sql``;
    const result = await db.execute(sql`
      SELECT r.id FROM match_rooms r
      WHERE ${dueRoomsCondition(now)}
        ${cursorCondition}
      ORDER BY r.id
      LIMIT 200
    `);
    const pending = result.rows as Array<{ id: string }>;
    for (const item of pending) {
      try {
        await processRoom(db, item.id);
      } catch (error) {
        failed++;
        console.error("Match lifecycle processing failed", item.id,
          error instanceof Error ? error.name : "UnknownError");
      }
    }
    processed += pending.length;
    if (pending.length < 200) break;
    cursor = pending.at(-1)!.id;
  }
  return { processed, failed };
}
import { isWithinVenueHours, slotWithinVenueHours } from "../../venue/courts/venue-hours.js";
