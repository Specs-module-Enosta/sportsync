import { z } from "zod";

export const PUBLIC_SPORTS = ["BADMINTON", "PICKLEBALL", "FOOTBALL"] as const;

export const publicTeamQuerySchema = z.strictObject({
  search: z.string().trim().max(100).optional(),
  sport: z.enum(PUBLIC_SPORTS).optional(),
});

export type PublicTeamQuery = z.infer<typeof publicTeamQuerySchema>;

export const publicTeamIdSchema = z.uuid();

export const publicSosQuerySchema = z.strictObject({
  sport: z.enum(PUBLIC_SPORTS).optional(),
  radius: z.enum(["2", "5", "10"]).transform(Number).optional(),
});

export type PublicSosQuery = z.infer<typeof publicSosQuerySchema>;
