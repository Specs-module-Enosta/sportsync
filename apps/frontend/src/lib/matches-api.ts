const API_BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

export function formatBookingCode(id: string): string {
  const clean = id.trim();
  if (!clean) return "";
  let hash = 2166136261;
  for (let i = 0; i < clean.length; i += 1) {
    hash ^= clean.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const fiveDigits = 10000 + ((hash >>> 0) % 90000);
  return String(fiveDigits);
}

export interface MatchDetails {
  match: {
    id: string;
    hostUserId: string;
    courtBookingId: string | null;
    locationType: string;
    sportId: number;
    locationName: string;
    locationAddress: string;
    teamName?: string;
    description?: string;
    playType?: string;
    level?: string;
    status: string;
    minPlayers: number;
    maxPlayers: number;
    depositAmount: number;
    courtPrice: number;
    cutoffAt: string;
    settlementDeadline?: string | null;
    bookingStatus: string;
    startsAt: string;
    endsAt: string;
  };
  participant?: { id: string; userId: string; status: string; holdExpiresAt: string | null } | null;
  payment?: Payment | null;
  settlementPayment?: Payment | null;
  refunds?: Refund[];
}

export interface Payment {
  id: string;
  status: string;
  amount: number;
  method?: string | null;
  checkoutUrl?: string | null;
  qrCode?: string | null;
}

export interface Refund {
  id: string;
  amount: number;
  status: string;
  reason: string;
  createdAt: string;
}

export interface CourtSlot {
  id: string;
  startsAt: string;
  endsAt: string;
  price: string;
  sportCode: string;
  venueName: string;
}

export type GuestPaymentMethod = "CASH" | "BANK_TRANSFER";
export type GuestPaymentStatus = "UNCOLLECTED" | "COLLECTED";

export interface Booking {
  id: string;
  bookingType: string;
  matchId: string | null;
  status: string;
  startsAt: string;
  endsAt?: string | null;
  venueId?: string;
  venueName: string;
  courtName?: string | null;
  totalPrice?: string | null;
  guestName?: string | null;
  guestPhone?: string | null;
  bookerName?: string | null;
  bookerPhone?: string | null;
  bookerEmail?: string | null;
  note?: string | null;
  paymentMethod?: string | null;
  paymentStatus?: string | null;
}

export interface BookingManualEvent {
  id: string;
  bookingId: string;
  actorUserId: string;
  action: string;
  paymentMethod: string | null;
  amount: string | null;
  reference: string | null;
  note: string | null;
  createdAt: string;
}

export interface BookingDetail {
  booking: Booking;
  events: BookingManualEvent[];
}

export interface CollectPaymentInput {
  paymentMethod: GuestPaymentMethod;
  note?: string;
}

export interface CancelOwnerBookingInput {
  reason: string;
  refund?: {
    method: GuestPaymentMethod;
    reference: string;
    note?: string;
  };
}

export function bookingStatusLabel(status: string): string {
  switch (status) {
    case "PENDING_APPROVAL":
      return "Chờ xác nhận";
    case "APPROVED":
    case "CONFIRMED":
      return "Đã xác nhận";
    case "REJECTED":
      return "Đã từ chối";
    case "CANCELLED":
    case "EXPIRED":
      return "Đã hủy";
    default:
      return status;
  }
}

export function bookingTypeLabel(bookingType: string): string {
  switch (bookingType) {
    case "DIRECT":
      return "Người chơi đặt trực tiếp";
    case "GUEST":
      return "Đặt hộ khách";
    case "MATCH":
      return "Đặt đội";
    default:
      return bookingType;
  }
}

export function bookingPaymentMethodLabel(method: string | null | undefined): string {
  switch (method) {
    case "CASH":
      return "Tiền mặt";
    case "BANK_TRANSFER":
      return "Chuyển khoản";
    case "WALLET":
      return "Ví SportSync";
    default:
      return "Chưa ghi nhận";
  }
}

export function bookingPaymentStatusLabel(status: string | null | undefined): string {
  switch (status) {
    case "COLLECTED":
      return "Đã thu tiền";
    case "UNCOLLECTED":
      return "Chưa thu tiền";
    default:
      return "Chưa ghi nhận";
  }
}

export interface OpenMatch {
  id: string;
  status: string;
  depositAmount: number | null;
  cutoffAt: string;
  startsAt: string;
  locationType: string;
  locationName: string;
  locationAddress: string;
  sportCode: MatchSportCode;
  sportName: string;
  teamName: string;
  playType: string;
  level: string;
  minPlayers: number;
  maxPlayers: number;
  filledPlayers: number;
}

export interface OpenMatchFilter {
  sport?: MatchSportCode;
  date?: string;
}

export interface JoinResult {
  participant: NonNullable<MatchDetails["participant"]>;
  payment: Payment;
}

export interface WithdrawResult {
  participant: NonNullable<MatchDetails["participant"]>;
  refunds: Refund[];
}

export function validUuid(id: string | null | undefined): id is string {
  return !!id && /^[\da-f]{8}-[\da-f]{4}-[1-8][\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(id);
}

export function matchIdFromSearch(search: string): string | null {
  const id = new URLSearchParams(search).get("matchId");
  return validUuid(id) ? id : null;
}

export function formatVietnamDateTime(value: string | null | undefined): string {
  if (!value || !Number.isFinite(Date.parse(value))) return "Chưa có";
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(value));
}

export function formatVietnamTime(value: string | null | undefined): string {
  if (!value || !Number.isFinite(Date.parse(value))) return "Chưa có";
  return new Intl.DateTimeFormat("vi-VN", {
    timeStyle: "short",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(value));
}

export function trustedHttpsUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !!url.hostname && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

export function safeQrImage(value: string | null | undefined): string | null {
  if (!value) return null;
  if (/^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(value)) return value;
  return trustedHttpsUrl(value);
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
  if (!body || typeof body !== "object") throw new Error("Dữ liệu máy chủ không hợp lệ.");
  return body as T;
}

export async function getMatch(id: string, signal?: AbortSignal): Promise<MatchDetails> {
  const data = await request<MatchDetails>(`/matches/${encodeURIComponent(id)}`, "GET", undefined, signal);
  if (!data.match || data.match.id !== id || !validUuid(data.match.hostUserId) ||
    typeof data.match.depositAmount !== "number" ||
    typeof data.match.status !== "string" || typeof data.match.bookingStatus !== "string" ||
    (data.participant && (!validUuid(data.participant.id) || !validUuid(data.participant.userId) ||
      typeof data.participant.status !== "string")) ||
    (data.payment && (typeof data.payment.status !== "string" || typeof data.payment.amount !== "number")) ||
    (data.settlementPayment && (typeof data.settlementPayment.status !== "string" || typeof data.settlementPayment.amount !== "number"))) {
    throw new Error("Dữ liệu trận đấu không hợp lệ.");
  }
  return data;
}

export async function joinMatch(id: string): Promise<JoinResult> {
  const data = await request<JoinResult>(`/matches/${encodeURIComponent(id)}/join`, "POST");
  if (!data.participant?.id || !data.payment?.id || typeof data.payment.amount !== "number") {
    throw new Error("Dữ liệu đăng ký không hợp lệ. Hãy tải lại trạng thái.");
  }
  return data;
}

export async function withdrawMatch(id: string): Promise<WithdrawResult> {
  const data = await request<WithdrawResult>(`/matches/${encodeURIComponent(id)}/withdraw`, "POST");
  if (!data.participant?.id || !Array.isArray(data.refunds)) throw new Error("Dữ liệu rút lui không hợp lệ. Hãy tải lại trạng thái.");
  return data;
}

export async function getMatchRefunds(id: string, signal?: AbortSignal): Promise<Refund[]> {
  const data = await request<{ refunds: Refund[] }>(`/matches/${encodeURIComponent(id)}/refunds`, "GET", undefined, signal);
  if (!Array.isArray(data.refunds)) throw new Error("Dữ liệu hoàn tiền không hợp lệ.");
  return data.refunds;
}

export type MatchSportCode = "FOOTBALL" | "PICKLEBALL" | "BADMINTON";
export type TeamPlayType = "FIND_PLAYERS" | "FRIENDLY";
export type TeamLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "ANY";
export interface TeamDetailsInput {
  teamName?: string;
  description?: string;
  playType?: TeamPlayType;
  level?: TeamLevel;
}

export type CreateMatchInput = TeamDetailsInput & {
  courtSlotId: string;
  courtSlotIds?: string[];
  minPlayers: number;
  maxPlayers: number;
};

export async function createMatch(input: CreateMatchInput): Promise<MatchDetails> {
  const data = await request<MatchDetails>("/matches", "POST", input);
  if (!validUuid(data.match?.id) || !data.participant?.id || !data.payment?.id) {
    throw new Error("Máy chủ chưa trả về đầy đủ thông tin đội. Hãy kiểm tra lại trước khi tạo tiếp.");
  }
  return data;
}

export async function getCourtSlots(signal?: AbortSignal): Promise<CourtSlot[]> {
  const data = await request<{ slots: CourtSlot[] }>("/court-slots", "GET", undefined, signal);
  if (!Array.isArray(data.slots) || data.slots.some(slot => !validUuid(slot?.id) ||
    typeof slot.price !== "string" || slot.price.trim() === "" ||
    !Number.isFinite(Number(slot.price)) || Number(slot.price) < 0)) {
    throw new Error("Danh sách khung giờ sân không hợp lệ.");
  }
  return data.slots;
}

export async function getOpenMatches(
  filter: OpenMatchFilter = {},
  signal?: AbortSignal,
): Promise<OpenMatch[]> {
  const params = new URLSearchParams();
  if (filter.sport) params.set("sport", filter.sport);
  if (filter.date) params.set("date", filter.date);
  const query = params.toString();
  const data = await request<{ matches: OpenMatch[] }>(
    `/matches${query ? `?${query}` : ""}`, "GET", undefined, signal,
  );
  if (!Array.isArray(data.matches) || data.matches.some(match =>
    !validUuid(match?.id) || typeof match.status !== "string" ||
    typeof match.cutoffAt !== "string" || !Number.isFinite(Date.parse(match.cutoffAt)) ||
    typeof match.startsAt !== "string" || !Number.isFinite(Date.parse(match.startsAt)) ||
    (match.depositAmount !== null &&
      (typeof match.depositAmount !== "number" || !Number.isFinite(match.depositAmount) || match.depositAmount < 0)) ||
    typeof match.locationName !== "string" || typeof match.locationAddress !== "string" ||
    typeof match.sportCode !== "string" || typeof match.sportName !== "string" ||
    typeof match.teamName !== "string" || typeof match.playType !== "string" ||
    typeof match.level !== "string" ||
    typeof match.minPlayers !== "number" || typeof match.maxPlayers !== "number" ||
    typeof match.filledPlayers !== "number"
  )) throw new Error("Danh sách đội từ máy chủ không hợp lệ.");
  return data.matches.filter(match => match.status.toUpperCase() === "OPEN");
}

export async function getBookings(signal?: AbortSignal, date?: string): Promise<Booking[]> {
  const path = date ? `/bookings?date=${encodeURIComponent(date)}` : "/bookings";
  const data = await request<{ bookings: Booking[] }>(path, "GET", undefined, signal);
  if (!Array.isArray(data.bookings) || data.bookings.some(booking =>
    !validUuid(booking?.id) || typeof booking.status !== "string" ||
    typeof booking.bookingType !== "string" ||
    (booking.matchId !== null && !validUuid(booking.matchId)) ||
    typeof booking.startsAt !== "string" || !Number.isFinite(Date.parse(booking.startsAt)) ||
    !validUuid(booking.venueId) ||
    typeof booking.venueName !== "string"
  )) {
    throw new Error("Danh sách lượt đặt không hợp lệ.");
  }
  return data.bookings;
}

function validateBooking(booking: unknown): Booking {
  const value = booking as Booking | null;
  if (!value || !validUuid(value.id) || typeof value.status !== "string" ||
    typeof value.bookingType !== "string" ||
    (value.matchId !== null && !validUuid(value.matchId)) ||
    typeof value.startsAt !== "string" || !Number.isFinite(Date.parse(value.startsAt)) ||
    typeof value.venueName !== "string") {
    throw new Error("Dữ liệu lượt đặt không hợp lệ.");
  }
  return value;
}

function validateManualEvents(events: unknown): BookingManualEvent[] {
  if (!Array.isArray(events) || events.some((event) => {
    const item = event as BookingManualEvent | null;
    return !item || !validUuid(item.id) || !validUuid(item.bookingId) ||
      !validUuid(item.actorUserId) || typeof item.action !== "string" ||
      typeof item.createdAt !== "string" || !Number.isFinite(Date.parse(item.createdAt));
  })) {
    throw new Error("Lịch sử thao tác thủ công không hợp lệ.");
  }
  return events as BookingManualEvent[];
}

export async function getBooking(id: string, signal?: AbortSignal): Promise<BookingDetail> {
  const data = await request<{ booking: unknown; events: unknown }>(
    `/bookings/${encodeURIComponent(id)}`, "GET", undefined, signal,
  );
  return { booking: validateBooking(data.booking), events: validateManualEvents(data.events) };
}

export async function collectBookingPayment(
  id: string,
  input: CollectPaymentInput,
): Promise<BookingDetail> {
  const data = await request<{ booking: unknown; event: unknown }>(
    `/bookings/${encodeURIComponent(id)}/payment`, "POST", input,
  );
  return {
    booking: validateBooking(data.booking),
    events: validateManualEvents([data.event]),
  };
}

export async function cancelOwnerBooking(
  id: string,
  input: CancelOwnerBookingInput,
): Promise<BookingDetail> {
  const data = await request<{ booking: unknown; events: unknown }>(
    `/bookings/${encodeURIComponent(id)}/cancel`, "POST", input,
  );
  return { booking: validateBooking(data.booking), events: validateManualEvents(data.events) };
}

export async function issuePaymentLink(id: string): Promise<Payment> {
  const data = await request<{ payment: Payment }>(`/matches/${encodeURIComponent(id)}/payment-link`, "POST");
  if (!data.payment?.id || typeof data.payment.status !== "string") throw new Error("Liên kết thanh toán không hợp lệ.");
  return data.payment;
}

export async function payWithWallet(id: string, kind: "DEPOSIT" | "SETTLEMENT"): Promise<Payment> {
  const data = await request<{ payment: Payment }>(
    `/matches/${encodeURIComponent(id)}/payments/wallet`, "POST", { kind },
  );
  if (!data.payment?.id || typeof data.payment.status !== "string" || typeof data.payment.amount !== "number") {
    throw new Error("Xác nhận thanh toán bằng ví không hợp lệ.");
  }
  return data.payment;
}

export async function issueSettlement(id: string): Promise<Payment> {
  const data = await request<{ payment: Payment }>(`/matches/${encodeURIComponent(id)}/settlement`, "POST");
  if (!data.payment?.id || typeof data.payment.status !== "string") throw new Error("Khoản quyết toán không hợp lệ.");
  return data.payment;
}

export async function cancelMatch(id: string, reason: string): Promise<{ status: string }> {
  const data = await request<{ status: string }>(`/matches/${encodeURIComponent(id)}/cancel`, "POST", { reason });
  if (typeof data.status !== "string") throw new Error("Chưa có xác nhận hủy đội từ máy chủ.");
  return data;
}

export async function decideBooking(id: string, decision: "APPROVED" | "REJECTED", reason?: string): Promise<{ status: string }> {
  const data = await request<{ status: string }>(`/bookings/${encodeURIComponent(id)}/decision`, "POST", { decision, ...(reason ? { reason } : {}) });
  if (data.status !== decision) throw new Error("Chưa có xác nhận xử lý lượt đặt từ máy chủ.");
  return data;
}

export interface PlayerCancelDirectBookingResult {
  booking: {
    id: string;
    status: string;
    startsAt: string;
    endsAt: string;
    venueId: string;
    venueName: string;
    courtName: string;
    totalPrice: string;
  };
  refundPercent: number;
  refundAmount: number;
  walletBalance: number | null;
}

export async function cancelPlayerDirectBooking(
  bookingId: string,
  reason?: string,
): Promise<PlayerCancelDirectBookingResult> {
  return request<PlayerCancelDirectBookingResult>(
    `/bookings/direct/${encodeURIComponent(bookingId)}/cancel`,
    "POST",
    reason?.trim() ? { reason: reason.trim() } : {},
  );
}
