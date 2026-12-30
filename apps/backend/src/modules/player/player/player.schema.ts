import { z } from "zod";

export const playerMatchIdSchema = z.uuid();

export const playerTeamsQuerySchema = z.object({
  scope: z.enum(["all", "upcoming", "history"]).default("all"),
});

export const playerSkillLevelSchema = z.strictObject({
  level: z.number().int().min(1).max(4),
});

export const playerSportCodeSchema = z.string().regex(/^[A-Z_]{2,30}$/, "Invalid sport code");

export const playerCheckinSchema = z.strictObject({
  token: z.string().trim().min(16).max(500),
});

export const playerWaitlistSchema = z.strictObject({
  matchRoomId: z.uuid(),
});

export const playerSosCreateSchema = z.strictObject({
  matchRoomId: z.uuid(),
  neededPlayers: z.number().int().min(1).max(10),
  radiusKm: z.union([z.literal(2), z.literal(5), z.literal(10)]),
  expectedFee: z.number().int().min(0).max(1_000_000),
});

export const playerBookingQuerySchema = z.object({
  bookingId: z.uuid().optional(),
});

export type PlayerSkillLevelInput = z.infer<typeof playerSkillLevelSchema>;
export type PlayerSosCreateInput = z.infer<typeof playerSosCreateSchema>;
