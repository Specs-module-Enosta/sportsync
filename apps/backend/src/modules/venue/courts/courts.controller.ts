import type { Context } from "hono";
import { z } from "zod";
import { withDb } from "../../../db/client.js";
import type { AppEnv } from "../../../types.js";
import { schedulePendingNotificationDispatch } from "../../system/notifications/fcm.service.js";
import { resolveVenueLocation } from "./venue-location.service.js";
import { deleteVenueImage, uploadVenueImage } from "./cloudinary.service.js";
import { findOwnedVenue } from "./courts.repository.js";

async function cleanupVenueImage(cloudinaryUrl: string | undefined, publicId: string) {
  try {
    await deleteVenueImage(cloudinaryUrl, publicId);
  } catch (error) {
    console.error("Cloudinary venue image cleanup failed", { publicId, error });
  }
}
import {
  autoGenerateWeekSlots as autoGenerateWeekSlotsService,
  batchUpdateCourtPricing as batchUpdateCourtPricingService,
  createCourt as createCourtService,
  createVenue as createVenueService,
  createCourtSlots as createCourtSlotsService,
  deleteCourt as deleteCourtService,
  deleteVenue as deleteVenueService,
  ensureOwnerWeekSlots as ensureOwnerWeekSlotsService,
  getCourtSchedule as getCourtScheduleService,
  getOwnerProfile as getOwnerProfileService,
  listActiveSports,
  lockCourtSlot as lockCourtSlotService,
  unlockCourtSlot as unlockCourtSlotService,
  listOwnerCourts,
  listOwnerVenues,
  removeCourtSlot as removeCourtSlotService,
  putCourtSchedule as putCourtScheduleService,
  updateCourt as updateCourtService,
  updateCourtSlot as updateCourtSlotService,
  updateOwnerProfile as updateOwnerProfileService,
  updateVenue as updateVenueService,
  updateVenueStatus as updateVenueStatusService,
} from "./courts.service.js";
import {
  autoGenerateWeekSlotsSchema,
  batchUpdatePricingSchema,
  createCourtSchema,
  createVenueSchema,
  createCourtSlotsSchema,
  courtScheduleSchema,
  courtSlotLockSchema,
  updateCourtSchema,
  updateCourtSlotSchema,
  updateOwnerProfileSchema,
  updateVenueSchema,
  updateVenueStatusSchema,
  ownerCourtsQuerySchema,
  resolveVenueLocationSchema,
} from "./courts.schema.js";

function schedulePush(c: Context<AppEnv>) {
  try {
    const context = (c as unknown as { executionCtx?: { waitUntil(promise: Promise<unknown>): void } }).executionCtx;
    schedulePendingNotificationDispatch(c.env, context);
  } catch { schedulePendingNotificationDispatch(c.env); }
}

export async function getOwnerProfile(c: Context<AppEnv>) {
  const owner = c.get("authUser");
  const data = await withDb(c.env.DATABASE_URL, (db) => getOwnerProfileService(db, owner.id));
  return c.json({ data });
}

export async function patchOwnerProfile(c: Context<AppEnv>) {
  const parsed = updateOwnerProfileSchema.safeParse(await c.req.json().catch(() => undefined));
  if (!parsed.success) return c.json({ error: "Invalid request body", details: parsed.error.issues }, 400);
  const owner = c.get("authUser");
  const data = await withDb(c.env.DATABASE_URL, (db) =>
    updateOwnerProfileService(db, owner.id, parsed.data),
  );
  return c.json({ data });
}

export async function getActiveSports(c: Context<AppEnv>) {
  const data = await withDb(c.env.DATABASE_URL, (db) => listActiveSports(db));
  return c.json({ data });
}

export async function getOwnerVenues(c: Context<AppEnv>) {
  const owner = c.get("authUser");
  const data = await withDb(c.env.DATABASE_URL, (db) => listOwnerVenues(db, owner.id));
  return c.json({ data });
}

export async function postResolveVenueLocation(c: Context<AppEnv>) {
  const parsed = resolveVenueLocationSchema.safeParse(await c.req.json().catch(() => undefined));
  if (!parsed.success) return c.json({ error: "Địa điểm không hợp lệ.", details: parsed.error.issues }, 400);
  return c.json({ data: await resolveVenueLocation(parsed.data) });
}

