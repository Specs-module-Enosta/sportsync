import { z } from "zod";

export const PUBLIC_SPORTS = ["BADMINTON", "PICKLEBALL", "FOOTBALL"] as const;

export const publicTeamQuerySchema = z.strictObject({
  search: z.string().trim().max(100).optional(),
  sport: z.enum(PUBLIC_SPORTS).optional(),
});

export type PublicTeamQuery = z.infer<typeof publicTeamQuerySchema>;

export const publicTeamIdSchema = z.uuid();

const coordinate = z.string().regex(/^-?\d+(?:\.\d+)?$/).transform(Number);

export const publicSosQuerySchema = z.strictObject({
  sport: z.enum(PUBLIC_SPORTS).optional(),
  radius: z.enum(["2", "5", "10"]).transform(Number).optional(),
  lat: coordinate.pipe(z.number().finite().min(-90).max(90)).optional(),
  lng: coordinate.pipe(z.number().finite().min(-180).max(180)).optional(),
}).refine((query) => (query.lat === undefined) === (query.lng === undefined));

export type PublicSosQuery = z.infer<typeof publicSosQuerySchema>;
