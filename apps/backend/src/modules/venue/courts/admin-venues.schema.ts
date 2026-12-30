import { z } from "zod";

export const adminVenueQuerySchema = z.strictObject({
  status: z.enum(["ALL", "PENDING_REVIEW", "ACTIVE", "INACTIVE"]).default("PENDING_REVIEW"),
  search: z.string().trim().max(100).optional().default(""),
});

export const venueModerationSchema = z.strictObject({
  note: z.string().trim().min(1).max(500),
});

export const venueDecisionSchema = z.strictObject({
  decision: z.enum(["APPROVED", "REJECTED"]),
  reason: z.string().trim().min(1).max(500).optional(),
}).superRefine((input, ctx) => {
  if (input.decision === "REJECTED" && !input.reason) {
    ctx.addIssue({ code: "custom", path: ["reason"], message: "Reason is required for rejection" });
  }
});
