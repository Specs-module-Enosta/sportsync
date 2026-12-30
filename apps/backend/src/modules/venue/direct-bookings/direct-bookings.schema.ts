import { z } from "zod";

export const createDirectBookingSchema = z.strictObject({ courtSlotId: z.uuid() });
export const cancelDirectBookingSchema = z.strictObject({
  reason: z.string().trim().min(3).max(500).optional(),
});
