import { eq, sql } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import type { Db } from "../../../db/client.js";
import { courtBookings, courts, courtSlots, sports, venues } from "../../../db/schema/index.js";
import { isWithinVenueHours } from "../courts/venue-hours.js";
import { createNotification } from "../../system/notifications/notifications.service.js";
import { debitWallet } from "../../player/wallets/wallets.repository.js";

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
