import { HTTPException } from "hono/http-exception";
import type { z } from "zod";
import { withDb, type Db, type Tx } from "../../../db/client.js";
import { geocodeAddress } from "../../../geocoding.js";
import { createNotification } from "../../system/notifications/notifications.service.js";
import { courtScheduleSchema, courtSlotLockSchema } from "./courts.schema.js";
import { areMatchFormatsValid } from "./match-formats.js";
import { isWithinVenueHours, timeToMinutes } from "./venue-hours.js";
import {
  deleteCourtCascade,
  deleteCourtSlotById,
  deleteVenueCascade,
  findCourtSchedule,
  findActiveSport,
  findActiveSports,
  findCourtSlotsInRange,
  findOwnedCourt,
  findOwnedSlot,
  findOwnedVenue,
  findOwnerCourts,
  findOwnerProfile,
  findOwnerVenues,
  findScheduledActiveCourts,
  insertVenue,
  lockActiveScheduledCourt,
  lockOwnedActiveCourt,
  saveCourtSchedule,
  findUnbookedSlotsForPricing,
  hasActiveBookingForSlot,
  hasAnyBookingForCourt,
  hasAnyBookingForSlot,
  hasAnyBookingForVenue,
  hasAnyReconciliationForVenue,
  hasOverlappingSlot,
  insertCourt,
  insertCourtSlots,
  updateCourtById,
  updateCourtSlotById,
  updateOwnerProfileById,
  updateSlotsPriceByIds,
  updateVenueById,
  updateVenueStatusById,
} from "./courts.repository.js";
import type {
  autoGenerateWeekSlotsSchema,
  batchUpdatePricingSchema,
  createCourtSchema,
  createCourtSlotsSchema,
  updateCourtSchema,
  updateCourtSlotSchema,
  updateOwnerProfileSchema,
  updateVenueSchema,
  updateVenueStatusSchema,
  createVenueSchema,
} from "./courts.schema.js";

type UpdateVenueInput = z.infer<typeof updateVenueSchema>;
type UpdateVenueStatusInput = z.infer<typeof updateVenueStatusSchema>;
type CreateVenueInput = z.infer<typeof createVenueSchema>;
type CreateCourtInput = z.infer<typeof createCourtSchema>;
type UpdateOwnerProfileInput = z.infer<typeof updateOwnerProfileSchema>;
type CourtSlotLockInput = z.infer<typeof courtSlotLockSchema>;

export async function getOwnerProfile(db: Db, ownerUserId: string) {
  const owner = await findOwnerProfile(db, ownerUserId);
  if (!owner) throw new HTTPException(404, { message: "Owner not found" });
  return owner;
}

export async function updateOwnerProfile(
  db: Db,
  ownerUserId: string,
  input: UpdateOwnerProfileInput,
) {
  try {
    const updated = await updateOwnerProfileById(db, ownerUserId, {
      ...(input.displayName !== undefined ? { displayName: input.displayName } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.bio !== undefined ? { bio: input.bio } : {}),
    });
    if (!updated) throw new HTTPException(404, { message: "Owner not found" });
    return updated;
  } catch (error) {
    if (error instanceof HTTPException) throw error;
    const code = (error as { code?: string; cause?: { code?: string } })?.code ??
      (error as { cause?: { code?: string } })?.cause?.code;
    if (code === "23505") {
      throw new HTTPException(409, { message: "Số điện thoại này đã được sử dụng bởi tài khoản khác" });
    }
    throw error;
  }
}
type UpdateCourtInput = z.infer<typeof updateCourtSchema>;
type CreateSlotsInput = z.infer<typeof createCourtSlotsSchema>;
type UpdateSlotInput = z.infer<typeof updateCourtSlotSchema>;
type BatchPricingInput = z.infer<typeof batchUpdatePricingSchema>;
type AutoGenerateWeekInput = z.infer<typeof autoGenerateWeekSlotsSchema>;
type ScheduleInput = z.infer<typeof courtScheduleSchema>;

function vietnamDateString(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(date);
}

