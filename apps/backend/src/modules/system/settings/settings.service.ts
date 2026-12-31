import { neon } from "@neondatabase/serverless";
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
  sosPostingFee: number;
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
  sosPostingFee: 10_000,
  cancellationPolicy: "",
};

const MAINTENANCE_CACHE_TTL_MS = 30_000;
let maintenanceCache: { databaseUrl: string; expiresAt: number; settings: AppliedSettings } | undefined;

export function invalidateMaintenanceCache(): void {
  maintenanceCache = undefined;
}

function parseTimestamp(value: unknown): Date | null {
  if (value instanceof Date) return value;
  if (typeof value !== "string" && typeof value !== "number") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function getMaintenanceSettings(databaseUrl: string): Promise<AppliedSettings> {
  const now = Date.now();
  if (maintenanceCache?.databaseUrl === databaseUrl && maintenanceCache.expiresAt > now) {
    return maintenanceCache.settings;
  }

  const rows = await neon(databaseUrl)`SELECT maintenance_active, maintenance_start_at,
    maintenance_end_at, maintenance_message FROM platform_settings WHERE id = true LIMIT 1`;
  const row = rows[0] as {
    maintenance_active?: boolean;
    maintenance_start_at?: unknown;
    maintenance_end_at?: unknown;
    maintenance_message?: string | null;
  } | undefined;
  const settings: AppliedSettings = row ? {
    ...DEFAULT_SETTINGS,
    maintenanceActive: Boolean(row.maintenance_active),
    maintenanceStartAt: parseTimestamp(row.maintenance_start_at),
    maintenanceEndAt: parseTimestamp(row.maintenance_end_at),
    maintenanceMessage: row.maintenance_message ?? "",
  } : DEFAULT_SETTINGS;

  maintenanceCache = { databaseUrl, expiresAt: now + MAINTENANCE_CACHE_TTL_MS, settings };
  return settings;
}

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
    sosPostingFee: row.sosPostingFee,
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
