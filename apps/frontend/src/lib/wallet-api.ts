import { validUuid } from "./matches-api";

const API_BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

export const TOPUP_MIN_AMOUNT = 10_000;
export const TOPUP_MAX_AMOUNT = 10_000_000;

export interface WalletInfo {
  id: string | null;
  balance: number;
  currency: "VND";
  totalTopupThisMonth: number;
}

export interface Topup {
  id: string;
  amount: number;
  orderCode: number;
  status: string;
  checkoutUrl: string | null;
  qrCode: string | null;
  expiresAt: string;
  paidAt: string | null;
  createdAt: string;
  description: string;
}

export interface WalletTransaction {
  id: string;
  transactionType: string;
  direction: "CREDIT" | "DEBIT";
  amount: number;
  status: string;
  description: string | null;
  createdAt: string;
  completedAt: string | null;
}

export interface WalletSummary {
  wallet: WalletInfo;
  pendingTopup: Topup | null;
  transactions: WalletTransaction[];
}

export interface TopupResult {
  topup: Topup;
  paymentProviderUnavailable?: boolean;
}

export function formatVnd(amount: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(amount)}đ`;
}

export function parseVndDigits(value: string): number | null {
  const digits = value.replace(/[^\d]/g, "");
  if (!digits) return null;
  const amount = Number(digits);
  return Number.isSafeInteger(amount) ? amount : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isIsoDate(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

function isValidWallet(value: unknown): value is WalletInfo {
  return isRecord(value) &&
    (value.id === null || (typeof value.id === "string" && validUuid(value.id))) &&
    typeof value.balance === "number" && Number.isFinite(value.balance) && value.balance >= 0 &&
    value.currency === "VND" &&
    typeof value.totalTopupThisMonth === "number" &&
    Number.isFinite(value.totalTopupThisMonth) && value.totalTopupThisMonth >= 0;
}

function isValidTopup(value: unknown): value is Topup {
  return isRecord(value) &&
    typeof value.id === "string" && validUuid(value.id) &&
    typeof value.amount === "number" && Number.isInteger(value.amount) && value.amount > 0 &&
    typeof value.orderCode === "number" && Number.isSafeInteger(value.orderCode) && value.orderCode >= 0 &&
    typeof value.status === "string" && value.status.length > 0 &&
    isNullableString(value.checkoutUrl) && isNullableString(value.qrCode) &&
    isIsoDate(value.expiresAt) && isIsoDate(value.createdAt) &&
    (value.paidAt === null || isIsoDate(value.paidAt)) &&
    typeof value.description === "string";
}

function isValidTransaction(value: unknown): value is WalletTransaction {
  return isRecord(value) &&
    typeof value.id === "string" && validUuid(value.id) &&
    typeof value.transactionType === "string" &&
    (value.direction === "CREDIT" || value.direction === "DEBIT") &&
    typeof value.amount === "number" && Number.isFinite(value.amount) && value.amount >= 0 &&
    typeof value.status === "string" &&
    isNullableString(value.description) &&
    isIsoDate(value.createdAt) &&
    (value.completedAt === null || isIsoDate(value.completedAt));
}

async function request<T>(path: string, method = "GET", payload?: object, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    method,
    credentials: "include",
    ...(payload ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) } : {}),
    signal,
  });
  if (!response.ok) {
    let message = `Không thể thực hiện yêu cầu (${response.status}).`;
    try {
      const body: unknown = await response.json();
      if (body && typeof body === "object") {
        if ("error" in body && typeof body.error === "string") message = body.error;
        else if ("message" in body && typeof body.message === "string") message = body.message;
      }
    } catch { /* HTTP status remains available when the body is not JSON. */ }
    throw new Error(message);
  }
  const body: unknown = await response.json();
  if (!isRecord(body)) throw new Error("Dữ liệu máy chủ không hợp lệ.");
  return body as T;
}

function validateTopupPayload(body: unknown): Topup {
  if (!isRecord(body) || !isValidTopup(body.topup)) {
    throw new Error("Dữ liệu giao dịch nạp tiền không hợp lệ.");
  }
  return body.topup;
}

export async function getWallet(signal?: AbortSignal): Promise<WalletSummary> {
  const data = await request<WalletSummary>("/wallets/me", "GET", undefined, signal);
  if (!isRecord(data) || !isValidWallet(data.wallet) || !Array.isArray(data.transactions) ||
      data.transactions.some((item) => !isValidTransaction(item)) ||
      (data.pendingTopup !== null && !isValidTopup(data.pendingTopup))) {
    throw new Error("Dữ liệu ví không hợp lệ.");
  }
  return data;
}

export async function createTopup(amount: number): Promise<TopupResult> {
  if (!Number.isInteger(amount) || amount < TOPUP_MIN_AMOUNT || amount > TOPUP_MAX_AMOUNT) {
    throw new Error(`Số tiền nạp phải là số nguyên từ ${formatVnd(TOPUP_MIN_AMOUNT)} đến ${formatVnd(TOPUP_MAX_AMOUNT)}.`);
  }
  const data = await request<TopupResult>("/wallets/topups", "POST", { amount });
  if (!isRecord(data) || !isValidTopup(data.topup) ||
      (data.paymentProviderUnavailable !== undefined && typeof data.paymentProviderUnavailable !== "boolean")) {
    throw new Error("Dữ liệu nạp tiền không hợp lệ.");
  }
  return {
    topup: data.topup,
    ...(data.paymentProviderUnavailable ? { paymentProviderUnavailable: true } : {}),
  };
}

export async function getTopup(id: string, signal?: AbortSignal): Promise<Topup> {
  if (!validUuid(id)) throw new Error("Mã giao dịch nạp tiền không hợp lệ.");
  const data = await request<{ topup: Topup }>(
    `/wallets/topups/${encodeURIComponent(id)}`, "GET", undefined, signal);
  return validateTopupPayload(data);
}

export async function retryTopupLink(id: string): Promise<Topup> {
  if (!validUuid(id)) throw new Error("Mã giao dịch nạp tiền không hợp lệ.");
  const data = await request<{ topup: Topup }>(
    `/wallets/topups/${encodeURIComponent(id)}/link`, "POST");
  return validateTopupPayload(data);
}