function addDaysToDateStr(dateStr: string, offsetDays: number): string {
  const base = new Date(`${dateStr}T00:00:00+07:00`);
  const next = new Date(base.getTime() + offsetDays * 24 * 60 * 60 * 1000);
  return vietnamDateString(next);
}

function hhmmToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

function minutesToHhmm(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function vietnamHour(date: Date): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    hour12: false,
    timeZone: "Asia/Ho_Chi_Minh",
  }).formatToParts(date);
  const hourStr = parts.find((p) => p.type === "hour")?.value ?? "0";
  return Number(hourStr);
}

export function listActiveSports(db: Db) {
  return findActiveSports(db);
}

export function listOwnerVenues(db: Db, ownerUserId: string) {
  return findOwnerVenues(db, ownerUserId);
}

function venueAddressLine(input: { address: string; areaName: string; city: string }) {
  return [input.address, input.areaName, input.city, "Vietnam"]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(", ");
}

export async function createVenue(
  db: Db,
  ownerUserId: string,
  input: CreateVenueInput,
  image?: { imageUrl: string; imagePublicId: string },
) {
  const coordinates = input.latitude !== undefined && input.longitude !== undefined
    ? { latitude: input.latitude, longitude: input.longitude }
    : await geocodeAddress(venueAddressLine(input));
  return db.transaction(async (tx) => {
    const initialCourts = [];
    for (const group of input.courts ?? []) {
      const sport = await findActiveSport(tx, group.sportId);
      if (!sport || (group.matchFormats?.length && !areMatchFormatsValid(sport.code, group.matchFormats))) {
        throw new HTTPException(400, { message: "Môn thể thao hoặc loại đấu không hợp lệ." });
      }
      initialCourts.push({ ...group, sport });
    }
    const venue = await insertVenue(tx, ownerUserId, {
      name: input.name,
      address: input.address,
      areaName: input.areaName,
      city: input.city,
      openTime: input.openTime,
      closeTime: input.closeTime,
      ...image,
      courtCount: initialCourts.reduce((total, group) => total + group.count, 0),
      ...(coordinates ?? {}),
    });
    if (!venue) throw new HTTPException(500, { message: "Không thể đăng ký cụm sân." });
    for (const group of initialCourts) {
      for (let index = 1; index <= group.count; index++) {
        await insertCourt(tx, { venueId: venue.id, sportId: group.sportId, name: `${group.sport.name} ${index}`,
          matchFormats: group.matchFormats ?? [], status: "ACTIVE" });
      }
    }
    return venue;
  });
}

export async function updateVenue(
  db: Db,
  ownerUserId: string,
  venueId: string,
  input: UpdateVenueInput | { imageUrl: string; imagePublicId: string },
) {
  const venue = await findOwnedVenue(db, venueId, ownerUserId);
  if (!venue) {
    throw new HTTPException(404, { message: "Venue not found" });
  }
  const previousImagePublicId = "imageUrl" in input ? venue.imagePublicId : null;
  if ("imageUrl" in input) {
    const updated = await updateVenueById(db, venueId, ownerUserId, input);
    if (!updated) throw new HTTPException(404, { message: "Venue not found" });
    return { ...updated, previousImagePublicId };
  }
  if ((input.closeTime ?? venue.closeTime) <= (input.openTime ?? venue.openTime)) {
    throw new HTTPException(400, { message: "Giờ đóng cửa phải sau giờ mở cửa." });
  }
  const addressChanged = input.address !== undefined ||
    input.areaName !== undefined || input.city !== undefined;
  let coordinates: { latitude: number | null; longitude: number | null } | null = null;
  if (input.latitude !== undefined && input.longitude !== undefined) {
    coordinates = { latitude: input.latitude, longitude: input.longitude };
  } else if (addressChanged) {
    // A moved venue keeps no stale pin: try the new address, otherwise clear coordinates for later geocoding.
    coordinates = await geocodeAddress(venueAddressLine({
      address: input.address ?? venue.address,
      areaName: input.areaName ?? venue.areaName,
      city: input.city ?? venue.city,
    })) ?? { latitude: null, longitude: null };
  }
  const updated = await updateVenueById(db, venueId, ownerUserId, {
    ...(input.name !== undefined ? { name: input.name } : {}),
    ...(input.address !== undefined ? { address: input.address } : {}),
    ...(input.areaName !== undefined ? { areaName: input.areaName } : {}),
    ...(input.city !== undefined ? { city: input.city } : {}),
    ...(input.openTime !== undefined ? { openTime: input.openTime } : {}),
    ...(input.closeTime !== undefined ? { closeTime: input.closeTime } : {}),
    ...(coordinates ?? {}),
  });
  if (!updated) throw new HTTPException(409, { message: "Thông tin cụm sân đã thay đổi. Vui lòng tải lại và kiểm tra giờ hoạt động." });
  return updated;
}

