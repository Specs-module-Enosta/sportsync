import { eq } from "drizzle-orm";
import type { Db, Tx } from "../../../db/client.js";
import { platformSettings } from "../../../db/schema/index.js";

export type AppliedSettings = {
  systemName: string;
  supportEmail: string;
  supportPhone: string;
  maintenanceActive: boolean;
  maintenanceStartAt: Date | null;
  maintenanceEndAt: Date | null;
  maintenanceMessage: string;
  paymentTimeoutMinutes: number | null;
  withdrawalCutoffHours: number | null;
  bookingCancelCutoffHours: number | null;
  cancellationPolicy: string;
};

export const DEFAULT_SETTINGS: AppliedSettings = {
  systemName: "SportSync",
  supportEmail: "",
  supportPhone: "",
  maintenanceActive: false,
  maintenanceStartAt: null,
  maintenanceEndAt: null,
  maintenanceMessage: "",
  paymentTimeoutMinutes: null,
  withdrawalCutoffHours: null,
  bookingCancelCutoffHours: null,
  cancellationPolicy: "",
};

export async function getAppliedSettings(db: Db | Tx): Promise<AppliedSettings> {
  const [row] = await db.select().from(platformSettings).where(eq(platformSettings.id, true));
  if (!row) return DEFAULT_SETTINGS;
  return {
    systemName: row.systemName,
    supportEmail: row.supportEmail ?? "",
    supportPhone: row.supportPhone ?? "",
    maintenanceActive: row.maintenanceActive,
    maintenanceStartAt: row.maintenanceStartAt,
    maintenanceEndAt: row.maintenanceEndAt,
    maintenanceMessage: row.maintenanceMessage,
    paymentTimeoutMinutes: row.paymentTimeoutMinutes,
    withdrawalCutoffHours: row.withdrawalCutoffHours,
    bookingCancelCutoffHours: row.bookingCancelCutoffHours,
    cancellationPolicy: row.cancellationPolicy,
  };
}

export function maintenanceWindow(settings: AppliedSettings, now = new Date()) {
  const active = settings.maintenanceActive &&
    Boolean(settings.maintenanceStartAt && settings.maintenanceEndAt) &&
    now >= settings.maintenanceStartAt! && now <= settings.maintenanceEndAt!;
  return { active, message: active ? settings.maintenanceMessage || "Hệ thống đang bảo trì." : "" };
}

export function publicSettings(settings: AppliedSettings, now = new Date()) {
  const maintenance = maintenanceWindow(settings, now);
  return {
    systemName: settings.systemName,
    supportEmail: settings.supportEmail,
    supportPhone: settings.supportPhone,
    maintenanceActive: maintenance.active,
    maintenanceMessage: maintenance.message,
    maintenanceStartAt: settings.maintenanceStartAt ? settings.maintenanceStartAt.toISOString() : null,
    maintenanceEndAt: settings.maintenanceEndAt ? settings.maintenanceEndAt.toISOString() : null,
    paymentTimeoutMinutes: settings.paymentTimeoutMinutes,
    withdrawalCutoffHours: settings.withdrawalCutoffHours,
    bookingCancelCutoffHours: settings.bookingCancelCutoffHours,
    cancellationPolicy: settings.cancellationPolicy,
  };
}
