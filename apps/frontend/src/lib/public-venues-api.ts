import { todayVietnamDate } from "./courts-api";
import { validUuid } from "./matches-api";
import type { MatchFormat } from "./create-team-draft";

const API_BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");
const DATE_PATTERN = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export type PublicVenueSport = "BADMINTON" | "PICKLEBALL" | "FOOTBALL";

export interface PublicVenue {
  id: string;
  name: string;
  address: string;
  areaName: string;
  city: string;
  latitude: number | null;
  longitude: number | null;
  imageUrl: string | null;
  courtCount: number;
  availableSlotCount: number;
  minPrice: number;
  sports: { code: string; name: string }[];
}

export interface PublicVenueSlot {
  id: string;
  courtId: string;
  courtName: string;
  sportCode: string;
  sportName: string;
  matchFormats: string[];
  cutoffMinutes: number | null;
  startsAt: string;
  endsAt: string;
  price: number;
}

export interface PublicVenueDetails {
  id: string;
  name: string;
  address: string;
  areaName: string;
  city: string;
  imageUrl: string | null;
  slots: PublicVenueSlot[];
}

export class VenueApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
  }
}

export interface PublicVenueFilters {
  date: string;
  sport?: PublicVenueSport;
  format?: MatchFormat;
  search?: string;
  area?: string;
  from?: string;
  to?: string;
}

export function todayVietnamVenueDate(): string {
  return todayVietnamDate();
}

export function validVenueDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function validatePublicVenueFilters(filters: PublicVenueFilters): string | null {
  if (!validVenueDate(filters.date)) return "Ngày tìm sân không hợp lệ.";
  if (filters.search && filters.search.trim().length > 100) return "Tìm kiếm tối đa 100 ký tự.";
  if (filters.area && filters.area.trim().length > 120) return "Khu vực tối đa 120 ký tự.";
  if (filters.from && !TIME_PATTERN.test(filters.from)) return "Giờ bắt đầu không hợp lệ.";
  if (filters.to && !TIME_PATTERN.test(filters.to)) return "Giờ kết thúc không hợp lệ.";
  if (filters.from && filters.to && filters.from >= filters.to) {
    return "Giờ kết thúc phải sau giờ bắt đầu.";
  }
  return null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function parseVenue(value: unknown): PublicVenue {
  if (!isRecord(value) || typeof value.id !== "string" || !validUuid(value.id)) {
    throw new Error("Dữ liệu sân đối tác không hợp lệ.");
  }
  for (const field of ["name", "address", "areaName", "city"]) {
    if (typeof value[field] !== "string") throw new Error("Dữ liệu sân đối tác không hợp lệ.");
  }
  for (const field of ["courtCount", "availableSlotCount", "minPrice"]) {
    if (typeof value[field] !== "number" || !Number.isSafeInteger(value[field]) || value[field] < 0) {
      throw new Error("Dữ liệu sân đối tác không hợp lệ.");
    }
  }
  if (!Array.isArray(value.sports) || !value.sports.every((sport) =>
    isRecord(sport) && typeof sport.code === "string" && typeof sport.name === "string"
  )) {
    throw new Error("Dữ liệu sân đối tác không hợp lệ.");
  }
  const { latitude, longitude } = value;
  const imageUrl = value.imageUrl;
  if (imageUrl !== null && imageUrl !== undefined && typeof imageUrl !== "string") {
    throw new Error("Dá»¯ liá»‡u sÃ¢n Ä‘á»‘i tÃ¡c khÃ´ng há»£p lá»‡.");
  }
  const validLatitude = latitude === null || latitude === undefined ||
    (typeof latitude === "number" && Number.isFinite(latitude) && latitude >= -90 && latitude <= 90);
  const validLongitude = longitude === null || longitude === undefined ||
    (typeof longitude === "number" && Number.isFinite(longitude) && longitude >= -180 && longitude <= 180);
  if (!validLatitude || !validLongitude) {
    throw new Error("Dữ liệu sân đối tác không hợp lệ.");
  }
  return {
    ...(value as unknown as PublicVenue),
    latitude: typeof latitude === "number" ? latitude : null,
    longitude: typeof longitude === "number" ? longitude : null,
    imageUrl: typeof imageUrl === "string" ? imageUrl : null,
  };
}

async function readError(response: Response, fallback: string): Promise<never> {
  let message = fallback;
  try {
    const body: unknown = await response.json();
    if (isRecord(body) && typeof body.error === "string") message = body.error;
  } catch {
    // Keep the status-based message for non-JSON errors.
  }
  throw new VenueApiError(message, response.status);
}

export async function getPublicVenueDetails(
  id: string,
  date: string,
  signal?: AbortSignal,
): Promise<PublicVenueDetails> {
  if (!validUuid(id) || !validVenueDate(date)) throw new Error("Sân hoặc ngày không hợp lệ.");
  const response = await fetch(`${API_BASE}/public/venues/${id}?date=${date}`, { signal });
  if (!response.ok) return readError(response, `Không thể tải chi tiết sân (${response.status}).`);
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error("Dữ liệu chi tiết sân không hợp lệ.");
  }
  if (!isRecord(body) || body.date !== date || !isRecord(body.venue)) {
    throw new Error("Dữ liệu chi tiết sân không hợp lệ.");
  }
  const venue = body.venue;
  if (venue.id !== id || !["name", "address", "areaName", "city"].every((field) =>
    typeof venue[field] === "string") || !Array.isArray(venue.slots)) {
    throw new Error("Dữ liệu chi tiết sân không hợp lệ.");
  }
  const slots = venue.slots.map((slot: unknown): PublicVenueSlot => {
    if (!isRecord(slot) || !validUuid(slot.id as string) || !validUuid(slot.courtId as string) ||
      !["courtName", "sportCode", "sportName", "startsAt", "endsAt"].every((field) =>
        typeof slot[field] === "string") ||
      !Number.isFinite(Date.parse(slot.startsAt as string)) ||
      !Number.isFinite(Date.parse(slot.endsAt as string)) ||
      (slot.cutoffMinutes !== null &&
        (typeof slot.cutoffMinutes !== "number" || !Number.isSafeInteger(slot.cutoffMinutes) || slot.cutoffMinutes <= 0)) ||
      typeof slot.price !== "number" || !Number.isSafeInteger(slot.price) || slot.price <= 0 ||
      (slot.matchFormats !== undefined &&
        (!Array.isArray(slot.matchFormats) || !slot.matchFormats.every((value) => typeof value === "string")))) {
      throw new Error("Dữ liệu khung giờ không hợp lệ.");
    }
    return {
      ...(slot as unknown as PublicVenueSlot),
      matchFormats: Array.isArray(slot.matchFormats)
        ? (slot.matchFormats as string[]).filter((value) => typeof value === "string") : [],
    };
  });
  return { id, name: venue.name as string, address: venue.address as string,
    areaName: venue.areaName as string, city: venue.city as string,
    imageUrl: typeof venue.imageUrl === "string" && venue.imageUrl ? venue.imageUrl : null, slots };
}