export async function updateVenueStatus(
  db: Db,
  ownerUserId: string,
  venueId: string,
  input: UpdateVenueStatusInput,
) {
  const venue = await findOwnedVenue(db, venueId, ownerUserId);
  if (!venue) {
    throw new HTTPException(404, { message: "Venue not found" });
  }
  if (venue.suspendedAt !== null) {
    throw new HTTPException(409, { message: "Venue is suspended by an administrator" });
  }
  if (input.status === "CLOSED") {
    if (venue.status === "CLOSED") return venue;
    if (venue.status !== "ACTIVE") {
      throw new HTTPException(409, { message: "Only active venues can be closed" });
    }
  } else {
    if (venue.status === "ACTIVE") return venue;
    if (venue.status !== "CLOSED") {
      throw new HTTPException(409, { message: "Only closed venues can be reopened by the owner" });
    }
  }
  return updateVenueStatusById(db, venueId, ownerUserId, input.status);
}

export const listOwnerCourts = (
  db: Db,
  ownerUserId: string,
  range?: { from?: string; to?: string },
) => findOwnerCourts(db, ownerUserId, range ? {
  ...(range.from ? { from: new Date(`${range.from}T00:00:00+07:00`) } : {}),
  ...(range.to ? { toExclusive: new Date(new Date(`${range.to}T00:00:00+07:00`).getTime() + 86_400_000) } : {}),
} : undefined);

export async function getCourtSchedule(db: Db, ownerUserId: string, courtId: string) {
  if (!(await findOwnedCourt(db, courtId, ownerUserId))) {
    throw new HTTPException(404, { message: "Court not found" });
  }
  return findCourtSchedule(db, courtId);
}

export async function putCourtSchedule(db: Db, ownerUserId: string, courtId: string, input: ScheduleInput) {
  return db.transaction(async (tx) => {
    const court = await lockOwnedActiveCourt(tx, courtId, ownerUserId, false);
    if (!court) {
      throw new HTTPException(404, { message: "Court not found" });
    }
    if (input.days.some((day) => day.openTime < court.openTime || day.closeTime > court.closeTime)) {
      throw new HTTPException(400, { message: "Mẫu lịch phải nằm trong giờ hoạt động của cụm sân." });
    }
    return saveCourtSchedule(tx, courtId, input);
  });
}

export async function createCourt(db: Db, ownerUserId: string, input: CreateCourtInput) {
  const venue = await findOwnedVenue(db, input.venueId, ownerUserId);
  if (!venue) {
    throw new HTTPException(404, { message: "Venue not found" });
  }
  const sport = await findActiveSport(db, input.sportId);
  if (!sport) {
    throw new HTTPException(400, { message: "Sport is not active or does not exist" });
  }
  if (input.matchFormats?.length && !areMatchFormatsValid(sport.code, input.matchFormats)) {
    throw new HTTPException(400, { message: "Invalid match formats for sport" });
  }
  return db.transaction(async (tx) => {
    const court = await insertCourt(tx, {
      venueId: input.venueId,
      sportId: input.sportId,
      name: input.name,
      surfaceType: input.surfaceType ?? null,
      matchFormats: input.matchFormats ?? [],
      status: input.status,
    });
    if (court) {
      await createNotification(tx, {
        userId: ownerUserId,
        type: "COURT_CREATED",
        category: "VENUE",
        title: "Đã thêm sân con",
        body: `Sân ${court.name} đã được thêm vào cụm sân ${venue.name}.`,
        entityType: "COURT",
        entityId: court.id,
        targetUrl: "/doi-tac/thong-tin-cum-san",
        dedupeKey: `court:created:${court.id}`,
      });
    }
    return court;
  });
}

