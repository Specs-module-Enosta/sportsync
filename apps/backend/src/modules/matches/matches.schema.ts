import { z } from "zod";

export const matchIdSchema = z.uuid();
export const createMatchSchema = z.object({
  courtSlotId: z.uuid(),
  minPlayers: z.number().int().min(1).max(100),
  maxPlayers: z.number().int().min(1).max(100),
}).strict().refine((value) => value.minPlayers <= value.maxPlayers);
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