export interface DirectBookingResult {
  id: string;
  status: "CONFIRMED";
  paymentStatus: "COLLECTED";
  paymentMethod: "WALLET";
  walletBalance: number;
}

export async function createDirectBooking(courtSlotId: string): Promise<DirectBookingResult> {
  if (!validUuid(courtSlotId)) throw new Error("Khung giờ không hợp lệ.");
  const response = await fetch(`${API_BASE}/bookings/direct`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ courtSlotId }),
  });
  if (!response.ok) return readError(response, `Không thể đặt sân (${response.status}).`);
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error("Phản hồi đặt sân không hợp lệ.");
  }
  if (!isRecord(body) || !isRecord(body.booking) || !validUuid(body.booking.id as string) ||
    body.booking.status !== "CONFIRMED" || body.booking.paymentStatus !== "COLLECTED" ||
    body.booking.paymentMethod !== "WALLET" ||
    typeof body.booking.walletBalance !== "number" || !Number.isFinite(body.booking.walletBalance) ||
    body.booking.walletBalance < 0) {
    throw new Error("Phản hồi đặt sân không hợp lệ. Vui lòng kiểm tra lịch đặt trước khi thử lại.");
  }
  return {
    id: body.booking.id as string,
    status: "CONFIRMED",
    paymentStatus: "COLLECTED",
    paymentMethod: "WALLET",
    walletBalance: body.booking.walletBalance,
  };
}

export async function getPublicVenues(
  filters: PublicVenueFilters,
  signal?: AbortSignal,
): Promise<PublicVenue[]> {
  const invalid = validatePublicVenueFilters(filters);
  if (invalid) throw new Error(invalid);
  const query = new URLSearchParams({ date: filters.date });
  if (filters.sport) query.set("sport", filters.sport);
  if (filters.format) query.set("format", filters.format);
  if (filters.search?.trim()) query.set("search", filters.search.trim());
  if (filters.area?.trim()) query.set("area", filters.area.trim());
  if (filters.from) query.set("from", filters.from);
  if (filters.to) query.set("to", filters.to);
  const response = await fetch(`${API_BASE}/public/venues?${query}`, { signal });
  if (!response.ok) {
    let message = `Không thể tải danh sách sân (${response.status}).`;
    try {
      const body: unknown = await response.json();
      if (isRecord(body) && typeof body.error === "string") message = body.error;
    } catch {
      // Keep the HTTP status when no JSON error is returned.
    }
    throw new Error(message);
  }
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error("Dữ liệu sân đối tác không hợp lệ.");
  }
  if (!isRecord(body) || body.date !== filters.date || !Array.isArray(body.venues)) {
    throw new Error("Dữ liệu sân đối tác không hợp lệ.");
  }
  return body.venues.map(parseVenue);
}
