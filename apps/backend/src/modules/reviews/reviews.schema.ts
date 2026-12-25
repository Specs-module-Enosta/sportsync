import { z } from "zod";

export const createReviewSchema = z.strictObject({
  revieweeParticipantId: z.uuid(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional(),
  recommendedLevel: z.number().min(0).max(10).nullable().optional(),
});
