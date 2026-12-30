import { z } from "zod";

export const userIdSchema = z.uuid();

export const playerProfileSchema = z.strictObject({
  displayName: z.string().trim().min(1).max(80),
  bio: z.string().max(500),
  readyToPlay: z.boolean(),
});

export type PlayerProfileInput = z.infer<typeof playerProfileSchema>;
