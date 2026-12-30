const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

export const ACTIVE_USER_STATUSES = ["ACTIVE", "Active"] as const;

export function isActiveUserStatus(status: string): boolean {
  return (ACTIVE_USER_STATUSES as readonly string[]).includes(status);
}

export function vietnamDayStart(now = new Date()): Date {
  const local = new Date(now.getTime() + VN_OFFSET_MS);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - VN_OFFSET_MS);
}

export function clampReputation(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function reportStatusLabel(status: string): string {
  switch (status) {
    case "PENDING":
      return "Chờ xử lý";
    case "UNDER_VERIFICATION":
      return "Đang xác minh";
    case "CLOSED":
      return "Đã giải quyết";
    default:
      return status;
  }
}

export function refundNeedsReconciliation(refund: { status: string; reconciliationStatus: string }): boolean {
  return refund.status !== "COMPLETED" || refund.reconciliationStatus === "REQUESTED";
}
