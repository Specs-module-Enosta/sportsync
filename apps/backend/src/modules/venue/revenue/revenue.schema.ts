import { z } from "zod";

export const revenueOverviewQuerySchema = z.strictObject({
  venueId: z.uuid(),
  month: z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/, "Invalid month"),
});

export const partnerConfirmSchema = z.strictObject({
  note: z.string().trim().max(500).optional(),
});

export const partnerDisputeSchema = z.strictObject({
  reason: z.string().trim().min(1).max(500),
});

export const adminStatementQuerySchema = z.strictObject({
  status: z.enum(["PENDING_PARTNER_CONFIRMATION", "DISPUTED", "CONFIRMED"]).optional(),
});

export const adminResolveSchema = z.strictObject({
  action: z.enum(["CONFIRM", "RETURN"]),
  note: z.string().trim().max(500).optional(),
}).superRefine((input, ctx) => {
  if (input.action === "RETURN" && !input.note) {
    ctx.addIssue({
      code: "custom",
      path: ["note"],
      message: "A note is required when returning a statement",
    });
  }
});
