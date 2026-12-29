const API_BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

export interface OwnerProfile {
  id: string;
  email: string | null;
  username: string | null;
  phone: string | null;
  displayName: string;
  bio: string;
  role: string;
  status: string;
  createdAt: string;
}

export interface ActiveSport {
  id: number;
  code: string;
  name: string;
}

export interface OwnerVenue {
  id: string;
  name: string;
  address: string;
  areaName: string;
  city: string;
  latitude: number | null;
  longitude: number | null;
  imageUrl: string | null;
  status: string;
  createdAt?: string;
  openTime: string;
  closeTime: string;
}

export interface AdminVenue extends OwnerVenue {
  ownerEmail: string | null;
}

export interface OwnerCourtSlot {
  id: string;
  startsAt: string;
  endsAt: string;
  price: string;
  lockedAt?: string | null;
  lockReason?: string | null;
  outsideOpeningHours?: boolean;
  booking: {
    id: string;
    status: string;
    matchRoom: { id: string; status: string } | null;
  } | null;
  availability: "BOOKED" | "AVAILABLE" | "LOCKED";
}

export interface OwnerCourt {
  id: string;
  name: string;
  status: string;
  surfaceType: string | null;
  matchFormats: string[];
  venue: OwnerVenue;
  sport: ActiveSport;
  slots: OwnerCourtSlot[];
}

export function todayVietnamDate(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
}

export function vietnamDatePart(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(iso));
}

export function formatVietnamTimeRange(startsAt: string, endsAt: string): string {
  const fmt = new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Ho_Chi_Minh",
  });
  return `${fmt.format(new Date(startsAt))}–${fmt.format(new Date(endsAt))}`;
}

export function formatVnd(amount: number | string | null | undefined): string {
  const num = Number(amount ?? 0);
  if (!Number.isFinite(num)) return "0đ";
  return `${Math.round(num).toLocaleString("vi-VN")}đ`;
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
    } catch {
      // keep status fallback
    }
    throw new Error(message);
  }
  const body: unknown = await response.json();
  if (!body || typeof body !== "object" || !("data" in body)) {
    throw new Error("Dữ liệu máy chủ không hợp lệ.");
  }
  return (body as { data: T }).data;
}

export function getOwnerProfile(signal?: AbortSignal): Promise<OwnerProfile> {
  return request<OwnerProfile>("/courts/owner-profile", "GET", undefined, signal);
}

export function updateOwnerProfile(payload: {
  displayName?: string;
  phone?: string;
  bio?: string;
}): Promise<OwnerProfile> {
  return request<OwnerProfile>("/courts/owner-profile", "PATCH", payload);
}

export function getActiveSports(signal?: AbortSignal): Promise<ActiveSport[]> {
  return request<ActiveSport[]>("/courts/sports", "GET", undefined, signal);
}

export function getOwnerVenues(signal?: AbortSignal): Promise<OwnerVenue[]> {
  return request<OwnerVenue[]>("/courts/venues", "GET", undefined, signal);
}

export interface ResolvedVenueLocation {
  address: string;
  areaName: string;
  city: string;
  latitude: number;
  longitude: number;
}

export function resolveVenueLocation(
  payload: { query: string } | { latitude: number; longitude: number },
  signal?: AbortSignal,
): Promise<ResolvedVenueLocation> {
  return request<ResolvedVenueLocation>("/courts/location/resolve", "POST", payload, signal);
}

export function createVenue(payload: {
  name: string;
  address: string;
  areaName: string;
  city: string;
  latitude?: number;
  longitude?: number;
  openTime: string;
  closeTime: string;
  courts?: Array<{ sportId: number; count: number; matchFormats?: string[] }>;
}, image?: File): Promise<OwnerVenue> {
  if (image) {
    const form = new FormData();
    form.set("venue", JSON.stringify(payload));
    form.set("image", image);
    return requestFormData<OwnerVenue>("/courts/venues", form);
  }
  return request<OwnerVenue>("/courts/venues", "POST", payload);
}