export async function updateCourt(
  db: Db,
  ownerUserId: string,
  courtId: string,
  input: UpdateCourtInput,
) {
  const court = await findOwnedCourt(db, courtId, ownerUserId);
  if (!court) {
    throw new HTTPException(404, { message: "Court not found" });
  }
  const sport = input.sportId !== undefined || input.matchFormats !== undefined
    ? await findActiveSport(db, input.sportId ?? court.sportId) : null;
  if ((input.sportId !== undefined || input.matchFormats !== undefined) && !sport) {
    throw new HTTPException(400, { message: "Sport is not active or does not exist" });
  }
  const formats = input.matchFormats ?? (input.sportId !== undefined && input.sportId !== court.sportId
    ? [] : court.matchFormats);
  if (formats.length && sport && !areMatchFormatsValid(sport.code, formats)) {
    throw new HTTPException(400, { message: "Invalid match formats for sport" });
  }
  return db.transaction(async (tx) => {
    const updated = await updateCourtById(tx, courtId, {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.sportId !== undefined ? { sportId: input.sportId } : {}),
      ...(input.surfaceType !== undefined ? { surfaceType: input.surfaceType } : {}),
      ...(input.matchFormats !== undefined || (input.sportId !== undefined && input.sportId !== court.sportId)
        ? { matchFormats: formats } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
    });
    if (updated) {
      await createNotification(tx, {
        userId: ownerUserId,
        type: "COURT_UPDATED",
        category: "VENUE",
        title: "Đã cập nhật sân con",
        body: `Thông tin sân ${updated.name} đã được cập nhật.`,
        entityType: "COURT",
        entityId: updated.id,
        targetUrl: "/doi-tac/thong-tin-cum-san",
        dedupeKey: `court:updated:${updated.id}:${crypto.randomUUID()}`,
      });
    }
    return updated;
  });
}

export async function deleteCourt(db: Db, ownerUserId: string, courtId: string) {
  const court = await findOwnedCourt(db, courtId, ownerUserId);
  if (!court) {
    throw new HTTPException(404, { message: "Court not found" });
  }
  if (await hasAnyBookingForCourt(db, courtId)) {
    throw new HTTPException(409, {
      message: "Không thể xóa sân con đã có lịch sử đặt sân. Vui lòng chuyển trạng thái sang Tạm ngưng (INACTIVE).",
    });
  }
  return db.transaction(async (tx) => {
    if (!(await findOwnedCourt(tx, courtId, ownerUserId))) {
      throw new HTTPException(404, { message: "Court not found" });
    }
    if (await hasAnyBookingForCourt(tx, courtId)) {
      throw new HTTPException(409, {
        message: "Không thể xóa sân con đã có lịch sử đặt sân. Vui lòng chuyển trạng thái sang Tạm ngưng (INACTIVE).",
      });
    }
    const deleted = await deleteCourtCascade(tx, courtId);
    if (!deleted) throw new HTTPException(404, { message: "Court not found" });
    await createNotification(tx, {
      userId: ownerUserId,
      type: "COURT_DELETED",
      category: "VENUE",
      title: "Đã xóa sân con",
      body: `Sân ${court.name} đã được xóa khỏi cụm sân.`,
      entityType: "COURT",
      entityId: courtId,
      targetUrl: "/doi-tac/thong-tin-cum-san",
      dedupeKey: `court:deleted:${courtId}:${crypto.randomUUID()}`,
    });
    return deleted;
  });
}

