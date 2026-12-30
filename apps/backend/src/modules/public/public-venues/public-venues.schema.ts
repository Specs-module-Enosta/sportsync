import { z } from "zod";

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

export function vietnamDay(date: string) {
  if (!datePattern.test(date)) return null;
  const midnight = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(midnight.getTime()) || midnight.toISOString().slice(0, 10) !== date) return null;
  const start = new Date(midnight.getTime() - 7 * 60 * 60_000);
  return { start, end: new Date(start.getTime() + 24 * 60 * 60_000) };
}

export const publicVenueQuerySchema = z.strictObject({
  search: z.string().trim().max(100).optional(),
  sport: z.enum(["BADMINTON", "PICKLEBALL", "FOOTBALL"]).optional(),
  format: z.enum(["1v1", "2v2", "5v5", "7v7", "11v11"]).optional(),
  area: z.string().trim().max(120).optional(),
  date: z.string().refine((value) => vietnamDay(value) !== null, "Invalid calendar date").optional(),
  from: z.string().regex(timePattern).optional(),
  to: z.string().regex(timePattern).optional(),
}).refine((value) => !value.from || !value.to || value.from < value.to, {
  message: "from must be before to",
});

export type PublicVenueQuery = z.infer<typeof publicVenueQuerySchema>;

export const publicVenueIdSchema = z.uuid();
export const publicVenueDetailQuerySchema = z.strictObject({
  date: z.string().refine((value) => vietnamDay(value) !== null, "Invalid calendar date"),
});