export async function postVenue(c: Context<AppEnv>) {
  let body: unknown;
  let image: File | undefined;
  if (c.req.header("content-type")?.includes("multipart/form-data")) {
    try {
      const form = await c.req.formData();
      const raw = form.get("venue");
      if (typeof raw !== "string") return c.json({ error: "Invalid request body" }, 400);
      body = JSON.parse(raw);
      const uploaded = form.get("image");
      if (uploaded instanceof File) image = uploaded;
      else if (uploaded !== null) return c.json({ error: "Invalid image file" }, 400);
    } catch {
      return c.json({ error: "Invalid multipart request" }, 400);
    }
  } else body = await c.req.json().catch(() => undefined);
  const parsed = createVenueSchema.safeParse(body);
  if (!parsed.success) return c.json({ error: "Invalid request body", details: parsed.error.issues }, 400);
  const imageAsset = image ? await uploadVenueImage(c.env.CLOUDINARY_URL, image) : undefined;
  let data;
  try {
    data = await withDb(c.env.DATABASE_URL, (db) =>
      createVenueService(db, c.get("authUser").id, parsed.data, imageAsset));
  } catch (error) {
    if (imageAsset) await cleanupVenueImage(c.env.CLOUDINARY_URL, imageAsset.imagePublicId);
    throw error;
  }
  schedulePush(c);
  return c.json({ data }, 201);
}

export async function postVenueImage(c: Context<AppEnv>) {
  const parsedId = z.uuid().safeParse(c.req.param("venueId"));
  if (!parsedId.success) return c.json({ error: "Invalid venue id" }, 400);
  let image: File;
  try {
    const uploaded = (await c.req.formData()).get("image");
    if (!(uploaded instanceof File)) return c.json({ error: "Choose an image file" }, 400);
    image = uploaded;
  } catch {
    return c.json({ error: "Invalid multipart request" }, 400);
  }
  const owner = c.get("authUser");
  const owned = await withDb(c.env.DATABASE_URL, (db) => findOwnedVenue(db, parsedId.data, owner.id));
  if (!owned) return c.json({ error: "Venue not found" }, 404);
  const imageAsset = await uploadVenueImage(c.env.CLOUDINARY_URL, image);
  let data;
  try {
    data = await withDb(c.env.DATABASE_URL, (db) =>
      updateVenueService(db, owner.id, parsedId.data, imageAsset));
  } catch (error) {
    await cleanupVenueImage(c.env.CLOUDINARY_URL, imageAsset.imagePublicId);
    throw error;
  }
  if ("previousImagePublicId" in data) {
    if (data.previousImagePublicId) {
      await cleanupVenueImage(c.env.CLOUDINARY_URL, data.previousImagePublicId);
    }
    const { previousImagePublicId: _previousImagePublicId, ...venue } = data;
    return c.json({ data: venue });
  }
  return c.json({ data });
}

export async function patchVenue(c: Context<AppEnv>) {
  const parsedId = z.uuid().safeParse(c.req.param("venueId"));
  if (!parsedId.success) return c.json({ error: "Invalid venue id" }, 400);
  const parsed = updateVenueSchema.safeParse(await c.req.json().catch(() => undefined));
  if (!parsed.success) return c.json({ error: "Invalid request body", details: parsed.error.issues }, 400);
  const owner = c.get("authUser");
  const data = await withDb(c.env.DATABASE_URL, (db) =>
    updateVenueService(db, owner.id, parsedId.data, parsed.data),
  );
  schedulePush(c);
  return c.json({ data });
}

export async function patchVenueStatus(c: Context<AppEnv>) {
  const parsedId = z.uuid().safeParse(c.req.param("venueId"));
  if (!parsedId.success) return c.json({ error: "Invalid venue id" }, 400);
  const parsed = updateVenueStatusSchema.safeParse(await c.req.json().catch(() => undefined));
  if (!parsed.success) return c.json({ error: "Invalid request body", details: parsed.error.issues }, 400);
  const owner = c.get("authUser");
  const data = await withDb(c.env.DATABASE_URL, (db) =>
    updateVenueStatusService(db, owner.id, parsedId.data, parsed.data),
  );
  schedulePush(c);
  return c.json({ data });
}

export async function deleteVenue(c: Context<AppEnv>) {
  const parsedId = z.uuid().safeParse(c.req.param("venueId"));
  if (!parsedId.success) return c.json({ error: "Invalid venue id" }, 400);
  const owner = c.get("authUser");
  const data = await withDb(c.env.DATABASE_URL, (db) =>
    deleteVenueService(db, owner.id, parsedId.data),
  );
  if (data.imagePublicId) await cleanupVenueImage(c.env.CLOUDINARY_URL, data.imagePublicId);
  const { imagePublicId: _imagePublicId, ...venue } = data;
  schedulePush(c);
  return c.json({ data: venue });
}