async function requestFormData<T>(path: string, form: FormData): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, { method: "POST", credentials: "include", body: form });
  if (!response.ok) {
    let message = `KhÃ´ng thá»ƒ thá»±c hiá»‡n yÃªu cáº§u (${response.status}).`;
    try {
      const body: unknown = await response.json();
      if (body && typeof body === "object" && "error" in body && typeof body.error === "string") message = body.error;
    } catch {
      // keep status fallback
    }
    throw new Error(message);
  }
  const body: unknown = await response.json();
  if (!body || typeof body !== "object" || !("data" in body)) throw new Error("Dá»¯ liá»‡u mÃ¡y chá»§ khÃ´ng há»£p lá»‡.");
  return (body as { data: T }).data;
}

export function uploadVenueImage(venueId: string, image: File): Promise<OwnerVenue> {
  const form = new FormData();
  form.set("image", image);
  return requestFormData<OwnerVenue>(`/courts/venues/${encodeURIComponent(venueId)}/image`, form);
}

export function updateVenue(
  venueId: string,
  payload: {
    name?: string;
    address?: string;
    areaName?: string;
    city?: string;
    latitude?: number;
    longitude?: number;
    openTime?: string;
    closeTime?: string;
  },
): Promise<OwnerVenue> {
  return request<OwnerVenue>(`/courts/venues/${encodeURIComponent(venueId)}`, "PATCH", payload);
}

export function updateVenueStatus(
  venueId: string,
  status: "ACTIVE" | "CLOSED",
): Promise<OwnerVenue> {
  return request<OwnerVenue>(`/courts/venues/${encodeURIComponent(venueId)}/status`, "PATCH", { status });
}

export function deleteVenue(venueId: string): Promise<{ id: string; name: string }> {
  return request<{ id: string; name: string }>(`/courts/venues/${encodeURIComponent(venueId)}`, "DELETE");
}

export function createCourt(payload: {
  venueId: string;
  sportId: number;
  name: string;
  surfaceType?: string;
  matchFormats?: string[];
}): Promise<OwnerCourt> {
  return request<OwnerCourt>("/courts", "POST", payload);
}

export async function getPendingAdminVenues(signal?: AbortSignal): Promise<AdminVenue[]> {
  const response = await fetch(`${API_BASE}/admin/venues?status=PENDING_REVIEW`, {
    credentials: "include",
    signal,
  });
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    throw new Error(body && typeof body === "object" && "error" in body && typeof body.error === "string"
      ? body.error : `Không thể tải hồ sơ (${response.status}).`);
  }
  const body: unknown = await response.json();
  if (!body || typeof body !== "object" || !("venues" in body) || !Array.isArray(body.venues)) {
    throw new Error("Danh sách hồ sơ không hợp lệ.");
  }
  return body.venues as AdminVenue[];
}

export async function decideAdminVenue(
  id: string, decision: "APPROVED" | "REJECTED", reason?: string,
): Promise<OwnerVenue> {
  const response = await fetch(`${API_BASE}/admin/venues/${encodeURIComponent(id)}/decision`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ decision, ...(reason ? { reason } : {}) }),
  });
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    throw new Error(body && typeof body === "object" && "error" in body && typeof body.error === "string"
      ? body.error : `Không thể xử lý hồ sơ (${response.status}).`);
  }
  const body: unknown = await response.json();
  if (!body || typeof body !== "object" || !("venue" in body) || !body.venue) {
    throw new Error("Kết quả duyệt hồ sơ không hợp lệ.");
  }
  return body.venue as OwnerVenue;
}

export function getOwnerCourts(
  signal?: AbortSignal,
  range?: { from?: string; to?: string },
): Promise<OwnerCourt[]> {
  const params = new URLSearchParams();
  if (range?.from) params.set("from", range.from);
  if (range?.to) params.set("to", range.to);
  const query = params.size ? `?${params.toString()}` : "";
  return request<OwnerCourt[]>(`/courts/owner${query}`, "GET", undefined, signal);
}

