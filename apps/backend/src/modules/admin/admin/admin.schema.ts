import { z } from "zod";

const search = z.string().trim().max(100).optional().default("");
const note = z.string().trim().min(1).max(500);

export const adminPlayersQuerySchema = z.strictObject({
  search,
  status: z.enum(["ALL", "ACTIVE", "LOCKED"]).optional().default("ALL"),
});

export const adminPlayerStatusSchema = z.strictObject({
  action: z.enum(["LOCK", "UNLOCK"]),
  note,
});

export const adminTeamsQuerySchema = z.strictObject({
  search,
  status: z.enum(["ALL", "DRAFT", "OPEN", "PENDING_SETTLEMENT", "CONFIRMED", "CANCELLED"]).optional().default("ALL"),
});

export const adminTeamVisibilitySchema = z.strictObject({
  action: z.enum(["HIDE", "RESTORE"]),
  note,
});

export const adminTransactionsQuerySchema = z.strictObject({
  search,
  type: z.enum(["ALL", "PAYMENT", "REFUND"]).optional().default("ALL"),
});

export const adminRefundReconcileSchema = z.strictObject({
  action: z.enum(["REQUEST", "RESOLVE"]),
  note,
});

export const adminTrustScoreQuerySchema = z.strictObject({ search });

export const adminAppealDecisionSchema = z.strictObject({
  decision: z.enum(["ACCEPT", "REJECT"]),
  note,
});

export const adminReviewsQuerySchema = z.strictObject({
  search,
  status: z.enum(["ALL", "VISIBLE", "APPROVED", "HIDDEN"]).optional().default("ALL"),
});

export const adminReviewModerationSchema = z.strictObject({
  action: z.enum(["HIDE", "KEEP"]),
  note,
});

export const adminReportsQuerySchema = z.strictObject({
  search,
  status: z.enum(["ALL", "PENDING", "UNDER_VERIFICATION", "CLOSED"]).optional().default("ALL"),
});

export const adminReportStatusSchema = z.strictObject({
  status: z.enum(["UNDER_VERIFICATION", "CLOSED"]),
  note,
});

export const createViolationReportSchema = z.strictObject({
  reportedUserId: z.uuid(),
  matchRoomId: z.uuid().nullable().optional(),
  category: z.enum(["NO_SHOW", "FAKE_ATTENDANCE", "HARASSMENT", "PAYMENT", "OTHER"]),
  description: z.string().trim().min(10).max(2000),
});

export const createReputationAppealSchema = z.strictObject({
  reputationEventId: z.uuid(),
  reason: z.string().trim().min(10).max(1000),
  evidence: z.string().trim().max(2000).optional(),
});

export const venueModerationSchema = z.strictObject({
  note,
});

const supportEmail = z.string().trim().max(255).refine(
  (value) => value === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
  "Invalid support email",
);

const maintenanceDate = z.iso.datetime({ offset: true }).nullable();

export const platformSettingsValuesSchema = z.strictObject({
  systemName: z.string().trim().min(1).max(120),
  supportEmail,
  supportPhone: z.string().trim().max(30),
  maintenanceStartAt: maintenanceDate,
  maintenanceEndAt: maintenanceDate,
  maintenanceMessage: z.string().trim().max(2000),
  paymentTimeoutMinutes: z.number().int().min(1).max(1440).nullable(),
  withdrawalCutoffHours: z.number().int().min(0).max(720).nullable(),
  bookingCancelCutoffHours: z.number().int().min(0).max(720).nullable(),
  sosPostingFee: z.number().int().min(0).max(1_000_000),
  cancellationPolicy: z.string().trim().max(5000),
});

export const adminSettingsUpdateSchema = z.strictObject({
  action: z.enum(["SAVE_DRAFT", "APPLY"]),
  note: z.string().trim().max(500).optional(),
  values: platformSettingsValuesSchema,
}).superRefine((input, ctx) => {
  if (input.action === "APPLY" && !input.note?.trim()) {
    ctx.addIssue({ code: "custom", path: ["note"], message: "A note is required when applying settings" });
  }
});

export const adminAuditQuerySchema = z.strictObject({
  search,
  entityType: z.string().trim().max(40).optional().default(""),
  action: z.string().trim().max(60).optional().default(""),
});

export const adminBroadcastSchema = z.strictObject({
  audience: z.enum(["ALL", "PLAYER", "VENUE_OWNER", "ADMIN"]),
  title: z.string().trim().min(1).max(160),
  body: z.string().trim().min(1).max(2000),
  note: z.string().trim().max(500).optional(),
});

export const adminMaintenanceSchema = z.strictObject({
  startAt: z.iso.datetime({ offset: true }),
  endAt: z.iso.datetime({ offset: true }),
  message: z.string().trim().min(1).max(2000),
  note,
}).superRefine((input, ctx) => {
  if (new Date(input.endAt) <= new Date(input.startAt)) {
    ctx.addIssue({ code: "custom", path: ["endAt"], message: "Maintenance end must be after start" });
  }
});
