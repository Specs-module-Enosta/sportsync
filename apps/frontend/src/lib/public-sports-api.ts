const API_BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

export type PublicSportCode = "FOOTBALL" | "PICKLEBALL" | "BADMINTON";

export interface PublicSportConfig {
  code: PublicSportCode;
  name: string;
  defaultDepositAmount: number;
  holdMinutes: number;
  cutoffMinutes: number;
  settlementTimeoutMinutes: number;
}

const SPORT_CODES: PublicSportCode[] = ["FOOTBALL", "PICKLEBALL", "BADMINTON"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function positiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function parseSport(value: unknown): PublicSportConfig {
  if (!isRecord(value) ||
    !SPORT_CODES.includes(value.code as PublicSportCode) ||
    typeof value.name !== "string" ||
    !positiveInteger(value.defaultDepositAmount) ||
    !positiveInteger(value.holdMinutes) ||
    !positiveInteger(value.cutoffMinutes) ||
    !positiveInteger(value.settlementTimeoutMinutes)) {
    throw new Error("Dữ liệu cấu hình môn không hợp lệ.");
  }
  return value as unknown as PublicSportConfig;
}

export async function getPublicSports(signal?: AbortSignal): Promise<PublicSportConfig[]> {
  const response = await fetch(`${API_BASE}/public/sports`, { signal });
  if (!response.ok) {
    throw new Error(`Không thể tải cấu hình môn (${response.status}).`);
  }
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error("Dữ liệu cấu hình môn không hợp lệ.");
  }
  if (!isRecord(body) || !Array.isArray(body.sports)) {
    throw new Error("Dữ liệu cấu hình môn không hợp lệ.");
  }
  return body.sports.map(parseSport);
}

export async function getPublicSportConfig(
  code: string,
  signal?: AbortSignal,
): Promise<PublicSportConfig> {
  const sports = await getPublicSports(signal);
  const match = sports.find((sport) => sport.code === code);
  if (!match) throw new Error("Môn thể thao không còn hoạt động hoặc chưa được cấu hình.");
  return match;
}
