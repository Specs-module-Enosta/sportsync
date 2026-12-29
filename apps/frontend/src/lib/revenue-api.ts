import { todayVietnamDate } from "./courts-api";
import { validUuid } from "./matches-api";

const API_BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");
const PERIOD_KEY_PATTERN = /^\d{4}-(0[1-9]|1[0-2])-(H1|H2)$/;
const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export type StatementStatus = "PENDING_PARTNER_CONFIRMATION" | "DISPUTED" | "CONFIRMED";
export type StatementResolution = "CONFIRMED" | "RETURNED";

export interface ReconciliationVenue {
  id: string;
  name: string;
  address: string;
  areaName: string;
  city: string;
  status: string;
  createdAt?: string;
}

export interface ReconciliationStatement {
  id: string;
  venueId: string;
  periodKey: string;
  code: string;
  periodStart: string;
  periodEnd: string;
  bookingCount: number;
  courtRevenue: number;
  serviceFeeRateBps: number;
  serviceFee: number;
  reconciliationAmount: number;
  status: StatementStatus;
  partnerNote: string | null;
  partnerActionAt: string | null;
  partnerActionByUserId: string | null;
  disputeReason: string | null;
  disputedAt: string | null;
  resolution: StatementResolution | null;
  resolutionNote: string | null;
  resolvedAt: string | null;
  resolvedByUserId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RevenuePeriod {
  periodKey: string;
  code: string;
  periodStart: string;
  periodEnd: string;
  ended: boolean;
  statement: ReconciliationStatement | null;
}

export interface RevenueOverview {
  venue: ReconciliationVenue;
  month: string;
  periods: RevenuePeriod[];
  history: ReconciliationStatement[];
}

export interface AdminRevenueStatement extends ReconciliationStatement {
  venueName: string;
  venueAreaName: string;
  venueCity: string;
  ownerEmail: string | null;
}

export const STATEMENT_STATUSES: StatementStatus[] = [
  "PENDING_PARTNER_CONFIRMATION",
  "DISPUTED",
  "CONFIRMED",
];

export function statementStatusLabel(status: StatementStatus): string {
  switch (status) {
    case "PENDING_PARTNER_CONFIRMATION":
      return "Chờ chủ sân xác nhận đối soát";
    case "DISPUTED":
      return "Chờ vận hành rà soát sai lệch";
    case "CONFIRMED":
      return "Đã xác nhận";
    default:
      return status;
  }
}

export function statementResolutionLabel(resolution: StatementResolution | null): string {
  switch (resolution) {
    case "CONFIRMED":
      return "Vận hành đã xác nhận lại";
    case "RETURNED":
      return "Vận hành đã trả về chủ sân";
    default:
      return "";
  }
}

export function isResolutionRelevant(statement: {
  status: StatementStatus;
  resolution: StatementResolution | null;
}): boolean {
  if (statement.resolution === "CONFIRMED") return statement.status === "CONFIRMED";
  if (statement.resolution === "RETURNED") return statement.status === "PENDING_PARTNER_CONFIRMATION";
  return false;
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function currentVietnamMonth(): string {
  return todayVietnamDate().slice(0, 7);
}

export function formatMonthLabel(month: string): string {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(month);
  if (!match) return month;
  return `Tháng ${Number(match[2])}/${match[1]}`;
}

export function periodRangeLabel(periodKey: string): string {
  const match = /^(\d{4})-(0[1-9]|1[0-2])-H([12])$/.exec(periodKey);
  if (!match) return periodKey;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (match[3] === "1") return `01–15/${pad2(month)}/${year}`;
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `16–${pad2(lastDay)}/${pad2(month)}/${year}`;
}

export function formatServiceFeeRate(bps: number): string {
  const percent = bps / 100;
  return `${Number.isInteger(percent) ? percent : percent.toFixed(2)}%`;
}

function invalid(): never {
  throw new Error("Dữ liệu đối soát doanh thu không hợp lệ.");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function isUuid(value: unknown): value is string {
  return typeof value === "string" && validUuid(value);
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isIsoString(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

function isNullableIso(value: unknown): value is string | null {
  return value === null || isIsoString(value);
}

function isStatus(value: unknown): value is StatementStatus {
  return value === "PENDING_PARTNER_CONFIRMATION" || value === "DISPUTED" || value === "CONFIRMED";
}

function parseStatement(value: unknown): ReconciliationStatement {
  if (!isRecord(value)) invalid();
  if (!isUuid(value.id) || !isUuid(value.venueId)) invalid();
  if (typeof value.periodKey !== "string" || !PERIOD_KEY_PATTERN.test(value.periodKey)) invalid();
  if (typeof value.code !== "string" || !value.code) invalid();
  if (!isIsoString(value.periodStart) || !isIsoString(value.periodEnd)) invalid();
  if (
    !isNonNegativeInteger(value.bookingCount) ||
    !isNonNegativeInteger(value.courtRevenue) ||
    !isNonNegativeInteger(value.serviceFeeRateBps) ||
    !isNonNegativeInteger(value.serviceFee) ||
    !isNonNegativeInteger(value.reconciliationAmount)
  ) {
    invalid();
  }
  if (!isStatus(value.status)) invalid();
  if (
    !isNullableString(value.partnerNote) ||
    !isNullableIso(value.partnerActionAt) ||
    !(value.partnerActionByUserId === null || isUuid(value.partnerActionByUserId)) ||
    !isNullableString(value.disputeReason) ||
    !isNullableIso(value.disputedAt) ||
    !isNullableString(value.resolutionNote) ||
    !isNullableIso(value.resolvedAt) ||
    !(value.resolvedByUserId === null || isUuid(value.resolvedByUserId))
  ) {
    invalid();
  }
  if (
    value.resolution !== null &&
    value.resolution !== "CONFIRMED" &&
    value.resolution !== "RETURNED"
  ) {
    invalid();
  }
  if (!isIsoString(value.createdAt) || !isIsoString(value.updatedAt)) invalid();
  return value as unknown as ReconciliationStatement;
}

function parseVenue(value: unknown): ReconciliationVenue {
  if (!isRecord(value) || !isUuid(value.id)) invalid();
  if (
    typeof value.name !== "string" ||
    typeof value.address !== "string" ||
    typeof value.areaName !== "string" ||
    typeof value.city !== "string" ||
    typeof value.status !== "string"
  ) {
    invalid();
  }
  if (value.createdAt !== undefined && !isIsoString(value.createdAt)) invalid();
  return value as unknown as ReconciliationVenue;
}

function parseOverview(value: unknown): RevenueOverview {
  if (!isRecord(value) || !Array.isArray(value.periods) || !Array.isArray(value.history)) invalid();
  if (typeof value.month !== "string" || !MONTH_PATTERN.test(value.month)) invalid();
  const venue = parseVenue(value.venue);
  const periods: RevenuePeriod[] = value.periods.map((raw) => {
    if (!isRecord(raw)) invalid();
    if (typeof raw.periodKey !== "string" || !PERIOD_KEY_PATTERN.test(raw.periodKey)) invalid();
    if (typeof raw.code !== "string" || !raw.code || typeof raw.ended !== "boolean") invalid();
    if (!isIsoString(raw.periodStart) || !isIsoString(raw.periodEnd)) invalid();
    const statement = raw.statement === null ? null : parseStatement(raw.statement);
    return {
      periodKey: raw.periodKey,
      code: raw.code,
      periodStart: raw.periodStart,
      periodEnd: raw.periodEnd,
      ended: raw.ended,
      statement,
    };
  });
  const history = value.history.map(parseStatement);
  return { venue, month: value.month, periods, history };
}

function parseAdminStatement(value: unknown): AdminRevenueStatement {
  const statement = parseStatement(value);
  if (
    !isRecord(value) ||
    typeof value.venueName !== "string" ||
    typeof value.venueAreaName !== "string" ||
    typeof value.venueCity !== "string" ||
    typeof value.ownerEmail !== "string"
  ) {
    invalid();
  }
  return {
    ...statement,
    venueName: value.venueName,
    venueAreaName: value.venueAreaName,
    venueCity: value.venueCity,
    ownerEmail: value.ownerEmail,
  };
}

function parseStatementEnvelope(value: unknown): ReconciliationStatement {
  if (!isRecord(value)) invalid();
  return parseStatement(value.statement);
}

async function request(path: string, method = "GET", payload?: object, signal?: AbortSignal): Promise<unknown> {
  const response = await fetch(`${API_BASE}${path}`, {
    method,
    credentials: "include",
    ...(payload !== undefined
      ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }
      : {}),
    signal,
  });
  if (!response.ok) {
    let message = `Không thể thực hiện yêu cầu (${response.status}).`;
    try {
      const body: unknown = await response.json();
      if (body && typeof body === "object" && "error" in body && typeof body.error === "string") {
        message = body.error;
      }
    } catch {
      // Keep the status fallback when the response is not JSON.
    }
    throw new Error(message);
  }
  try {
    return await response.json();
  } catch {
    throw new Error("Dữ liệu máy chủ không hợp lệ.");
  }
}

export async function getRevenueOverview(
  venueId: string,
  month: string,
  signal?: AbortSignal,
): Promise<RevenueOverview> {
  if (!validUuid(venueId) || !MONTH_PATTERN.test(month)) {
    throw new Error("Cụm sân hoặc tháng đối soát không hợp lệ.");
  }
  const query = new URLSearchParams({ venueId, month });
  const data = await request(`/revenue/overview?${query.toString()}`, "GET", undefined, signal);
  return parseOverview(data);
}

export async function confirmRevenueStatement(
  statementId: string,
  note?: string,
): Promise<ReconciliationStatement> {
  if (!validUuid(statementId)) throw new Error("Mã bảng kê không hợp lệ.");
  const trimmed = note?.trim();
  const data = await request(
    `/revenue/statements/${encodeURIComponent(statementId)}/confirm`,
    "POST",
    trimmed ? { note: trimmed } : {},
  );
  return parseStatementEnvelope(data);
}

export async function disputeRevenueStatement(
  statementId: string,
  reason: string,
): Promise<ReconciliationStatement> {
  if (!validUuid(statementId)) throw new Error("Mã bảng kê không hợp lệ.");
  const trimmed = reason.trim();
  if (!trimmed || trimmed.length > 500) {
    throw new Error("Vui lòng nhập lý do sai lệch từ 1 đến 500 ký tự.");
  }
  const data = await request(
    `/revenue/statements/${encodeURIComponent(statementId)}/dispute`,
    "POST",
    { reason: trimmed },
  );
  return parseStatementEnvelope(data);
}

export async function getAdminRevenueStatements(
  status?: StatementStatus,
  signal?: AbortSignal,
): Promise<AdminRevenueStatement[]> {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  const data = await request(`/admin/revenue/statements${query}`, "GET", undefined, signal);
  if (!isRecord(data) || !Array.isArray(data.statements)) invalid();
  return data.statements.map(parseAdminStatement);
}

export async function resolveAdminRevenueStatement(
  statementId: string,
  action: "CONFIRM" | "RETURN",
  note?: string,
): Promise<ReconciliationStatement> {
  if (!validUuid(statementId)) throw new Error("Mã bảng kê không hợp lệ.");
  const trimmed = note?.trim();
  if (action === "RETURN" && !trimmed) {
    throw new Error("Vui lòng nhập ghi chú khi trả bảng kê về chủ sân.");
  }
  if (trimmed && trimmed.length > 500) {
    throw new Error("Ghi chú tối đa 500 ký tự.");
  }
  const data = await request(
    `/admin/revenue/statements/${encodeURIComponent(statementId)}/resolve`,
    "POST",
    trimmed ? { action, note: trimmed } : { action },
  );
  return parseStatementEnvelope(data);
}
