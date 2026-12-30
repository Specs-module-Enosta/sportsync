const API_BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

async function request<T>(path: string, method = "GET", payload?: object, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    method,
    credentials: "include",
    ...(payload !== undefined ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) } : {}),
    signal,
  });
  if (!response.ok) {
    let message = `Yêu cầu không thành công (${response.status}).`;
    try {
      const body: unknown = await response.json();
      if (isRecord(body)) {
        if (typeof body.error === "string") message = body.error;
        else if (typeof body.message === "string") message = body.message;
      }
    } catch { /* keep the fallback */ }
    throw new Error(message);
  }
  try {
    return (await response.json()) as T;
  } catch {
    throw new Error("Dữ liệu máy chủ không hợp lệ.");
  }
}

export interface PlayerSkill {
  sportId: number;
  sportCode: string;
  sportName: string;
  selfLevel: number | null;
  selfAssessedAt: string | null;
  peerLevel: number | null;
  peerCount: number;
}

export interface PlayerTeam {
  id: string;
  hostUserId: string;
  hostName: string;
  isHost: boolean;
  status: string;
  participantStatus: string | null;
  startsAt: string;
  endsAt: string;
  cutoffAt: string;
  sportCode: string;
  sportName: string;
  venueId: string;
  venueName: string;
  areaName: string;
  city: string;
  courtName: string;
  minPlayers: number;
  maxPlayers: number;
  activePlayers: number;
  depositAmount: number | null;
  courtPrice: number | null;
  paymentStatus: string | null;
  myPaymentAmount: number | null;
  attendanceStatus: string | null;
  attendedAt: string | null;
  needsReview: boolean;
  cancelReason: string | null;
  refundTotal: number;
  pendingRefundCount: number;
  chatUnreadCount: number;
}

export interface PlayerParticipant {
  id: string;
  userId: string;
  displayName: string;
  status: string;
  waitlistPosition: number | null;
  joinedAt: string;
  leftAt: string | null;
  attendanceStatus: string | null;
  checkedAt: string | null;
  paymentStatus: string | null;
  paymentAmount: number | null;
}

export interface PlayerRefund {
  id: string;
  userId: string;
  amount: number;
  reason: string;
  status: string;
  createdAt: string;
}

export interface PlayerTeamDetail {
  team: {
    id: string;
    hostUserId: string;
    hostName: string;
    isHost: boolean;
    status: string;
    cutoffAt: string;
    startsAt: string;
    endsAt: string;
    minPlayers: number;
    maxPlayers: number;
    depositAmount: number | null;
    courtPrice: number | null;
    cancelReason: string | null;
    sportCode: string;
    sportName: string;
    venueId: string;
    venueName: string;
    areaName: string;
    city: string;
    courtName: string;
  };
  participants: PlayerParticipant[];
  refunds: PlayerRefund[];
  chat?: {
    canChat: boolean;
    canSend: boolean;
    unreadCount: number;
    lastMessage: { id: string; body: string; senderName: string; createdAt: string } | null;
  };
}

export interface PlayerOverview {
  profile: { displayName: string; bio: string; readyToPlay: boolean };
  reputation: { score: number; updatedAt: string | null; delta30d: number };
  skills: PlayerSkill[];
  upcomingTeams: PlayerTeam[];
  upcomingCount: number;
  pendingReviewCount: number;
  pendingReviewMatches: string[];
  actionItems: { pendingPayment: PlayerTeam | null };
}

export interface PlayerHistory {
  stats: { total: number; attended: number; attendanceRate: number; trustScore: number; pendingReviews: number };
  pendingReviewMatches: string[];
  matches: PlayerTeam[];
}

export interface PlayerBooking {
  id: string;
  bookingType: string;
  status: string;
  startsAt: string;
  endsAt: string;
  venueId: string;
  venueName: string;
  areaName: string;
  city: string;
  courtName: string;
  sportName: string;
  totalPrice: number;
  depositAmount: number;
  paymentMethod: string | null;
  paymentStatus: string | null;
  matchId: string | null;
  note: string | null;
  createdAt: string;
}

export interface PlayerSosRequest {
  id: string;
  matchRoomId: string;
  neededPlayers: number;
  radiusKm: number;
  status: string;
  createdAt: string;
  closedAt: string | null;
  startsAt: string;
  venueName: string;
  sportName: string;
}

function checkedTeams(value: unknown): PlayerTeam[] {
  if (!isRecord(value) || !Array.isArray(value.teams)) throw new Error("Danh sách đội không hợp lệ.");
  return value.teams as PlayerTeam[];
}