export async function getOwnerCourts(c: Context<AppEnv>) {
  const params = new URL(c.req.url).searchParams;
  if ([...params.keys()].some((key) => !["from", "to"].includes(key) || params.getAll(key).length !== 1)) {
    return c.json({ error: "Invalid query" }, 400);
  }
  const parsed = ownerCourtsQuerySchema.safeParse(Object.fromEntries(params));
  if (!parsed.success) return c.json({ error: "Invalid query" }, 400);
  const owner = c.get("authUser");
  const courts = await withDb(c.env.DATABASE_URL, (db) => listOwnerCourts(db, owner.id, parsed.data));
  return c.json({ data: courts });
}

export async function postCourt(c: Context<AppEnv>) {
  const parsed = createCourtSchema.safeParse(await c.req.json().catch(() => undefined));
  if (!parsed.success) return c.json({ error: "Invalid request body", details: parsed.error.issues }, 400);
  const owner = c.get("authUser");
  const court = await withDb(c.env.DATABASE_URL, (db) => createCourtService(db, owner.id, parsed.data));
  schedulePush(c);
  return c.json({ data: court }, 201);
}

export async function patchCourt(c: Context<AppEnv>) {
  const parsedCourtId = z.uuid().safeParse(c.req.param("courtId"));
  if (!parsedCourtId.success) return c.json({ error: "Invalid court id" }, 400);
  const parsed = updateCourtSchema.safeParse(await c.req.json().catch(() => undefined));
  if (!parsed.success) return c.json({ error: "Invalid request body", details: parsed.error.issues }, 400);
  const owner = c.get("authUser");
  const court = await withDb(c.env.DATABASE_URL, (db) =>
    updateCourtService(db, owner.id, parsedCourtId.data, parsed.data),
  );
  schedulePush(c);
  return c.json({ data: court });
}

export async function deleteCourt(c: Context<AppEnv>) {
  const parsedCourtId = z.uuid().safeParse(c.req.param("courtId"));
  if (!parsedCourtId.success) return c.json({ error: "Invalid court id" }, 400);
  const owner = c.get("authUser");
  const data = await withDb(c.env.DATABASE_URL, (db) =>
    deleteCourtService(db, owner.id, parsedCourtId.data),
  );
  schedulePush(c);
  return c.json({ data });
}

export async function postCourtSlots(c: Context<AppEnv>) {
  const parsedCourtId = z.uuid().safeParse(c.req.param("courtId"));
  if (!parsedCourtId.success) return c.json({ error: "Invalid court id" }, 400);
  const parsed = createCourtSlotsSchema.safeParse(await c.req.json().catch(() => undefined));
  if (!parsed.success) return c.json({ error: "Invalid request body", details: parsed.error.issues }, 400);
  const owner = c.get("authUser");
  const slots = await withDb(c.env.DATABASE_URL, (db) =>
    createCourtSlotsService(db, owner.id, parsedCourtId.data, parsed.data),
  );
  return c.json({ data: slots }, 201);
}

export async function patchCourtSlot(c: Context<AppEnv>) {
  const parsedCourtId = z.uuid().safeParse(c.req.param("courtId"));
  const parsedSlotId = z.uuid().safeParse(c.req.param("slotId"));
  if (!parsedCourtId.success || !parsedSlotId.success) {
    return c.json({ error: "Invalid court or slot id" }, 400);
  }
  const parsed = updateCourtSlotSchema.safeParse(await c.req.json().catch(() => undefined));
  if (!parsed.success) return c.json({ error: "Invalid request body", details: parsed.error.issues }, 400);
  const owner = c.get("authUser");
  const slot = await withDb(c.env.DATABASE_URL, (db) =>
    updateCourtSlotService(db, owner.id, parsedCourtId.data, parsedSlotId.data, parsed.data),
  );
  return c.json({ data: slot });
}

export async function postRemoveCourtSlot(c: Context<AppEnv>) {
  const parsedCourtId = z.uuid().safeParse(c.req.param("courtId"));
  const parsedSlotId = z.uuid().safeParse(c.req.param("slotId"));
  if (!parsedCourtId.success || !parsedSlotId.success) {
    return c.json({ error: "Invalid court or slot id" }, 400);
  }
  const owner = c.get("authUser");
  const deleted = await withDb(c.env.DATABASE_URL, (db) =>
    removeCourtSlotService(db, owner.id, parsedCourtId.data, parsedSlotId.data),
  );
  return c.json({ data: deleted });
}

