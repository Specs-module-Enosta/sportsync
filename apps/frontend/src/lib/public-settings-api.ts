const API_BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

export interface PublicSettings {
  systemName: string;
  supportEmail: string;
  supportPhone: string;
  maintenanceActive: boolean;
  maintenanceMessage: string;
  maintenanceStartAt: string | null;
  maintenanceEndAt: string | null;
  paymentTimeoutMinutes: number | null;
  withdrawalCutoffHours: number | null;
  bookingCancelCutoffHours: number | null;
  cancellationPolicy: string;
}

export async function getPublicSettings(signal?: AbortSignal): Promise<PublicSettings> {
  const response = await fetch(`${API_BASE}/public/settings`, { signal });
  if (!response.ok) throw new Error(`Không thể tải cấu hình hệ thống (${response.status}).`);
  const body: unknown = await response.json();
  if (!body || typeof body !== "object" || !("settings" in body) || !body.settings || typeof body.settings !== "object") {
    throw new Error("Dữ liệu cấu hình hệ thống không hợp lệ.");
  }
  return body.settings as PublicSettings;
}
