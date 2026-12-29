import { eq, sql } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import type { Db } from "../../db/client.js";
import { courtBookings, courts, courtSlots, sports, venues } from "../../db/schema/index.js";
import { isWithinVenueHours } from "../courts/venue-hours.js";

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
      paymentMethod: null, paymentStatus: "UNCOLLECTED",
    }).onConflictDoNothing().returning();
    if (!booking) throw new HTTPException(409, { message: "Court slot is already booked" });
    return {
      id: booking.id, courtSlotId, bookingType: booking.bookingType, status: booking.status,
      startsAt: slot.startsAt, endsAt: slot.endsAt, venueId: slot.venueId,
      venueName: slot.venueName, courtId: slot.courtId, courtName: slot.courtName,
      totalPrice: booking.totalPrice, paymentStatus: booking.paymentStatus,
      paymentMethod: booking.paymentMethod,
    };
  });
}