export async function getPlayerOverview(signal?: AbortSignal): Promise<PlayerOverview> {
  const data = await request<PlayerOverview>("/players/overview", "GET", undefined, signal);
  if (!isRecord(data) || !isRecord(data.profile) || !isRecord(data.reputation) ||
      !Array.isArray(data.skills) || !Array.isArray(data.upcomingTeams)) {
    throw new Error("Dữ liệu tổng quan không hợp lệ.");
  }
  return data;
}

export async function getPlayerTeams(scope: "all" | "upcoming" | "history" = "all", signal?: AbortSignal) {
  return checkedTeams(await request<{ teams: PlayerTeam[] }>(`/players/teams?scope=${scope}`, "GET", undefined, signal));
}

export async function getPlayerTeam(id: string, signal?: AbortSignal): Promise<PlayerTeamDetail> {
  const data = await request<PlayerTeamDetail>(`/players/teams/${encodeURIComponent(id)}`, "GET", undefined, signal);
  if (!isRecord(data) || !isRecord(data.team) || !Array.isArray(data.participants) || !Array.isArray(data.refunds)) {
    throw new Error("Dữ liệu đội không hợp lệ.");
  }
  return data;
}

export async function getPlayerHistory(signal?: AbortSignal): Promise<PlayerHistory> {
  const data = await request<PlayerHistory>("/players/history", "GET", undefined, signal);
  if (!isRecord(data) || !isRecord(data.stats) || !Array.isArray(data.matches)) {
    throw new Error("Dữ liệu lịch sử không hợp lệ.");
  }
  return data;
}

export async function getPlayerSkills(signal?: AbortSignal): Promise<PlayerSkill[]> {
  const data = await request<{ skills: PlayerSkill[] }>("/players/skills", "GET", undefined, signal);
  if (!isRecord(data) || !Array.isArray(data.skills)) throw new Error("Dữ liệu trình độ không hợp lệ.");
  return data.skills;
}

export async function updatePlayerSkill(sportCode: string, level: number): Promise<PlayerSkill | null> {
  const data = await request<{ skill: PlayerSkill | null }>(
    `/players/skills/${encodeURIComponent(sportCode)}`, "PUT", { level });
  if (!isRecord(data)) throw new Error("Dữ liệu trình độ không hợp lệ.");
  return data.skill;
}

export async function getPlayerBookings(bookingId?: string | null, signal?: AbortSignal): Promise<PlayerBooking[]> {
  const query = bookingId ? `?bookingId=${encodeURIComponent(bookingId)}` : "";
  const data = await request<{ bookings: PlayerBooking[] }>(`/players/bookings${query}`, "GET", undefined, signal);
  if (!isRecord(data) || !Array.isArray(data.bookings)) throw new Error("Danh sách đặt sân không hợp lệ.");
  return data.bookings;
}

export async function getCheckinToken(matchId: string, signal?: AbortSignal) {
  const data = await request<{ matchId: string; token: string; expiresAt: string }>(
    `/players/teams/${encodeURIComponent(matchId)}/checkin-token`, "GET", undefined, signal);
  if (!isRecord(data) || typeof data.token !== "string" || typeof data.expiresAt !== "string") {
    throw new Error("Mã điểm danh không hợp lệ.");
  }
  return data;
}

export async function submitCheckin(matchId: string, token: string) {
  const data = await request<{ attendance: { attendanceStatus: string; checkedAt: string | null } }>(
    `/players/teams/${encodeURIComponent(matchId)}/checkin`, "POST", { token });
  if (!isRecord(data) || !isRecord(data.attendance)) throw new Error("Dữ liệu điểm danh không hợp lệ.");
  return data.attendance;
}

export async function joinTeamWaitlist(matchId: string) {
  return request(`/players/teams/${encodeURIComponent(matchId)}/waitlist`, "POST");
}

export async function leaveTeamWaitlist(matchId: string) {
  return request(`/players/teams/${encodeURIComponent(matchId)}/waitlist`, "DELETE");
}

export async function removeFromWaitlist(matchId: string, participantId: string) {
  return request(`/players/teams/${encodeURIComponent(matchId)}/waitlist/${encodeURIComponent(participantId)}/remove`, "POST");
}

export async function getMySos(signal?: AbortSignal): Promise<{ requests: PlayerSosRequest[]; postingFee: number }> {
  const data = await request<{ requests: PlayerSosRequest[]; postingFee: number }>("/players/sos", "GET", undefined, signal);
  if (!isRecord(data) || !Array.isArray(data.requests) ||
    !Number.isSafeInteger(data.postingFee) || data.postingFee < 0) throw new Error("Dữ liệu SOS không hợp lệ.");
  return data;
}

