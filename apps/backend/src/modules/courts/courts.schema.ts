import { z } from "zod";
import { normalizePhone } from "../auth/auth.phone.js";

const uuidSchema = z.uuid();
const matchFormatsSchema = z.array(z.enum(["1v1", "2v2", "5v5", "7v7", "11v11"])).min(1).max(3)
  .refine((formats) => new Set(formats).size === formats.length, "Duplicate match format");

const latitudeSchema = z.number().finite().min(-90).max(90);
const longitudeSchema = z.number().finite().min(-180).max(180);
<<<<<<< HEAD
=======
const openTimeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const closeTimeSchema = z.string().regex(/^(([01]\d|2[0-3]):[0-5]\d|24:00)$/);

export const resolveVenueLocationSchema = z.union([
  z.strictObject({ query: z.string().trim().min(3).max(500) }),
  z.strictObject({ latitude: latitudeSchema, longitude: longitudeSchema }),
]);

>>>>>>> b184dca0cee2eac2479dab2a99e29b57913d3221
export const createVenueSchema = z.strictObject({
  name: z.string().trim().min(1).max(120),
  address: z.string().trim().min(1).max(500),
  areaName: z.string().trim().min(1).max(120),
  city: z.string().trim().min(1).max(120),
  latitude: latitudeSchema.optional(),
  longitude: longitudeSchema.optional(),
  openTime: openTimeSchema,
  closeTime: closeTimeSchema,
  courts: z.array(z.strictObject({
    sportId: z.number().int().min(1).max(32767),
    count: z.number().int().min(1).max(100),
    matchFormats: matchFormatsSchema.optional(),
  })).max(3).optional(),
}).refine(
  (v) => (v.latitude === undefined) === (v.longitude === undefined),
  { message: "latitude and longitude must be provided together" },
).refine((input) => input.closeTime > input.openTime, "Giờ đóng cửa phải sau giờ mở cửa.")
  .refine((input) => !input.courts || new Set(input.courts.map((court) => court.sportId)).size === input.courts.length,
    "Duplicate sport");

export const updateVenueSchema = z.strictObject({
  name: z.string().trim().min(1).max(120).optional(),
  address: z.string().trim().min(1).max(500).optional(),
  areaName: z.string().trim().min(1).max(120).optional(),
  city: z.string().trim().min(1).max(120).optional(),
  latitude: latitudeSchema.optional(),
  longitude: longitudeSchema.optional(),
  openTime: openTimeSchema.optional(),
  closeTime: closeTimeSchema.optional(),
}).refine(
  (v) =>
    v.name !== undefined ||
    v.address !== undefined ||
    v.areaName !== undefined ||
    v.city !== undefined ||
    v.latitude !== undefined ||
    v.longitude !== undefined ||
    v.openTime !== undefined ||
    v.closeTime !== undefined,
  { message: "At least one venue field is required" },
).refine(
  (v) => (v.latitude === undefined) === (v.longitude === undefined),
  { message: "latitude and longitude must be provided together" },
);

export const updateVenueStatusSchema = z.strictObject({
  status: z.enum(["ACTIVE", "CLOSED"]),
});

export const createCourtSchema = z.object({
  venueId: uuidSchema,
  sportId: z.coerce.number().int().min(1).max(32767),
  name: z.string().trim().min(1).max(80),
  surfaceType: z.string().trim().max(50).optional(),
  matchFormats: matchFormatsSchema.optional(),
  status: z.enum(["ACTIVE", "MAINTENANCE", "INACTIVE"]).default("ACTIVE"),
});

export const updateCourtSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  sportId: z.coerce.number().int().min(1).max(32767).optional(),
  surfaceType: z.string().trim().max(50).nullable().optional(),
  matchFormats: matchFormatsSchema.optional(),
  status: z.enum(["ACTIVE", "MAINTENANCE", "INACTIVE"]).optional(),
}).refine(
  (v) =>
    v.name !== undefined ||
    v.sportId !== undefined ||
    v.surfaceType !== undefined ||
    v.matchFormats !== undefined ||
    v.status !== undefined,
  { message: "At least one court field is required" },
);

export const createCourtSlotsSchema = z.object({
  slots: z.array(z.object({
    startsAt: z.iso.datetime({ offset: true }),
    endsAt: z.iso.datetime({ offset: true }),
    price: z.coerce.number().positive().max(9999999999.99),
  })).min(1).max(100),
});

export const updateCourtSlotSchema = z.object({
  startsAt: z.iso.datetime({ offset: true }).optional(),
  endsAt: z.iso.datetime({ offset: true }).optional(),
  price: z.coerce.number().positive().max(9999999999.99).optional(),
}).refine(
  (v) => v.startsAt !== undefined || v.endsAt !== undefined || v.price !== undefined,
  { message: "At least one slot field is required" },
);

export const courtSlotLockSchema = z.strictObject({
  reason: z.string().trim().min(3).max(255).optional(),
});

export const batchUpdatePricingSchema = z.object({
  price: z.coerce.number().positive().max(9999999999.99),
  fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  toDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  startHour: z.number().int().min(0).max(23).optional(),
  endHour: z.number().int().min(1).max(24).optional(),
});

export const updateOwnerProfileSchema = z.object({
  displayName: z.string().trim().max(80).optional(),
  phone: z.string().trim().max(24).transform(normalizePhone).pipe(z.string().regex(/^0[35789]\d{8}$/, "Invalid Vietnamese mobile number")).optional(),
  bio: z.string().trim().max(500).optional(),
}).refine(
  (v) => v.displayName !== undefined || v.phone !== undefined || v.bio !== undefined,
  { message: "At least one profile field is required" },
);

const hhmmRegex = /^([01]\d|2[0-3]):[0-5]\d$/;
export const calendarDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const time = Date.parse(`${value}T00:00:00Z`);
    return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
  }, "Invalid calendar date");

export const ownerCourtsQuerySchema = z.strictObject({
  from: calendarDateSchema.optional(),
  to: calendarDateSchema.optional(),
}).refine((value) => !value.from || !value.to || value.from <= value.to, {
  message: "from must not be after to",
});

export const courtScheduleSchema = z.strictObject({
  enabled: z.boolean(),
  days: z.array(z.strictObject({
    dayOfWeek: z.number().int().min(0).max(6), // Sunday = 0
    openTime: z.string().regex(hhmmRegex),
    closeTime: closeTimeSchema,
    durationMinutes: z.number().int().min(15).max(240),
    price: z.number().int().positive().max(9999999999),
  }).refine((day) => day.closeTime > day.openTime, "closeTime must be after openTime")).max(7)
    .refine((days) => new Set(days.map((day) => day.dayOfWeek)).size === days.length, "Duplicate weekday"),
  closedDates: z.array(calendarDateSchema).max(366)
    .refine((dates) => new Set(dates).size === dates.length, "Duplicate closed date"),
}).refine((config) => !config.enabled || config.days.length > 0,
  "Enabled schedule requires at least one weekday");

export const autoGenerateWeekSlotsSchema = z.strictObject({
  startDate: calendarDateSchema.optional(),
  days: z.number().int().min(1).max(7).default(7),
});
