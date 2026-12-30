import { and, asc, eq, gt, gte, ilike, inArray, isNull, lt, ne, or, sql } from "drizzle-orm";
import type { Db, Tx } from "../../../db/client.js";
import {
  adminAuditLog,
  courtBookings,
  courtSchedules,
  courtSlots,
  courts,
  matchRooms,
  reconciliationStatements,
  sports,
  users,
  venues,
} from "../../../db/schema/index.js";
import { createNotification, createNotifications } from "../../system/notifications/notifications.service.js";
import { isWithinVenueHours } from "./venue-hours.js";

export const venueFields = {
  id: venues.id, name: venues.name, address: venues.address,
  areaName: venues.areaName, city: venues.city,
  latitude: venues.latitude, longitude: venues.longitude,
  imageUrl: venues.imageUrl,
  status: venues.status, createdAt: venues.createdAt,
  openTime: venues.openTime, closeTime: venues.closeTime,
};

export const adminVenueFields = {
  ...venueFields,
  suspendedAt: venues.suspendedAt,
  suspensionReason: venues.suspensionReason,
  reviewedAt: venues.reviewedAt,
  reviewNote: venues.reviewNote,
};

async function notifyVenueReviewAdmins(tx: Tx, venue: { id: string; name: string }, eventKey: string) {
  const admins = await tx.select({ id: users.id }).from(users).where(eq(users.role, "ADMIN"));
  await createNotifications(tx, admins.map((admin) => ({
    userId: admin.id,
    type: "VENUE_REVIEW_REQUEST",
    category: "VENUE" as const,
    title: "Có cụm sân chờ xét duyệt",
    body: `${venue.name} cần được xét duyệt thông tin.`,
    entityType: "VENUE",
    entityId: venue.id,
    targetUrl: "/quan-tri/san-doi-tac",
    dedupeKey: `venue:review-request:${eventKey}:${admin.id}`,
  })));
}

export async function findOwnerProfile(db: Db, ownerUserId: string) {
  const [owner] = await db
    .select({
      id: users.id,
      email: users.email,
      username: users.username,
      phone: users.phone,
      displayName: users.displayName,
      bio: users.bio,
      role: users.role,
      status: users.status,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.id, ownerUserId))
    .limit(1);
  return owner;
}

export async function updateOwnerProfileById(
  db: Db,
  ownerUserId: string,
  values: { displayName?: string; phone?: string | null; bio?: string },
) {
  const [updated] = await db
    .update(users)
    .set({ ...values, updatedAt: new Date() })
    .where(eq(users.id, ownerUserId))
    .returning({
      id: users.id,
      email: users.email,
      username: users.username,
      phone: users.phone,
      displayName: users.displayName,
      bio: users.bio,
      role: users.role,
      status: users.status,
      createdAt: users.createdAt,
    });
  return updated;
}

export async function insertVenue(tx: Tx, ownerUserId: string, input: {
  name: string; address: string; areaName: string; city: string;
  latitude?: number; longitude?: number;
  openTime: string; closeTime: string;
  imageUrl?: string; imagePublicId?: string;
  courtCount?: number;
}) {
  const [venue] = await tx.insert(venues).values({
    name: input.name, address: input.address, areaName: input.areaName, city: input.city,
    latitude: input.latitude ?? null, longitude: input.longitude ?? null,
    imageUrl: input.imageUrl ?? null, imagePublicId: input.imagePublicId ?? null,
    openTime: input.openTime, closeTime: input.closeTime,
    ownerUserId, status: "ACTIVE", reviewedAt: new Date(), reviewNote: "Auto-approved on registration",
  }).returning(venueFields);
  if (venue) {
    await createNotification(tx, {
      userId: ownerUserId,
      type: "VENUE_CREATED",
      category: "VENUE",
      title: "Cụm sân đã được tạo",
      body: input.courtCount
        ? `Cụm sân ${venue.name} đã sẵn sàng hoạt động cùng ${input.courtCount} sân con.`
        : `Cụm sân ${venue.name} đã sẵn sàng hoạt động.`,
      entityType: "VENUE",
      entityId: venue.id,
      targetUrl: "/doi-tac/thong-tin-cum-san",
      dedupeKey: `venue:created:${venue.id}`,
    });
  }
  return venue;
}

