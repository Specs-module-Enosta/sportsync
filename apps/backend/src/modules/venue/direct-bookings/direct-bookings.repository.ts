import { eq, sql } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import type { Db } from "../../../db/client.js";
import { bookingManualEvents, courtBookings, courts, courtSlots, sports, venues } from "../../../db/schema/index.js";
import { isWithinVenueHours } from "../courts/venue-hours.js";
import { createNotification } from "../../system/notifications/notifications.service.js";
import { creditWallet, debitWallet } from "../../player/wallets/wallets.repository.js";

const PLAYER_FULL_REFUND_WINDOW_MS = 30 * 60 * 1000;

export async function insertDirectBooking(db: Db, actorId: string, courtSlotId: string) {
  return db.transaction(async (tx) => {
    // Serialize contenders and slot edits; the partial unique index remains the final
    // guard against all active MATCH, GUEST and DIRECT bookings on this slot.
    await tx.execute(sql`SELECT id FROM court_slots WHERE id = ${courtSlotId} FOR UPDATE`);
    await tx.execute(sql`SELECT v.id FROM venues v
      JOIN courts c ON c.venue_id = v.id JOIN court_slots s ON s.court_id = c.id
      WHERE s.id = ${courtSlotId} FOR SHARE OF v`);
    const [slot] = await tx.select({
      id: courtSlots.id, startsAt: courtSlots.startsAt, endsAt: courtSlots.endsAt,
      price: courtSlots.price, lockedAt: courtSlots.lockedAt,
      courtId: courts.id, courtName: courts.name,
      courtStatus: courts.status, venueId: venues.id, venueName: venues.name,
      ownerUserId: venues.ownerUserId,
      venueStatus: venues.status, sportActive: sports.isActive, sportCode: sports.code,
      openTime: venues.openTime, closeTime: venues.closeTime,
    }).from(courtSlots)
      .innerJoin(courts, eq(courts.id, courtSlots.courtId))
      .innerJoin(venues, eq(venues.id, courts.venueId))
      .innerJoin(sports, eq(sports.id, courts.sportId))
      .where(eq(courtSlots.id, courtSlotId));
    if (!slot) throw new HTTPException(404, { message: "Court slot not found" });
    if (slot.venueStatus !== "ACTIVE" || slot.courtStatus !== "ACTIVE" || slot.lockedAt ||
      !slot.sportActive || !["BADMINTON", "PICKLEBALL", "FOOTBALL"].includes(slot.sportCode) ||
       slot.startsAt <= new Date() || !isWithinVenueHours(slot.startsAt, slot.endsAt, slot)) {
      throw new HTTPException(409, { message: "Court slot is not available" });
    }
    const price = Number(slot.price);
    if (!Number.isSafeInteger(price) || price <= 0 || price > 9_999_999_999) {
      throw new HTTPException(409, { message: "Court slot price is invalid" });
    }
    const [booking] = await tx.insert(courtBookings).values({
      courtSlotId, bookedByUserId: actorId, bookingType: "DIRECT",
      status: "CONFIRMED", totalPrice: slot.price, depositAmount: "0",
      paymentMethod: "WALLET", paymentStatus: "COLLECTED",
    }).onConflictDoNothing().returning();
    if (!booking) throw new HTTPException(409, { message: "Court slot is already booked" });
    let wallet: { walletId: string; balance: number };
    try {
      wallet = await debitWallet(tx, {
        userId: actorId, amount: price, transactionType: "BOOKING_PAYMENT",
        description: `Dat san ${slot.venueName} - ${slot.courtName}`.slice(0, 255),
        courtBookingId: booking.id,
      });
    } catch (cause) {
      if (cause instanceof HTTPException && cause.message === "Insufficient wallet balance") {
        throw new HTTPException(402, { message: "Insufficient wallet balance" });
      }
      throw cause;
    }
    await createNotification(tx, {
      userId: actorId,
      type: "BOOKING_CONFIRMED",
      category: "BOOKING",
      title: "Đặt sân thành công",
      body: `Lượt đặt tại ${slot.venueName} đã được xác nhận và thanh toán bằng ví SportSync.`,
      entityType: "BOOKING",
      entityId: booking.id,
      courtBookingId: booking.id,
      targetUrl: `/nguoi-choi/trang-thai-dat-san?bookingId=${encodeURIComponent(booking.id)}`,
      dedupeKey: `booking:direct:${booking.id}:player`,
    });
    if (slot.ownerUserId !== actorId) {
      await createNotification(tx, {
        userId: slot.ownerUserId,
        type: "BOOKING_CONFIRMED",
        category: "BOOKING",
        title: "Có lượt đặt sân mới",
        body: `Lượt đặt tại ${slot.venueName} đã được xác nhận và thanh toán bằng ví SportSync.`,
        entityType: "BOOKING",
        entityId: booking.id,
        courtBookingId: booking.id,
        targetUrl: `/doi-tac/chi-tiet-luot-dat?bookingId=${encodeURIComponent(booking.id)}`,
        dedupeKey: `booking:direct:${booking.id}:owner`,
      });
    }
    return {
      id: booking.id, courtSlotId, bookingType: booking.bookingType, status: booking.status,
      startsAt: slot.startsAt, endsAt: slot.endsAt, venueId: slot.venueId,
      venueName: slot.venueName, courtId: slot.courtId, courtName: slot.courtName,
      totalPrice: booking.totalPrice, paymentStatus: booking.paymentStatus,
      paymentMethod: booking.paymentMethod, walletBalance: wallet.balance,
    };
  });
}