export async function postLockCourtSlot(c: Context<AppEnv>) {
  const parsedCourtId = z.uuid().safeParse(c.req.param("courtId"));
  const parsedSlotId = z.uuid().safeParse(c.req.param("slotId"));
  if (!parsedCourtId.success || !parsedSlotId.success) {
    return c.json({ error: "Invalid court or slot id" }, 400);
  }
  const body = await c.req.json().catch(() => ({}));
  const parsed = courtSlotLockSchema.safeParse(body ?? {});
  if (!parsed.success) return c.json({ error: "Invalid request body", details: parsed.error.issues }, 400);
  const data = await withDb(c.env.DATABASE_URL, (db) =>
    lockCourtSlotService(db, c.get("authUser").id, parsedCourtId.data, parsedSlotId.data, parsed.data),
  );
  return c.json({ data });
}

export async function postUnlockCourtSlot(c: Context<AppEnv>) {
  const parsedCourtId = z.uuid().safeParse(c.req.param("courtId"));
  const parsedSlotId = z.uuid().safeParse(c.req.param("slotId"));
  if (!parsedCourtId.success || !parsedSlotId.success) {
    return c.json({ error: "Invalid court or slot id" }, 400);
  }
  const data = await withDb(c.env.DATABASE_URL, (db) =>
    unlockCourtSlotService(db, c.get("authUser").id, parsedCourtId.data, parsedSlotId.data),
  );
  return c.json({ data });
}

export async function patchCourtPricing(c: Context<AppEnv>) {
  const parsedCourtId = z.uuid().safeParse(c.req.param("courtId"));
  if (!parsedCourtId.success) return c.json({ error: "Invalid court id" }, 400);
  const parsed = batchUpdatePricingSchema.safeParse(await c.req.json().catch(() => undefined));
  if (!parsed.success) return c.json({ error: "Invalid request body", details: parsed.error.issues }, 400);
  const owner = c.get("authUser");
  const result = await withDb(c.env.DATABASE_URL, (db) =>
    batchUpdateCourtPricingService(db, owner.id, parsedCourtId.data, parsed.data),
  );
  return c.json({ data: result });
}

export async function postAutoGenerateWeekSlots(c: Context<AppEnv>) {
  const parsedCourtId = z.uuid().safeParse(c.req.param("courtId"));
  if (!parsedCourtId.success) return c.json({ error: "Invalid court id" }, 400);
  const parsed = autoGenerateWeekSlotsSchema.safeParse(await c.req.json().catch(() => undefined));
  if (!parsed.success) return c.json({ error: "Invalid request body", details: parsed.error.issues }, 400);
  const owner = c.get("authUser");
  const result = await withDb(c.env.DATABASE_URL, (db) =>
    autoGenerateWeekSlotsService(db, owner.id, parsedCourtId.data, parsed.data),
  );
  return c.json({ data: result }, 201);
}

export async function postEnsureOwnerWeekSlots(c: Context<AppEnv>) {
  const owner = c.get("authUser");
  const data = await withDb(c.env.DATABASE_URL, (db) =>
    ensureOwnerWeekSlotsService(db, owner.id),
  );
  return c.json({ data });
}

export async function getCourtSchedule(c: Context<AppEnv>) {
  const id = z.uuid().safeParse(c.req.param("courtId"));
  if (!id.success) return c.json({ error: "Invalid court id" }, 400);
  const data = await withDb(c.env.DATABASE_URL, (db) =>
    getCourtScheduleService(db, c.get("authUser").id, id.data));
  return c.json({ data });
}

export async function putCourtSchedule(c: Context<AppEnv>) {
  const id = z.uuid().safeParse(c.req.param("courtId"));
  if (!id.success) return c.json({ error: "Invalid court id" }, 400);
  const parsed = courtScheduleSchema.safeParse(await c.req.json().catch(() => undefined));
  if (!parsed.success) return c.json({ error: "Invalid request body", details: parsed.error.issues }, 400);
  const data = await withDb(c.env.DATABASE_URL, (db) =>
    putCourtScheduleService(db, c.get("authUser").id, id.data, parsed.data));
  return c.json({ data });
}