export function ensureOwnerWeekSlots(
  signal?: AbortSignal,
): Promise<{ courtsProcessed: number; createdCount: number; skippedCount: number; startDate: string }> {
  return request<{ courtsProcessed: number; createdCount: number; skippedCount: number; startDate: string }>(
    "/courts/slots/ensure-week",
    "POST",
    {},
    signal,
  );
}

export function updateCourt(
  courtId: string,
  payload: {
    name?: string;
    sportId?: number;
    surfaceType?: string | null;
    matchFormats?: string[];
    status?: "ACTIVE" | "MAINTENANCE" | "INACTIVE";
  },
) {
  return request(`/courts/${encodeURIComponent(courtId)}`, "PATCH", payload);
}

export function deleteCourt(courtId: string): Promise<{ id: string; name: string }> {
  return request<{ id: string; name: string }>(`/courts/${encodeURIComponent(courtId)}`, "DELETE");
}

export function createCourtSlots(
  courtId: string,
  slots: Array<{ startsAt: string; endsAt: string; price: number }>,
) {
  return request(`/courts/${encodeURIComponent(courtId)}/slots`, "POST", { slots });
}

export function updateCourtSlot(
  courtId: string,
  slotId: string,
  payload: { startsAt?: string; endsAt?: string; price?: number },
) {
  return request(
    `/courts/${encodeURIComponent(courtId)}/slots/${encodeURIComponent(slotId)}`,
    "PATCH",
    payload,
  );
}

export function removeCourtSlot(courtId: string, slotId: string) {
  return request(
    `/courts/${encodeURIComponent(courtId)}/slots/${encodeURIComponent(slotId)}/remove`,
    "POST",
  );
}

export function lockCourtSlot(courtId: string, slotId: string, payload: { reason?: string } = {}) {
  return request(
    `/courts/${encodeURIComponent(courtId)}/slots/${encodeURIComponent(slotId)}/lock`,
    "POST",
    payload,
  );
}

export function unlockCourtSlot(courtId: string, slotId: string) {
  return request(
    `/courts/${encodeURIComponent(courtId)}/slots/${encodeURIComponent(slotId)}/unlock`,
    "POST",
  );
}

export function batchUpdateCourtPricing(
  courtId: string,
  payload: {
    price: number;
    fromDate?: string;
    toDate?: string;
    startHour?: number;
    endHour?: number;
  },
): Promise<{ updatedCount: number }> {
  return request<{ updatedCount: number }>(
    `/courts/${encodeURIComponent(courtId)}/pricing`,
    "PATCH",
    payload,
  );
}

export interface CourtScheduleDay {
  dayOfWeek: number;
  openTime: string;
  closeTime: string;
  durationMinutes: number;
  price: number;
}

export interface CourtSchedule {
  courtId?: string;
  enabled: boolean;
  days: CourtScheduleDay[];
  closedDates: string[];
  updatedAt?: string;
}

export function getCourtSchedule(
  courtId: string,
  signal?: AbortSignal,
): Promise<CourtSchedule | null> {
  return request<CourtSchedule | null>(
    `/courts/${encodeURIComponent(courtId)}/schedule`,
    "GET",
    undefined,
    signal,
  );
}

export function saveCourtSchedule(
  courtId: string,
  payload: { enabled: boolean; days: CourtScheduleDay[]; closedDates: string[] },
): Promise<CourtSchedule> {
  return request<CourtSchedule>(
    `/courts/${encodeURIComponent(courtId)}/schedule`,
    "PUT",
    payload,
  );
}

export function autoGenerateWeekSlots(
  courtId: string,
  payload: { startDate?: string; days?: number },
): Promise<{
  createdCount: number;
  skippedCount: number;
  startDate: string;
  endDate: string;
  slots: Array<{ id: string; startsAt: string; endsAt: string; price: string }>;
}> {
  return request(
    `/courts/${encodeURIComponent(courtId)}/slots/auto-week`,
    "POST",
    payload,
  );
}