export async function findVenuesForAdmin(db: Db, status: string, search = "") {
  const conditions = [];
  if (status !== "ALL") conditions.push(eq(venues.status, status));
  if (search) {
    const value = `%${search.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
    conditions.push(or(
      ilike(venues.name, value),
      ilike(venues.address, value),
      ilike(venues.areaName, value),
      ilike(users.email, value),
    )!);
  }
  return db.select({ ...adminVenueFields, ownerEmail: users.email }).from(venues)
    .innerJoin(users, eq(users.id, venues.ownerUserId))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(asc(venues.createdAt));
}

export async function decidePendingVenue(db: Db, venueId: string, status: "ACTIVE" | "INACTIVE",
  actorId?: string, reason?: string) {
  return db.transaction(async (tx) => {
    await tx.execute(sql`SELECT id FROM venues WHERE id = ${venueId} FOR UPDATE`);
    const [pending] = await tx.select({ id: venues.id, name: venues.name, ownerUserId: venues.ownerUserId })
      .from(venues).where(and(eq(venues.id, venueId), eq(venues.status, "PENDING_REVIEW")));
    if (!pending) return undefined;
    const reviewedAt = new Date();
    const [venue] = await tx.update(venues).set({
      status,
      suspendedAt: null,
      suspendedByUserId: null,
      suspensionReason: null,
      reviewedAt,
      reviewedByUserId: actorId ?? null,
      reviewNote: reason?.trim() || null,
    }).where(and(eq(venues.id, venueId), eq(venues.status, "PENDING_REVIEW")))
      .returning(adminVenueFields);
    if (venue && actorId) {
      await tx.insert(adminAuditLog).values({
        actorUserId: actorId,
        entityType: "venue",
        entityId: venueId,
        action: status === "ACTIVE" ? "VENUE_APPROVED" : "VENUE_REJECTED",
        note: reason?.trim() || null,
      });
    }
    if (venue) {
      const approved = status === "ACTIVE";
      await createNotification(tx, {
        userId: pending.ownerUserId,
        type: approved ? "VENUE_APPROVED" : "VENUE_REJECTED",
        category: "VENUE",
        title: approved ? "Cụm sân đã được duyệt" : "Cụm sân cần cập nhật",
        body: approved
          ? `Cụm sân ${pending.name} đã được duyệt và có thể hoạt động.`
          : `Cụm sân ${pending.name} chưa được duyệt.${reason?.trim() ? ` Lý do: ${reason.trim()}` : " Vui lòng xem lại thông tin và gửi lại."}`,
        entityType: "VENUE",
        entityId: pending.id,
        targetUrl: "/doi-tac/thong-tin-cum-san",
        dedupeKey: `venue:review:${pending.id}:${reviewedAt.toISOString()}`,
      });
    }
    return venue;
  });
}

export async function findVenueById(db: Db, venueId: string) {
  const [venue] = await db.select({ id: venues.id }).from(venues).where(eq(venues.id, venueId));
  return venue;
}

export async function findActiveSports(db: Db) {
  return db
    .select({ id: sports.id, code: sports.code, name: sports.name })
    .from(sports)
    .where(eq(sports.isActive, true))
    .orderBy(asc(sports.id));
}

export async function findOwnerVenues(db: Db, ownerUserId: string) {
  return db
    .select(venueFields)
    .from(venues)
    .where(eq(venues.ownerUserId, ownerUserId))
    .orderBy(asc(venues.createdAt));
}

export async function updateVenueById(
  db: Db,
  venueId: string,
  ownerUserId: string,
  values: Partial<typeof venues.$inferInsert>,
) {
  return db.transaction(async (tx) => {
    const conditions = [eq(venues.id, venueId), eq(venues.ownerUserId, ownerUserId)];
    if (values.openTime !== undefined || values.closeTime !== undefined) {
      conditions.push(sql`coalesce(${values.openTime ?? null}, ${venues.openTime}) <
        coalesce(${values.closeTime ?? null}, ${venues.closeTime})`);
    }
    const [venue] = await tx.update(venues).set(values)
      .where(and(...conditions)).returning(venueFields);
    if (venue) {
      await createNotification(tx, {
        userId: ownerUserId,
        type: "VENUE_UPDATED",
        category: "VENUE",
        title: "Đã lưu thay đổi cụm sân",
        body: `Thông tin cụm sân ${venue.name} đã được cập nhật thành công.`,
        entityType: "VENUE",
        entityId: venue.id,
        targetUrl: "/doi-tac/thong-tin-cum-san",
        dedupeKey: `venue:updated:${venue.id}:${crypto.randomUUID()}`,
      });
    }
    return venue;
  });
}

export async function updateVenueStatusById(
  db: Db,
  venueId: string,
  ownerUserId: string,
  status: "ACTIVE" | "CLOSED",
) {
  return db.transaction(async (tx) => {
    const [venue] = await tx.update(venues)
      .set({ status })
      .where(and(eq(venues.id, venueId), eq(venues.ownerUserId, ownerUserId)))
      .returning(venueFields);
    if (venue) {
      await createNotification(tx, {
        userId: ownerUserId,
        type: status === "CLOSED" ? "VENUE_CLOSED" : "VENUE_REOPENED",
        category: "VENUE",
        title: status === "CLOSED" ? "Cụm sân đã tạm đóng" : "Cụm sân đã mở cửa trở lại",
        body: status === "CLOSED"
          ? `Cụm sân ${venue.name} đã được tạm đóng.`
          : `Cụm sân ${venue.name} đã hoạt động trở lại.`,
        entityType: "VENUE",
        entityId: venue.id,
        targetUrl: "/doi-tac/thong-tin-cum-san",
        dedupeKey: `venue:status:${venue.id}:${status}:${crypto.randomUUID()}`,
      });
    }
    return venue;
  });
}

export async function findOwnerCourts(
  db: Db,
  ownerUserId: string,
  range?: { from?: Date; toExclusive?: Date },
) {
  const rows = await db.select({
    courtId: courts.id,
    courtName: courts.name,
    courtStatus: courts.status,
    surfaceType: courts.surfaceType,
    matchFormats: courts.matchFormats,
    venueId: venues.id,
    venueName: venues.name,
    venueAddress: venues.address,
    venueAreaName: venues.areaName,
    venueCity: venues.city,
    venueStatus: venues.status,
    venueOpenTime: venues.openTime,
    venueCloseTime: venues.closeTime,
    sportId: sports.id,
    sportCode: sports.code,
    sportName: sports.name,
    slotId: courtSlots.id,
    startsAt: courtSlots.startsAt,
    endsAt: courtSlots.endsAt,
    price: courtSlots.price,
    lockedAt: courtSlots.lockedAt,
    lockReason: courtSlots.lockReason,
    bookingId: courtBookings.id,
    bookingStatus: courtBookings.status,
    matchRoomId: matchRooms.id,
    matchRoomStatus: matchRooms.status,
  }).from(courts)
    .innerJoin(venues, eq(courts.venueId, venues.id))
    .innerJoin(sports, eq(courts.sportId, sports.id))
    .leftJoin(courtSlots, and(
      eq(courtSlots.courtId, courts.id),
      ...(range?.from ? [gte(courtSlots.startsAt, range.from)] : []),
      ...(range?.toExclusive ? [lt(courtSlots.startsAt, range.toExclusive)] : []),
    ))
    .leftJoin(courtBookings, and(
      eq(courtBookings.courtSlotId, courtSlots.id),
      ne(courtBookings.status, "CANCELLED"),
      ne(courtBookings.status, "REJECTED"),
      ne(courtBookings.status, "EXPIRED"),
    ))
    .leftJoin(matchRooms, eq(matchRooms.courtBookingId, courtBookings.id))
    .where(eq(venues.ownerUserId, ownerUserId))
    .orderBy(asc(courts.name), asc(courtSlots.startsAt));

  const byCourt = new Map<string, {
    id: string; name: string; status: string; surfaceType: string | null; matchFormats: string[];
    venue: { id: string; name: string; address: string; areaName: string; city: string; status: string; openTime: string; closeTime: string };
    sport: { id: number; code: string; name: string };
    slots: Array<Record<string, unknown>>;
  }>();
  const slotIdsByCourt = new Map<string, Set<string>>();
  for (const row of rows) {
    let court = byCourt.get(row.courtId);
    if (!court) {
      court = {
        id: row.courtId,
        name: row.courtName,
        status: row.courtStatus,
        surfaceType: row.surfaceType,
        matchFormats: row.matchFormats,
        venue: {
          id: row.venueId,
          name: row.venueName,
          address: row.venueAddress,
          areaName: row.venueAreaName,
          city: row.venueCity,
          status: row.venueStatus,
          openTime: row.venueOpenTime,
          closeTime: row.venueCloseTime,
        },
        sport: { id: row.sportId, code: row.sportCode, name: row.sportName },
        slots: [],
      };
      byCourt.set(row.courtId, court);
    }
    if (row.slotId) {
      let slotIds = slotIdsByCourt.get(row.courtId);
      if (!slotIds) {
        slotIds = new Set();
        slotIdsByCourt.set(row.courtId, slotIds);
      }
      if (slotIds.has(row.slotId)) continue;
      slotIds.add(row.slotId);
      court.slots.push({
        id: row.slotId,
        startsAt: row.startsAt,
        endsAt: row.endsAt,
        price: row.price,
        lockedAt: row.lockedAt,
        lockReason: row.lockReason,
        booking: row.bookingId ? {
          id: row.bookingId,
          status: row.bookingStatus,
          matchRoom: row.matchRoomId ? { id: row.matchRoomId, status: row.matchRoomStatus } : null,
        } : null,
        availability: row.bookingId ? "BOOKED" : row.lockedAt ||
          !isWithinVenueHours(row.startsAt!, row.endsAt!, court.venue) ? "LOCKED" : "AVAILABLE",
        outsideOpeningHours: !isWithinVenueHours(row.startsAt!, row.endsAt!, court.venue),
      });
    }
  }
  return [...byCourt.values()];
}

export async function findOwnedVenue(db: Db | Tx, venueId: string, ownerUserId: string) {
  const [venue] = await db.select({
    id: venues.id, name: venues.name, address: venues.address,
    areaName: venues.areaName, city: venues.city,
    latitude: venues.latitude, longitude: venues.longitude,
    imageUrl: venues.imageUrl, imagePublicId: venues.imagePublicId,
    status: venues.status, suspendedAt: venues.suspendedAt,
    createdAt: venues.createdAt,
    openTime: venues.openTime, closeTime: venues.closeTime,
  }).from(venues)
    .where(and(eq(venues.id, venueId), eq(venues.ownerUserId, ownerUserId))).limit(1);
  return venue;
}

export async function findActiveSport(db: Db | Tx, sportId: number) {
  const [sport] = await db.select({ id: sports.id, code: sports.code, name: sports.name }).from(sports)
    .where(and(eq(sports.id, sportId), eq(sports.isActive, true))).limit(1);
  return sport;
}

export async function insertCourt(db: Db | Tx, values: typeof courts.$inferInsert) {
  const [court] = await db.insert(courts).values(values).returning();
  return court;
}

export async function updateCourtById(
  db: Db | Tx,
  courtId: string,
  values: Partial<typeof courts.$inferInsert>,
) {
  const [court] = await db
    .update(courts)
    .set(values)
    .where(eq(courts.id, courtId))
    .returning();
  return court;
}

export async function findOwnedCourt(db: Db | Tx, courtId: string, ownerUserId: string) {
  const [court] = await db.select({ id: courts.id, name: courts.name, venueName: venues.name,
    sportId: courts.sportId, matchFormats: courts.matchFormats,
    openTime: venues.openTime, closeTime: venues.closeTime }).from(courts)
    .innerJoin(venues, eq(courts.venueId, venues.id))
    .where(and(eq(courts.id, courtId), eq(venues.ownerUserId, ownerUserId))).limit(1);
  return court;
}

export async function hasOverlappingSlot(
  db: Db,
  courtId: string,
  startsAt: Date,
  endsAt: Date,
  excludeSlotId?: string,
) {
  const conditions = [
    eq(courtSlots.courtId, courtId),
    lt(courtSlots.startsAt, endsAt),
    gt(courtSlots.endsAt, startsAt),
  ];
  if (excludeSlotId) conditions.push(ne(courtSlots.id, excludeSlotId));
  const [slot] = await db.select({ id: courtSlots.id }).from(courtSlots)
    .where(and(...conditions))
    .limit(1);
  return Boolean(slot);
}

export async function findCourtSchedule(db: Db | Tx, courtId: string) {
  const [schedule] = await db.select().from(courtSchedules)
    .where(eq(courtSchedules.courtId, courtId));
  return schedule ?? null;
}

export async function saveCourtSchedule(db: Db | Tx, courtId: string, input: {
  enabled: boolean; days: typeof courtSchedules.$inferInsert.days; closedDates: string[];
}) {
  const [schedule] = await db.insert(courtSchedules).values({ courtId, ...input })
    .onConflictDoUpdate({
      target: courtSchedules.courtId,
      set: { ...input, updatedAt: sql`now()` },
    }).returning();
  return schedule;
}

export async function lockOwnedActiveCourt(db: Tx, courtId: string, ownerUserId: string,
  requireActive = true) {
  const [court] = await db.select({ id: courts.id, openTime: venues.openTime, closeTime: venues.closeTime }).from(courts)
    .innerJoin(venues, eq(courts.venueId, venues.id))
    .where(and(eq(courts.id, courtId), eq(venues.ownerUserId, ownerUserId),
      ...(requireActive
        ? [eq(courts.status, "ACTIVE"), inArray(venues.status, ["ACTIVE", "PENDING_REVIEW"]), isNull(venues.suspendedAt)]
        : [])))
    .for("update", { of: courts });
  return court;
}

export async function findScheduledActiveCourts(db: Db) {
  return db.select({ id: courts.id }).from(courts)
    .innerJoin(venues, eq(courts.venueId, venues.id))
    .innerJoin(courtSchedules, eq(courtSchedules.courtId, courts.id))
    .where(and(
      eq(courts.status, "ACTIVE"),
      eq(venues.status, "ACTIVE"),
      eq(courtSchedules.enabled, true),
    ))
    .orderBy(asc(courts.id));
}

export async function lockActiveScheduledCourt(db: Tx, courtId: string) {
  const [court] = await db.select({ id: courts.id, openTime: venues.openTime, closeTime: venues.closeTime }).from(courts)
    .innerJoin(venues, eq(courts.venueId, venues.id))
    .innerJoin(courtSchedules, eq(courtSchedules.courtId, courts.id))
    .where(and(
      eq(courts.id, courtId),
      eq(courts.status, "ACTIVE"),
      eq(venues.status, "ACTIVE"),
      eq(courtSchedules.enabled, true),
    ))
    .for("update", { of: courts });
  return court;
}

export async function findCourtSlotsInRange(
  db: Db | Tx,
  courtId: string,
  rangeStart: Date,
  rangeEnd: Date,
) {
  return db
    .select({
      id: courtSlots.id,
      startsAt: courtSlots.startsAt,
      endsAt: courtSlots.endsAt,
    })
    .from(courtSlots)
    .where(and(
      eq(courtSlots.courtId, courtId),
      lt(courtSlots.startsAt, rangeEnd),
      gt(courtSlots.endsAt, rangeStart),
    ));
}

export async function insertCourtSlots(db: Db | Tx, values: Array<typeof courtSlots.$inferInsert>) {
  return db.insert(courtSlots).values(values).returning();
}

export async function findOwnedSlot(db: Db, courtId: string, slotId: string, ownerUserId: string) {
  const [slot] = await db
    .select({
      id: courtSlots.id,
      courtId: courtSlots.courtId,
      startsAt: courtSlots.startsAt,
      endsAt: courtSlots.endsAt,
      price: courtSlots.price,
      lockedAt: courtSlots.lockedAt,
      lockReason: courtSlots.lockReason,
    })
    .from(courtSlots)
    .innerJoin(courts, eq(courtSlots.courtId, courts.id))
    .innerJoin(venues, eq(courts.venueId, venues.id))
    .where(and(
      eq(courtSlots.id, slotId),
      eq(courtSlots.courtId, courtId),
      eq(venues.ownerUserId, ownerUserId),
    ))
    .limit(1);
  return slot;
}

export async function hasAnyBookingForSlot(db: Db, slotId: string) {
  const [booking] = await db
    .select({ id: courtBookings.id })
    .from(courtBookings)
    .where(eq(courtBookings.courtSlotId, slotId))
    .limit(1);
  return Boolean(booking);
}

export async function hasActiveBookingForSlot(db: Db, slotId: string) {
  const [booking] = await db
    .select({ id: courtBookings.id })
    .from(courtBookings)
    .where(and(
      eq(courtBookings.courtSlotId, slotId),
      inArray(courtBookings.status, ["PENDING_APPROVAL", "APPROVED", "CONFIRMED"]),
    ))
    .limit(1);
  return Boolean(booking);
}

export async function updateCourtSlotById(
  db: Db,
  slotId: string,
  values: Partial<typeof courtSlots.$inferInsert>,
) {
  const [slot] = await db
    .update(courtSlots)
    .set(values)
    .where(eq(courtSlots.id, slotId))
    .returning();
  return slot;
}

export async function deleteCourtSlotById(db: Db, slotId: string) {
  const [deleted] = await db
    .delete(courtSlots)
    .where(eq(courtSlots.id, slotId))
    .returning({ id: courtSlots.id });
  return deleted;
}

export async function findUnbookedSlotsForPricing(
  db: Db,
  courtId: string,
  fromStart?: Date,
  toEnd?: Date,
) {
  const conditions = [eq(courtSlots.courtId, courtId), isNull(courtSlots.lockedAt)];
  if (fromStart) conditions.push(gte(courtSlots.startsAt, fromStart));
  if (toEnd) conditions.push(lt(courtSlots.startsAt, toEnd));

  const rows = await db
    .select({
      id: courtSlots.id,
      startsAt: courtSlots.startsAt,
      endsAt: courtSlots.endsAt,
      activeBookingId: courtBookings.id,
    })
    .from(courtSlots)
    .leftJoin(
      courtBookings,
      and(
        eq(courtBookings.courtSlotId, courtSlots.id),
        inArray(courtBookings.status, ["PENDING_APPROVAL", "APPROVED", "CONFIRMED"]),
      ),
    )
    .where(and(...conditions));

  return rows.filter((r) => !r.activeBookingId);
}

export async function updateSlotsPriceByIds(db: Db, slotIds: string[], price: string) {
  if (slotIds.length === 0) return [];
  return db
    .update(courtSlots)
    .set({ price })
    .where(inArray(courtSlots.id, slotIds))
    .returning({ id: courtSlots.id, price: courtSlots.price });
}

export async function hasAnyBookingForCourt(db: Db | Tx, courtId: string) {
  const [booking] = await db
    .select({ id: courtBookings.id })
    .from(courtBookings)
    .innerJoin(courtSlots, eq(courtBookings.courtSlotId, courtSlots.id))
    .where(eq(courtSlots.courtId, courtId))
    .limit(1);
  return Boolean(booking);
}

export async function deleteCourtCascade(tx: Tx, courtId: string) {
  await tx.delete(courtSchedules).where(eq(courtSchedules.courtId, courtId));
  await tx.delete(courtSlots).where(eq(courtSlots.courtId, courtId));
  const [deleted] = await tx
    .delete(courts)
    .where(eq(courts.id, courtId))
    .returning({ id: courts.id, name: courts.name });
  return deleted;
}

export async function hasAnyBookingForVenue(db: Db | Tx, venueId: string) {
  const [booking] = await db
    .select({ id: courtBookings.id })
    .from(courtBookings)
    .innerJoin(courtSlots, eq(courtBookings.courtSlotId, courtSlots.id))
    .innerJoin(courts, eq(courtSlots.courtId, courts.id))
    .where(eq(courts.venueId, venueId))
    .limit(1);
  return Boolean(booking);
}

export async function hasAnyReconciliationForVenue(db: Db | Tx, venueId: string) {
  const [statement] = await db
    .select({ id: reconciliationStatements.id })
    .from(reconciliationStatements)
    .where(eq(reconciliationStatements.venueId, venueId))
    .limit(1);
  return Boolean(statement);
}

export async function deleteVenueCascade(tx: Tx, venueId: string, ownerUserId: string) {
  const venueCourts = await tx
    .select({ id: courts.id })
    .from(courts)
    .where(eq(courts.venueId, venueId));
  const courtIds = venueCourts.map((c) => c.id);
  if (courtIds.length > 0) {
    await tx.delete(courtSchedules).where(inArray(courtSchedules.courtId, courtIds));
    await tx.delete(courtSlots).where(inArray(courtSlots.courtId, courtIds));
    await tx.delete(courts).where(eq(courts.venueId, venueId));
  }
  const [deleted] = await tx
    .delete(venues)
    .where(and(eq(venues.id, venueId), eq(venues.ownerUserId, ownerUserId)))
    .returning({ id: venues.id, name: venues.name });
  return deleted;
}