export async function deleteVenue(db: Db, ownerUserId: string, venueId: string) {
  const venue = await findOwnedVenue(db, venueId, ownerUserId);
  if (!venue) {
    throw new HTTPException(404, { message: "Venue not found" });
  }
  if (await hasAnyBookingForVenue(db, venueId)) {
    throw new HTTPException(409, {
      message: "Không thể xóa cụm sân đã có lịch sử đặt sân.",
    });
  }
  if (await hasAnyReconciliationForVenue(db, venueId)) {
    throw new HTTPException(409, {
      message: "Không thể xóa cụm sân đã có biên bản đối soát doanh thu.",
    });
  }
  return db.transaction(async (tx) => {
    if (!(await findOwnedVenue(tx, venueId, ownerUserId))) {
      throw new HTTPException(404, { message: "Venue not found" });
    }
    if (await hasAnyBookingForVenue(tx, venueId)) {
      throw new HTTPException(409, {
        message: "Không thể xóa cụm sân đã có lịch sử đặt sân.",
      });
    }
    if (await hasAnyReconciliationForVenue(tx, venueId)) {
      throw new HTTPException(409, {
        message: "Không thể xóa cụm sân đã có biên bản đối soát doanh thu.",
      });
    }
    const deleted = await deleteVenueCascade(tx, venueId, ownerUserId);
    if (!deleted) throw new HTTPException(404, { message: "Venue not found" });
    await createNotification(tx, {
      userId: ownerUserId,
      type: "VENUE_DELETED",
      category: "VENUE",
      title: "Đã xóa cụm sân",
      body: `Cụm sân ${deleted.name} cùng các sân con và khung giờ trống đã được xóa.`,
      entityType: "VENUE",
      entityId: deleted.id,
      targetUrl: "/doi-tac/thong-tin-cum-san",
      dedupeKey: `venue:deleted:${deleted.id}`,
    });
    return { ...deleted, imagePublicId: venue.imagePublicId };
  });
}

export async function createCourtSlots(
  db: Db,
  ownerUserId: string,
  courtId: string,
  input: CreateSlotsInput,
) {
  const court = await findOwnedCourt(db, courtId, ownerUserId);
  if (!court) {
    throw new HTTPException(404, { message: "Court not found" });
  }
  const slots = input.slots.map((slot) => ({
    ...slot,
    startsAt: new Date(slot.startsAt),
    endsAt: new Date(slot.endsAt),
  }));
  for (const slot of slots) {
    if (!isWithinVenueHours(slot.startsAt, slot.endsAt, court)) {
      throw new HTTPException(400, { message: "Khung giờ nằm ngoài giờ hoạt động của cụm sân." });
    }
    if (slot.endsAt <= slot.startsAt) {
      throw new HTTPException(400, { message: "endsAt must be after startsAt" });
    }
  }
  const sorted = [...slots].sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  for (let i = 1; i < sorted.length; i += 1) {
    if (sorted[i]!.startsAt < sorted[i - 1]!.endsAt) {
      throw new HTTPException(409, { message: "Slots in the request overlap" });
    }
  }
  for (const slot of slots) {
    if (await hasOverlappingSlot(db, courtId, slot.startsAt, slot.endsAt)) {
      throw new HTTPException(409, { message: "A slot overlaps an existing slot" });
    }
  }
  return insertCourtSlots(
    db,
    slots.map((slot) => ({ courtId, ...slot, price: slot.price.toFixed(2) })),
  );
}

export async function updateCourtSlot(
  db: Db,
  ownerUserId: string,
  courtId: string,
  slotId: string,
  input: UpdateSlotInput,
) {
  const existing = await findOwnedSlot(db, courtId, slotId, ownerUserId);
  if (!existing) throw new HTTPException(404, { message: "Court slot not found" });
  if (existing.lockedAt) {
    throw new HTTPException(409, { message: "Cannot modify a locked slot. Please unlock it first." });
  }
  if (await hasActiveBookingForSlot(db, slotId)) {
    throw new HTTPException(409, { message: "Cannot modify a slot that has an active booking" });
  }

  const nextStartsAt = input.startsAt ? new Date(input.startsAt) : existing.startsAt;
  const nextEndsAt = input.endsAt ? new Date(input.endsAt) : existing.endsAt;
  const court = await findOwnedCourt(db, courtId, ownerUserId);
  if (!court || !isWithinVenueHours(nextStartsAt, nextEndsAt, court)) {
    throw new HTTPException(400, { message: "Khung giờ nằm ngoài giờ hoạt động của cụm sân." });
  }
  if (nextEndsAt <= nextStartsAt) {
    throw new HTTPException(400, { message: "endsAt must be after startsAt" });
  }
  if (
    (input.startsAt !== undefined || input.endsAt !== undefined) &&
    (await hasOverlappingSlot(db, courtId, nextStartsAt, nextEndsAt, slotId))
  ) {
    throw new HTTPException(409, { message: "Updated slot overlaps an existing slot" });
  }

  return updateCourtSlotById(db, slotId, {
    ...(input.startsAt !== undefined ? { startsAt: nextStartsAt } : {}),
    ...(input.endsAt !== undefined ? { endsAt: nextEndsAt } : {}),
    ...(input.price !== undefined ? { price: input.price.toFixed(2) } : {}),
  });
}

