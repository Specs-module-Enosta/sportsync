import { z } from "zod";
import { vietnamDay } from "../../public/public-venues/public-venues.schema.js";

export const matchIdSchema = z.uuid();
export const openMatchesQuerySchema = z.strictObject({
  sport: z.enum(["BADMINTON", "PICKLEBALL", "FOOTBALL"]).optional(),
  date: z.string().refine((value) => vietnamDay(value) !== null, "Invalid calendar date").optional(),
});
export type OpenMatchesQuery = z.infer<typeof openMatchesQuerySchema>;
export const ownerBookingsQuerySchema = z.strictObject({
  date: z.string().refine((value) => vietnamDay(value) !== null, "Invalid calendar date").optional(),
});
export type OwnerBookingsQuery = z.infer<typeof ownerBookingsQuerySchema>;
const playerCounts = {
  minPlayers: z.number().int().min(1).max(100),
  maxPlayers: z.number().int().min(1).max(100),
};
const validPlayerCounts = (value: { minPlayers: number; maxPlayers: number }) =>
  value.minPlayers <= value.maxPlayers;
const teamDetails = {
  teamName: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(500).optional(),
  playType: z.enum(["FIND_PLAYERS", "FRIENDLY"]).optional(),
  level: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED", "ANY"]).optional(),
};
export const createPartnerMatchSchema = z.strictObject({
  courtSlotId: z.uuid().optional(),
  courtSlotIds: z.array(z.uuid()).min(1).max(6).optional(),
  ...teamDetails,
  ...playerCounts,
}).refine(validPlayerCounts)
  .refine((value) => Boolean(value.courtSlotId) || Boolean(value.courtSlotIds?.length));
export const createManualMatchSchema = z.strictObject({
  locationType: z.literal("MANUAL"),
  sportCode: z.enum(["FOOTBALL", "PICKLEBALL", "BADMINTON"]),
  locationName: z.string().trim().min(2).max(120),
  locationAddress: z.string().trim().min(2).max(300),
  startsAt: z.iso.datetime({ offset: true }),
  endsAt: z.iso.datetime({ offset: true }),
  courtPrice: z.number().int().positive().max(2_147_483_647),
  ...teamDetails,
  ...playerCounts,
}).refine(validPlayerCounts)
  .refine((value) => Date.parse(value.endsAt) > Date.parse(value.startsAt));
export const createMatchSchema = z.union([createPartnerMatchSchema, createManualMatchSchema]);
export type CreateMatchInput = z.infer<typeof createMatchSchema>;
export const createGuestBookingSchema = z.strictObject({
  courtSlotId: z.uuid(),
  guestName: z.string().trim().min(2).max(120),
  guestPhone: z.string().trim().regex(/^0(3|5|7|8|9)\d{8}$/, "Invalid Vietnamese phone number"),
  note: z.string().trim().max(500).optional(),
  paymentMethod: z.enum(["CASH", "BANK_TRANSFER"]),
  paymentStatus: z.enum(["UNCOLLECTED", "COLLECTED"]),
});
export const collectBookingPaymentSchema = z.strictObject({
  paymentMethod: z.enum(["CASH", "BANK_TRANSFER"]),
  note: z.string().trim().max(500).optional(),
});
export const bookingRefundRecordSchema = z.strictObject({
  method: z.enum(["CASH", "BANK_TRANSFER"]),
  reference: z.string().trim().min(3).max(120),
  note: z.string().trim().max(500).optional(),
});
export const cancelOwnerBookingSchema = z.strictObject({
  reason: z.string().trim().min(3).max(255),
  refund: bookingRefundRecordSchema.optional(),
});
export const walletPaymentSchema = z.object({
  kind: z.enum(["DEPOSIT", "SETTLEMENT"]),
}).strict();
export const reasonSchema = z.object({ reason: z.string().trim().min(3).max(255) }).strict();
export const decisionSchema = z.object({
  decision: z.enum(["APPROVED", "REJECTED"]),
  reason: z.string().trim().min(3).max(255).optional(),
}).strict().refine((value) => value.decision !== "REJECTED" || Boolean(value.reason));
export const sportConfigSchema = z.object({
  defaultDepositAmount: z.number().int().positive().max(1_000_000_000),
  cutoffMinutes: z.number().int().positive().max(10_080),
  settlementTimeoutMinutes: z.number().int().positive().max(1_440),
  holdMinutes: z.number().int().positive().max(1_440),
}).strict().partial().refine((value) => Object.keys(value).length > 0);
export const webhookSchema = z.object({
  code: z.string(),
  success: z.boolean(),
  data: z.object({
    orderCode: z.number().int().positive(),
    amount: z.number().int().positive(),
    currency: z.string(),
    paymentLinkId: z.string(),
    reference: z.string().min(1).max(100),
  }).passthrough(),
  signature: z.string(),
}).passthrough();
