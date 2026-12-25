import { z } from "zod";

export const createDirectBookingSchema = z.strictObject({ courtSlotId: z.uuid() });