export async function removeCourtSlot(
  db: Db,
  ownerUserId: string,
  courtId: string,
  slotId: string,
) {
  const existing = await findOwnedSlot(db, courtId, slotId, ownerUserId);
  if (!existing) throw new HTTPException(404, { message: "Court slot not found" });
  if (existing.lockedAt) {
    throw new HTTPException(409, { message: "Cannot delete a locked slot. Please unlock it first." });
  }
  if (await hasAnyBookingForSlot(db, slotId)) {
    throw new HTTPException(409, { message: "Cannot delete a slot that has booking history" });
  }
  return deleteCourtSlotById(db, slotId);
}

export async function lockCourtSlot(
  db: Db,
  ownerUserId: string,
  courtId: string,
  slotId: string,
  input: CourtSlotLockInput,
) {
  const existing = await findOwnedSlot(db, courtId, slotId, ownerUserId);
  if (!existing) throw new HTTPException(404, { message: "Court slot not found" });
  if (existing.lockedAt) {
    throw new HTTPException(409, { message: "Court slot is already locked" });
  }
  if (await hasActiveBookingForSlot(db, slotId)) {
    throw new HTTPException(409, { message: "Cannot lock a slot that has an active booking" });
  }
  if (existing.startsAt <= new Date()) {
    throw new HTTPException(409, { message: "Cannot lock a slot that already started" });
  }
  return updateCourtSlotById(db, slotId, {
    lockedAt: new Date(),
    lockReason: input.reason?.trim() || null,
    lockedByUserId: ownerUserId,
  });
}

export async function unlockCourtSlot(
  db: Db,
  ownerUserId: string,
  courtId: string,
  slotId: string,
) {
  const existing = await findOwnedSlot(db, courtId, slotId, ownerUserId);
  if (!existing) throw new HTTPException(404, { message: "Court slot not found" });
  if (!existing.lockedAt) {
    throw new HTTPException(409, { message: "Court slot is not locked" });
  }
  const court = await findOwnedCourt(db, courtId, ownerUserId);
  if (!court || !isWithinVenueHours(existing.startsAt, existing.endsAt, court)) {
    throw new HTTPException(409, { message: "Không thể mở khóa ngoài giờ hoạt động của cụm sân." });
  }
  return updateCourtSlotById(db, slotId, {
    lockedAt: null,
    lockReason: null,
    lockedByUserId: null,
  });
}

export async function batchUpdateCourtPricing(
  db: Db,
  ownerUserId: string,
  courtId: string,
  input: BatchPricingInput,
) {
  if (!(await findOwnedCourt(db, courtId, ownerUserId))) {
    throw new HTTPException(404, { message: "Court not found" });
  }
  if (
    input.startHour !== undefined &&
    input.endHour !== undefined &&
    input.endHour <= input.startHour
  ) {
    throw new HTTPException(400, { message: "endHour must be greater than startHour" });
  }

  const fromStart = input.fromDate ? new Date(`${input.fromDate}T00:00:00+07:00`) : new Date();
  const toEnd = input.toDate
    ? new Date(new Date(`${input.toDate}T00:00:00+07:00`).getTime() + 24 * 60 * 60 * 1000)
    : undefined;

  const candidates = await findUnbookedSlotsForPricing(db, courtId, fromStart, toEnd);
  const matching = candidates.filter((slot) => {
    const h = vietnamHour(slot.startsAt);
    if (input.startHour !== undefined && h < input.startHour) return false;
    if (input.endHour !== undefined && h >= input.endHour) return false;
    return true;
  });

  const updated = await updateSlotsPriceByIds(
    db,
    matching.map((s) => s.id),
    input.price.toFixed(2),
  );
  return { updatedCount: updated.length, slots: updated };
}