export async function cancelDirectBookingByPlayer(
  db: Db,
  actorId: string,
  bookingId: string,
  reason?: string,
  now = new Date(),
) {
  return db.transaction(async (tx) => {
    const [booking] = await tx.select({
      id: courtBookings.id,
      bookingType: courtBookings.bookingType,
      status: courtBookings.status,
      totalPrice: courtBookings.totalPrice,
      paymentMethod: courtBookings.paymentMethod,
      paymentStatus: courtBookings.paymentStatus,
      bookedByUserId: courtBookings.bookedByUserId,
      startsAt: courtSlots.startsAt,
      endsAt: courtSlots.endsAt,
      venueId: venues.id,
      venueName: venues.name,
      courtName: courts.name,
      ownerUserId: venues.ownerUserId,
    }).from(courtBookings)
      .innerJoin(courtSlots, eq(courtSlots.id, courtBookings.courtSlotId))
      .innerJoin(courts, eq(courts.id, courtSlots.courtId))
      .innerJoin(venues, eq(venues.id, courts.venueId))
      .where(eq(courtBookings.id, bookingId))
      .for("update", { of: courtBookings });

    if (!booking || booking.bookedByUserId !== actorId) {
      throw new HTTPException(404, { message: "Booking not found" });
    }
    if (booking.bookingType !== "DIRECT") {
      throw new HTTPException(409, { message: "Only direct bookings can be cancelled here" });
    }
    if (booking.status !== "CONFIRMED") {
      throw new HTTPException(409, { message: "Booking is already cancelled or not active" });
    }
    const msBeforeStart = booking.startsAt.getTime() - now.getTime();
    if (msBeforeStart <= 0) {
      throw new HTTPException(409, { message: "Đã đến hoặc quá giờ chơi, không thể tự hủy sân" });
    }

    const totalPrice = Number(booking.totalPrice);
    const walletPaid = booking.paymentStatus === "COLLECTED" && booking.paymentMethod === "WALLET";
    const refundPercent = msBeforeStart >= PLAYER_FULL_REFUND_WINDOW_MS ? 100 : 80;
    const refundAmount = walletPaid && Number.isFinite(totalPrice) && totalPrice > 0
      ? Math.round((totalPrice * refundPercent) / 100)
      : 0;
    const note = reason?.trim() || "Người chơi tự hủy sân";

    let walletBalance: number | null = null;
    if (refundAmount > 0) {
      const credited = await creditWallet(tx, {
        userId: actorId,
        amount: refundAmount,
        transactionType: "BOOKING_REFUND",
        description: `Hoan ${refundPercent}% tien san ${booking.venueName} - ${booking.courtName}`.slice(0, 255),
        courtBookingId: bookingId,
      });
      walletBalance = credited.balance;
      await tx.insert(bookingManualEvents).values({
        bookingId,
        actorUserId: actorId,
        action: "REFUND_RECORDED",
        paymentMethod: "WALLET",
        amount: refundAmount.toFixed(2),
        reference: "WALLET",
        note: refundPercent === 100
          ? "Hoàn 100% vào ví SportSync (hủy trước 30 phút)"
          : "Hoàn 80% vào ví SportSync (hủy trong vòng 30 phút trước giờ chơi)",
      });
    }

    const [updated] = await tx.update(courtBookings)
      .set({ status: "CANCELLED" })
      .where(eq(courtBookings.id, bookingId))
      .returning();
    if (!updated) {
      throw new HTTPException(409, { message: "Booking is not active" });
    }

    await tx.insert(bookingManualEvents).values({
      bookingId,
      actorUserId: actorId,
      action: "CANCELLED",
      note,
    });

    await createNotification(tx, {
      userId: actorId,
      courtBookingId: bookingId,
      type: "BOOKING_CANCELLED",
      category: "BOOKING",
      title: "Đã hủy đặt sân",
      body: refundAmount > 0
        ? `Bạn đã hủy lượt đặt tại ${booking.venueName}. Đã hoàn ${refundPercent}% (${refundAmount.toLocaleString("vi-VN")}đ) vào ví SportSync.`
        : `Bạn đã hủy lượt đặt tại ${booking.venueName}.`,
      entityType: "BOOKING",
      entityId: bookingId,
      targetUrl: `/nguoi-choi/trang-thai-dat-san?bookingId=${encodeURIComponent(bookingId)}`,
      dedupeKey: `booking:player-cancelled:${bookingId}:player`,
    });

    if (booking.ownerUserId !== actorId) {
      await createNotification(tx, {
        userId: booking.ownerUserId,
        courtBookingId: bookingId,
        type: "BOOKING_CANCELLED",
        category: "BOOKING",
        title: "Người chơi đã hủy đặt sân",
        body: `Người chơi đã hủy lượt đặt tại ${booking.venueName} (${booking.courtName}): ${note}. Khung giờ đã mở trống trở lại.`,
        entityType: "BOOKING",
        entityId: bookingId,
        targetUrl: `/doi-tac/chi-tiet-luot-dat?bookingId=${encodeURIComponent(bookingId)}`,
        dedupeKey: `booking:player-cancelled:${bookingId}:owner`,
      });
    }

    return {
      booking: {
        id: booking.id,
        status: updated.status,
        startsAt: booking.startsAt,
        endsAt: booking.endsAt,
        venueId: booking.venueId,
        venueName: booking.venueName,
        courtName: booking.courtName,
        totalPrice: booking.totalPrice,
      },
      refundPercent: refundAmount > 0 ? refundPercent : 0,
      refundAmount,
      walletBalance,
    };
  });
}