export async function createSos(input: { matchRoomId: string; neededPlayers: number; radiusKm: 2 | 5 | 10; expectedFee: number }) {
  return request<{ sos: { feeCharged: number } }>("/players/sos", "POST", input);
}

export async function closeSos(id: string) {
  return request(`/players/sos/${encodeURIComponent(id)}/close`, "POST");
}

// ---- shared display helpers for player pages ----

export const SKILL_LEVEL_LABELS: Record<number, string> = {
  1: "Mới chơi",
  2: "Trung bình",
  3: "Khá",
  4: "Giỏi",
};

export const SKILL_LEVEL_DESCRIPTIONS: Record<number, string> = {
  1: "Mới chơi: đang làm quen luật chơi và các kỹ thuật cơ bản.",
  2: "Trung bình: giao bóng và đỡ bóng ổn định, đang làm quen với lối chơi cơ bản.",
  3: "Khá: đánh đều tay, kiểm soát tốt, nắm được chiến thuật đánh đôi cơ bản.",
  4: "Giỏi: kiểm soát trận đấu tốt, chiến thuật đa dạng và thi đấu ổn định.",
};

export function skillLevelLabel(level: number | null | undefined): string {
  if (level == null || !Number.isFinite(level)) return "Chưa khai báo";
  return SKILL_LEVEL_LABELS[Math.round(level)] ?? SKILL_LEVEL_LABELS[Math.min(4, Math.max(1, Math.round(level)))];
}

export function sportBadgeVariant(code: string | null | undefined): "badminton" | "pickleball" | "football" | "brand" {
  const normalized = (code ?? "").toUpperCase();
  if (normalized.includes("BADMINTON") || normalized.includes("CAU_LONG")) return "badminton";
  if (normalized.includes("PICKLEBALL")) return "pickleball";
  if (normalized.includes("FOOTBALL") || normalized.includes("SOCCER") || normalized.includes("BONG_DA")) return "football";
  return "brand";
}

export function sportInitials(name: string | null | undefined): string {
  const normalized = (name ?? "").toLowerCase();
  if (normalized.includes("pickleball")) return "PK";
  if (normalized.includes("cầu lông") || normalized.includes("badminton")) return "CL";
  if (normalized.includes("bóng đá") || normalized.includes("football")) return "BĐ";
  return (name ?? "SS").slice(0, 2).toUpperCase();
}

export function participantStatusLabel(status: string | null | undefined): string {
  switch ((status ?? "").toUpperCase()) {
    case "HOST": return "Đội trưởng";
    case "PAID": return "Đã thanh toán";
    case "HOLD": return "Đang giữ chỗ";
    case "WAITLISTED": return "Danh sách chờ";
    case "WITHDRAWN": return "Đã rút lui";
    case "REMOVED": return "Đã bị xóa khỏi chờ";
    case "CANCELLED": return "Đã hủy";
    case "EXPIRED": return "Hết hạn";
    default: return status ? String(status) : "Chưa tham gia";
  }
}

export function teamStatusLabel(status: string | null | undefined): string {
  switch ((status ?? "").toUpperCase()) {
    case "DRAFT": return "Chờ sân xác nhận";
    case "OPEN": return "Đang mở";
    case "FULL": return "Đã đủ người";
    case "PENDING_SETTLEMENT": return "Chờ quyết toán";
    case "COMPLETED": return "Hoàn thành";
    case "CANCELLED": return "Đã hủy";
    case "CLOSED": return "Đã đóng";
    case "EXPIRED": return "Hết hạn";
    default: return status || "Không rõ";
  }
}

export function refundStatusLabel(status: string | null | undefined): string {
  switch ((status ?? "").toUpperCase()) {
    case "PENDING": return "Chờ đối tác xác nhận";
    case "COMPLETED": return "Đã hoàn";
    case "FAILED": return "Thất bại – cần xử lý";
    case "CANCELLED": return "Đã hủy";
    default: return status || "Không rõ";
  }
}

export function attendanceStatusLabel(status: string | null | undefined): string {
  switch ((status ?? "").toUpperCase()) {
    case "PRESENT": return "Đã có mặt";
    case "ABSENT": return "Vắng mặt";
    case "LATE": return "Đi muộn";
    default: return "Chưa điểm danh";
  }
}