async function createSlotsFromSchedule(
  tx: Tx,
  courtId: string,
  startDate: string,
  days: number,
  schedule: ScheduleInput,
  now: Date,
  venue: { openTime: string; closeTime: string },
) {
  const endDate = addDaysToDateStr(startDate, days - 1);
  const rangeStart = new Date(`${startDate}T00:00:00+07:00`);
  const rangeEnd = new Date(rangeStart.getTime() + days * 24 * 60 * 60 * 1000);
  const existing = await findCourtSlotsInRange(tx, courtId, rangeStart, rangeEnd);
  const closed = new Set(schedule.closedDates);
  const toInsert: Array<{ courtId: string; startsAt: Date; endsAt: Date; price: string }> = [];
  let skippedCount = 0;
  for (let dayOffset = 0; dayOffset < days; dayOffset += 1) {
    const dayStr = addDaysToDateStr(startDate, dayOffset);
    if (closed.has(dayStr)) continue;
    const dayOfWeek = new Date(`${dayStr}T12:00:00+07:00`).getUTCDay();
    const day = schedule.days.find((value) => value.dayOfWeek === dayOfWeek);
    if (!day) continue;
    for (
      let cursor = Math.max(hhmmToMinutes(day.openTime), timeToMinutes(venue.openTime));
      cursor + day.durationMinutes <= Math.min(hhmmToMinutes(day.closeTime), timeToMinutes(venue.closeTime));
      cursor += day.durationMinutes
    ) {
      const startsAt = new Date(`${dayStr}T${minutesToHhmm(cursor)}:00+07:00`);
      const endsAt = new Date(startsAt.getTime() + day.durationMinutes * 60_000);
      if (startsAt <= now) {
        skippedCount++;
        continue;
      }
      if ([...existing, ...toInsert].some((slot) =>
        slot.startsAt < endsAt && slot.endsAt > startsAt)) {
        skippedCount++;
        continue;
      }
      toInsert.push({ courtId, startsAt, endsAt, price: day.price.toFixed(2) });
    }
  }
  const created = toInsert.length ? await insertCourtSlots(tx, toInsert) : [];
  return { createdCount: created.length, skippedCount, startDate, endDate, slots: created };
}

export async function autoGenerateWeekSlots(
  db: Db,
  ownerUserId: string,
  courtId: string,
  input: AutoGenerateWeekInput,
) {
  const now = new Date();
  const startDate = input.startDate ?? vietnamDateString(now);
  if (startDate < vietnamDateString(now)) {
    throw new HTTPException(400, { message: "startDate cannot be in the past" });
  }
  return db.transaction(async (tx) => {
    // Serialize generation for this court and read its latest schedule only after acquiring the lock.
    const court = await lockOwnedActiveCourt(tx, courtId, ownerUserId);
    if (!court) {
      if (!(await findOwnedCourt(tx, courtId, ownerUserId))) {
        throw new HTTPException(404, { message: "Court not found" });
      }
      throw new HTTPException(409, { message: "Venue and court must be active" });
    }
    const schedule = await findCourtSchedule(tx, courtId);
    if (!schedule?.enabled) {
      throw new HTTPException(409, { message: "Cần bật mẫu lịch tự động cho sân trước khi mở lịch" });
    }
    const validated = courtScheduleSchema.safeParse({
      enabled: schedule.enabled, days: schedule.days, closedDates: schedule.closedDates,
    });
    if (!validated.success || !validated.data.enabled) {
      throw new HTTPException(409, { message: "Stored court schedule is invalid" });
    }
    return createSlotsFromSchedule(tx, courtId, startDate, input.days, validated.data, now, court);
  });
}

