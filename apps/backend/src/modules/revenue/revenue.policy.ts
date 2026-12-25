export const SERVICE_FEE_RATE_BPS = 500;

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

export type StatementStatus = "PENDING_PARTNER_CONFIRMATION" | "DISPUTED" | "CONFIRMED";
export type StatementResolution = "CONFIRMED" | "RETURNED";

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function parsePeriodKey(periodKey: string): {
  year: number;
  month: number;
  half: "H1" | "H2";
} {
  const match = /^(\d{4})-(\d{2})-(H1|H2)$/.exec(periodKey);
  if (!match) throw new Error("Invalid reconciliation period");
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) throw new Error("Invalid reconciliation period");
  return { year, month, half: match[3] as "H1" | "H2" };
}

export function periodBounds(periodKey: string): { periodStart: Date; periodEnd: Date } {
  const { year, month, half } = parsePeriodKey(periodKey);
  const startDay = half === "H1" ? 1 : 16;
  const endYear = half === "H1" ? year : (month === 12 ? year + 1 : year);
  const endMonth = half === "H1" ? month : (month === 12 ? 1 : month + 1);
  const endDay = half === "H1" ? 16 : 1;
  return {
    periodStart: new Date(Date.UTC(year, month - 1, startDay) - VN_OFFSET_MS),
    periodEnd: new Date(Date.UTC(endYear, endMonth - 1, endDay) - VN_OFFSET_MS),
  };
}

export function monthRange(month: string): { monthStart: Date; monthEndExclusive: Date } {
  const match = /^(20\d{2})-(0[1-9]|1[0-2])$/.exec(month);
  if (!match) throw new Error("Invalid reconciliation month");
  const year = Number(match[1]);
  const monthNumber = Number(match[2]);
  return {
    monthStart: new Date(Date.UTC(year, monthNumber - 1, 1) - VN_OFFSET_MS),
    monthEndExclusive: new Date(Date.UTC(year, monthNumber, 1) - VN_OFFSET_MS),
  };
}

export function currentVietnamMonth(now = new Date()): string {
  const local = new Date(now.getTime() + VN_OFFSET_MS);
  return `${local.getUTCFullYear()}-${pad2(local.getUTCMonth() + 1)}`;
}

export function periodKeyForVietnamInstant(date: Date): string {
  const local = new Date(date.getTime() + VN_OFFSET_MS);
  const year = local.getUTCFullYear();
  const month = local.getUTCMonth() + 1;
  const day = local.getUTCDate();
  return `${year}-${pad2(month)}-${day <= 15 ? "H1" : "H2"}`;
}

export function statementCode(periodKey: string): string {
  const { year, month, half } = parsePeriodKey(periodKey);
  return `DS-${pad2(month)}${pad2(year % 100)}-${half === "H1" ? "01" : "02"}`;
}

export function computeServiceFee(courtRevenue: number): number {
  if (!Number.isSafeInteger(courtRevenue) || courtRevenue < 0) {
    throw new Error("Invalid court revenue");
  }
  const fee = Math.round((courtRevenue * SERVICE_FEE_RATE_BPS) / 10_000);
  if (!Number.isSafeInteger(fee) || fee < 0 || fee > courtRevenue) {
    throw new Error("Invalid service fee");
  }
  return fee;
}