export const DEFAULT_30M_SCHEDULE: ScheduleInput = {
  enabled: true,
  days: [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
    dayOfWeek,
    openTime: "00:00",
    closeTime: "24:00",
    durationMinutes: 30,
    price: 100000,
  })),
  closedDates: [],
};

export async function ensureOwnerWeekSlots(db: Db, ownerUserId: string, now = new Date()) {
  const ownerCourts = await findOwnerCourts(db, ownerUserId);
  const eligible = ownerCourts.filter(
    (court) =>
      court.status === "ACTIVE" &&
      (court.venue.status === "ACTIVE" || court.venue.status === "PENDING_REVIEW"),
  );
  const startDate = vietnamDateString(now);
  let courtsProcessed = 0;
  let createdCount = 0;
  let skippedCount = 0;

  for (const court of eligible) {
    try {
      const result = await db.transaction(async (tx) => {
        const lockedCourt = await lockOwnedActiveCourt(tx, court.id, ownerUserId);
        if (!lockedCourt) return null;
        const existing = await findCourtSchedule(tx, court.id);
        let schedule: ScheduleInput = DEFAULT_30M_SCHEDULE;
        if (existing?.enabled) {
          const parsed = courtScheduleSchema.safeParse({
            enabled: existing.enabled,
            days: existing.days,
            closedDates: existing.closedDates,
          });
          const isLegacyDefault = parsed.success &&
            parsed.data.days.length === 7 &&
            parsed.data.days.every((d) => d.openTime === "06:00" && (d.closeTime === "23:00" || d.closeTime === "22:00") && d.durationMinutes === 30);
          if (parsed.success && parsed.data.enabled && !isLegacyDefault) {
            schedule = parsed.data;
          } else {
            await saveCourtSchedule(tx, court.id, DEFAULT_30M_SCHEDULE);
          }
        } else {
          await saveCourtSchedule(tx, court.id, DEFAULT_30M_SCHEDULE);
        }
        return createSlotsFromSchedule(tx, court.id, startDate, 30, schedule, now, lockedCourt);
      });
      if (result) {
        courtsProcessed++;
        createdCount += result.createdCount;
        skippedCount += result.skippedCount;
      }
    } catch (error) {
      console.error("ensureOwnerWeekSlots failed for court", court.id, error);
    }
  }
  return { courtsProcessed, createdCount, skippedCount, startDate };
}

// Called only by the daily Worker cron. GET endpoints never generate availability.
export async function generateCourtSlotsForScheduledCourts(db: Db, now = new Date()) {
  const scheduledCourts = await findScheduledActiveCourts(db);
  const startDate = vietnamDateString(now);
  const endDate = addDaysToDateStr(startDate, 6);
  let processedCount = 0;
  let failedCount = 0;
  let createdCount = 0;
  let skippedCount = 0;
  for (const court of scheduledCourts) {
    try {
      const result = await db.transaction(async (tx) => {
        const lockedCourt = await lockActiveScheduledCourt(tx, court.id);
        if (!lockedCourt) return null;
        const schedule = await findCourtSchedule(tx, court.id);
        if (!schedule?.enabled) return null;
        const validated = courtScheduleSchema.safeParse({
          enabled: schedule.enabled, days: schedule.days, closedDates: schedule.closedDates,
        });
        if (!validated.success || !validated.data.enabled) return null;
        return createSlotsFromSchedule(tx, court.id, startDate, 7, validated.data, now, lockedCourt);
      });
      if (!result) continue;
      processedCount++;
      createdCount += result.createdCount;
      skippedCount += result.skippedCount;
    } catch (error) {
      failedCount++;
      console.error(
        "Scheduled court slot generation failed",
        court.id,
        error instanceof Error ? error.name : "UnknownError",
      );
    }
  }
  return { startDate, endDate, processedCount, failedCount, createdCount, skippedCount };
}

export function generateScheduledCourtSlots(
  env: { DATABASE_URL?: string },
  now = new Date(),
) {
  return withDb(env.DATABASE_URL, (db) => generateCourtSlotsForScheduledCourts(db, now));
}
