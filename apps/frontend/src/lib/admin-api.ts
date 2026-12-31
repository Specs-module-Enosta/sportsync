const API_BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

export interface AdminPlayer {
  id: string;
  email: string | null;
  displayName: string;
  phone: string | null;
  role: string;
  status: string;
  reputationScore: number;
  createdAt: string;
  updatedAt: string | null;
}

export interface AdminOverviewStats {
  activePlayers: number;
  openMatches: number;
  todayPaymentsCount: number;
  todayPaymentsAmount: number;
  pendingReports: number;
  pendingVenues: number;
  disputedStatements: number;
  pendingRefunds: number;
  pendingRefundAmount: number;
}

export interface AdminOverview {
  stats: AdminOverviewStats;
  alerts: {
    pendingVenues: Array<{ id: string; name: string; createdAt: string }>;
    pendingReports: Array<{ id: string; category: string; description: string; createdAt: string; reportedName: string; reportedEmail: string }>;
    pendingRefunds: Array<{ id: string; amount: number; status: string; reconciliationStatus: string; createdAt: string; userName: string; userEmail: string }>;
  };
  attentionMatches: AdminTeam[];
}

export interface AdminTeam {
  id: string;
  status: string;
  minPlayers: number;
  maxPlayers: number;
  cutoffAt: string;
  createdAt: string;
  hiddenAt: string | null;
  hiddenReason: string | null;
  venueId: string;
  venueName: string;
  courtName: string;
  startsAt: string;
  hostUserId: string;
  hostName: string;
  hostEmail: string;
  participantCount: number;
}

export interface AdminTransaction {
  id: string;
  transactionType: "PAYMENT" | "REFUND";
  status: string;
  amount: number;
  paymentKind: string | null;
  orderCode: number | null;
  createdAt: string;
  paidAt: string | null;
  userId: string;
  userName: string;
  userEmail: string;
  matchRoomId: string;
  venueName: string;
  reason: string | null;
  reconciliationStatus: string;
  reconciliationNote: string | null;
}

export interface AdminTransactionSummary {
  todayCount: number;
  todayPaymentAmount: number;
  reconcilingCount: number;
  pendingRefundCount: number;
  pendingRefundAmount: number;
}

export interface AdminRefundRow {
  id: string;
  paymentId: string;
  userId: string;
  userName: string;
  userEmail: string;
  amount: number;
  reason: string;
  status: string;
  reconciliationStatus: string;
  reconciliationNote: string | null;
  reconciliationRequestedAt: string | null;
  reconciliationResolvedAt: string | null;
  createdAt: string;
  paymentStatus: string;
  paymentKind: string;
  orderCode: number;
}

export interface AdminRefundDetail {
  match: {
    id: string;
    status: string;
    createdAt: string;
    closedAt: string | null;
    cancelReason: string | null;
    courtPrice: number | null;
    depositAmount: number | null;
    startsAt: string;
    endsAt: string;
    courtName: string;
    venueId: string;
    venueName: string;
    venueAddress: string;
    venueAreaName: string;
    venueCity: string;
    hostId: string;
    hostName: string;
    hostEmail: string;
  };
  refunds: AdminRefundRow[];
  payments: Array<{
    id: string; userId: string; userName: string; userEmail: string; kind: string;
    amount: number; status: string; orderCode: number; refundedAmount: number;
    paidAt: string | null; createdAt: string;
  }>;
  events: Array<{ id: string; action: string; details: string | null; createdAt: string; actorName: string | null; actorEmail: string | null }>;
}

export interface AdminAppeal {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  reputationEventId: string | null;
  reason: string;
  evidence: string | null;
  status: string;
  decisionNote: string | null;
  decidedAt: string | null;
  createdAt: string;
}

export interface AdminReputationEvent {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  scoreDelta: number;
  scoreBefore: number;
  scoreAfter: number;
  reason: string;
  eventType: string;
  createdAt: string;
}

export interface AdminTrustScore {
  players: AdminPlayer[];
  appeals: AdminAppeal[];
  events: AdminReputationEvent[];
  history: AdminAppeal[];
}

export interface AdminReview {
  id: string;
  matchRoomId: string;
  rating: number;
  comment: string | null;
  recommendedLevel: number | null;
  createdAt: string;
  moderationStatus: string;
  moderationNote: string | null;
  moderatedAt: string | null;
  venueName: string;
  startsAt: string;
  reviewerId: string;
  reviewerName: string;
  reviewerEmail: string;
  revieweeId: string;
  revieweeName: string;
  revieweeEmail: string;
}

export interface AdminReport {
  id: string;
  category: string;
  description: string;
  status: string;
  resolutionNote: string | null;
  createdAt: string;
  updatedAt: string;
  closedAt: string | null;
  reporterId: string;
  reporterName: string;
  reporterEmail: string;
  reportedId: string;
  reportedName: string;
  reportedEmail: string;
  matchRoomId: string | null;
  venueName: string | null;
}

export interface AdminReportCounts {
  pending: number;
  underVerification: number;
  closed: number;
  all: number;
}

export interface PlatformSettingsValues {
  systemName: string;
  supportEmail: string;
  supportPhone: string;
  maintenanceStartAt: string | null;
  maintenanceEndAt: string | null;
  maintenanceMessage: string;
  paymentTimeoutMinutes: number | null;
  withdrawalCutoffHours: number | null;
  bookingCancelCutoffHours: number | null;
  sosPostingFee: number;
  cancellationPolicy: string;
}

export interface AdminSettings {
  values: PlatformSettingsValues;
  draft: PlatformSettingsValues | null;
  maintenanceActive: boolean;
  lastApplyNote: string | null;
  lastAppliedAt: string | null;
  updatedAt: string;
}

export interface AdminVenueRecord {
  id: string;
  name: string;
  address: string;
  areaName: string;
  city: string;
  status: string;
  createdAt: string;
  suspendedAt: string | null;
  suspensionReason: string | null;
  reviewedAt: string | null;
  reviewNote: string | null;
  ownerEmail: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

async function request(path: string, method = "GET", payload?: object, signal?: AbortSignal): Promise<unknown> {
  const response = await fetch(`${API_BASE}${path}`, {
    method,
    credentials: "include",
    ...(payload !== undefined ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) } : {}),
    signal,
  });
  if (!response.ok) {
    let message = `Không thể thực hiện yêu cầu (${response.status}).`;
    try {
      const body: unknown = await response.json();
      if (isRecord(body) && typeof body.error === "string") message = body.error;
    } catch {
      // Keep the HTTP status fallback.
    }
    throw new Error(message);
  }
  try {
    return await response.json();
  } catch {
    throw new Error("Dữ liệu máy chủ không hợp lệ.");
  }
}

function listFrom(value: unknown, key: string): unknown[] {
  if (!isRecord(value) || !Array.isArray(value[key])) throw new Error("Dữ liệu máy chủ không hợp lệ.");
  return value[key] as unknown[];
}

function queryString(params: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) search.set(key, value);
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

export async function getAdminOverview(signal?: AbortSignal): Promise<AdminOverview> {
  return (await request("/admin/overview", "GET", undefined, signal)) as AdminOverview;
}

export async function getAdminPlayers(
  filters: { search?: string; status?: string },
  signal?: AbortSignal,
): Promise<AdminPlayer[]> {
  const data = await request(`/admin/players${queryString(filters)}`, "GET", undefined, signal);
  return listFrom(data, "players") as AdminPlayer[];
}

export async function setAdminPlayerStatus(
  playerId: string, action: "LOCK" | "UNLOCK", note: string,
): Promise<AdminPlayer> {
  const data = await request(`/admin/players/${encodeURIComponent(playerId)}/status`, "POST", { action, note });
  if (!isRecord(data) || !isRecord(data.player)) throw new Error("Dữ liệu máy chủ không hợp lệ.");
  return data.player as unknown as AdminPlayer;
}

export async function getAdminTeams(
  filters: { search?: string; status?: string },
  signal?: AbortSignal,
): Promise<AdminTeam[]> {
  const data = await request(`/admin/teams${queryString(filters)}`, "GET", undefined, signal);
  return listFrom(data, "teams") as AdminTeam[];
}

export async function setAdminTeamVisibility(
  teamId: string, action: "HIDE" | "RESTORE", note: string,
): Promise<void> {
  await request(`/admin/teams/${encodeURIComponent(teamId)}/visibility`, "POST", { action, note });
}

export async function getAdminTransactions(
  filters: { search?: string; type?: string },
  signal?: AbortSignal,
): Promise<{ summary: AdminTransactionSummary; transactions: AdminTransaction[] }> {
  const data = await request(`/admin/transactions${queryString(filters)}`, "GET", undefined, signal);
  if (!isRecord(data) || !isRecord(data.summary)) throw new Error("Dữ liệu máy chủ không hợp lệ.");
  return { summary: data.summary as unknown as AdminTransactionSummary, transactions: listFrom(data, "transactions") as AdminTransaction[] };
}

export async function getAdminRefundDetails(matchId: string, signal?: AbortSignal): Promise<AdminRefundDetail> {
  return (await request(`/admin/transactions/${encodeURIComponent(matchId)}/refunds`, "GET", undefined, signal)) as AdminRefundDetail;
}

export async function reconcileAdminRefund(
  refundId: string, action: "REQUEST" | "RESOLVE", note: string,
): Promise<void> {
  await request(`/admin/refunds/${encodeURIComponent(refundId)}/reconcile`, "POST", { action, note });
}

export async function getAdminTrustScore(search: string, signal?: AbortSignal): Promise<AdminTrustScore> {
  const data = await request(`/admin/trust-score${queryString({ search })}`, "GET", undefined, signal);
  if (!isRecord(data)) throw new Error("Dữ liệu máy chủ không hợp lệ.");
  return {
    players: listFrom(data, "players") as AdminPlayer[],
    appeals: listFrom(data, "appeals") as AdminAppeal[],
    events: listFrom(data, "events") as AdminReputationEvent[],
    history: listFrom(data, "history") as AdminAppeal[],
  };
}

export async function decideAdminAppeal(id: string, decision: "ACCEPT" | "REJECT", note: string): Promise<void> {
  await request(`/admin/trust-score/appeals/${encodeURIComponent(id)}/decision`, "POST", { decision, note });
}

export async function getAdminReviews(
  filters: { search?: string; status?: string },
  signal?: AbortSignal,
): Promise<AdminReview[]> {
  const data = await request(`/admin/reviews${queryString(filters)}`, "GET", undefined, signal);
  return listFrom(data, "reviews") as AdminReview[];
}

export async function moderateAdminReview(id: string, action: "HIDE" | "KEEP", note: string): Promise<void> {
  await request(`/admin/reviews/${encodeURIComponent(id)}/moderate`, "POST", { action, note });
}

export async function getAdminViolationReports(
  filters: { search?: string; status?: string },
  signal?: AbortSignal,
): Promise<{ reports: AdminReport[]; counts: AdminReportCounts }> {
  const data = await request(`/admin/violation-reports${queryString(filters)}`, "GET", undefined, signal);
  if (!isRecord(data) || !isRecord(data.counts)) throw new Error("Dữ liệu máy chủ không hợp lệ.");
  return { reports: listFrom(data, "reports") as AdminReport[], counts: data.counts as unknown as AdminReportCounts };
}

export async function updateAdminViolationReport(
  id: string, status: "UNDER_VERIFICATION" | "CLOSED", note: string,
): Promise<void> {
  await request(`/admin/violation-reports/${encodeURIComponent(id)}/status`, "POST", { status, note });
}

export async function getAdminSettings(signal?: AbortSignal): Promise<AdminSettings> {
  const data = await request("/admin/settings", "GET", undefined, signal);
  if (!isRecord(data) || !isRecord(data.settings)) throw new Error("Dữ liệu máy chủ không hợp lệ.");
  return data.settings as unknown as AdminSettings;
}

export async function updateAdminSettings(
  action: "SAVE_DRAFT" | "APPLY", values: PlatformSettingsValues, note?: string,
): Promise<AdminSettings> {
  const data = await request("/admin/settings", "PATCH", { action, ...(note ? { note } : {}), values });
  if (!isRecord(data) || !isRecord(data.settings)) throw new Error("Dữ liệu máy chủ không hợp lệ.");
  return data.settings as unknown as AdminSettings;
}

export async function activateAdminMaintenance(input: {
  startAt: string; endAt: string; message: string; note: string;
}): Promise<AdminSettings> {
  const data = await request("/admin/settings/maintenance", "PATCH", input);
  if (!isRecord(data) || !isRecord(data.settings)) throw new Error("Dữ liệu máy chủ không hợp lệ.");
  return data.settings as unknown as AdminSettings;
}

export async function getAdminVenues(
  filters: { status?: string; search?: string },
  signal?: AbortSignal,
): Promise<AdminVenueRecord[]> {
  const data = await request(`/admin/venues${queryString(filters)}`, "GET", undefined, signal);
  return listFrom(data, "venues") as AdminVenueRecord[];
}

export async function suspendAdminVenue(venueId: string, note: string): Promise<void> {
  await request(`/admin/venues/${encodeURIComponent(venueId)}/suspend`, "POST", { note });
}

export async function restoreAdminVenue(venueId: string, note: string): Promise<void> {
  await request(`/admin/venues/${encodeURIComponent(venueId)}/restore`, "POST", { note });
}

export interface AdminSport {
  id: number;
  code: string;
  name: string;
  isActive: boolean;
  defaultDepositAmount: number | null;
  holdMinutes: number | null;
  cutoffMinutes: number | null;
  settlementTimeoutMinutes: number | null;
}

export interface AdminAuditLogEntry {
  id: string;
  actorUserId: string;
  actorName: string | null;
  actorEmail: string | null;
  entityType: string;
  entityId: string;
  action: string;
  note: string | null;
  createdAt: string;
}

export async function getAdminSports(signal?: AbortSignal): Promise<AdminSport[]> {
  const data = await request("/admin/sports", "GET", undefined, signal);
  return listFrom(data, "sports") as AdminSport[];
}

export async function updateAdminSport(
  code: string,
  input: { defaultDepositAmount?: number; cutoffMinutes?: number; holdMinutes?: number; settlementTimeoutMinutes?: number },
): Promise<AdminSport> {
  const data = await request(`/admin/sports/${encodeURIComponent(code)}`, "PATCH", input);
  if (!isRecord(data) || !isRecord(data.sport)) throw new Error("Dữ liệu môn thể thao không hợp lệ.");
  return data.sport as unknown as AdminSport;
}

export async function getAdminAuditLogs(
  filters: { search?: string; entityType?: string; action?: string },
  signal?: AbortSignal,
): Promise<AdminAuditLogEntry[]> {
  const data = await request(`/admin/audit-log${queryString(filters)}`, "GET", undefined, signal);
  return listFrom(data, "logs") as AdminAuditLogEntry[];
}

export async function sendAdminBroadcast(input: {
  audience: "ALL" | "PLAYER" | "VENUE_OWNER" | "ADMIN";
  title: string;
  body: string;
  note?: string;
}): Promise<{ audience: string; recipientCount: number }> {
  const data = await request("/admin/notifications/broadcast", "POST", input);
  if (!isRecord(data) || typeof data.recipientCount !== "number") throw new Error("Kết quả gửi thông báo không hợp lệ.");
  return { audience: String(data.audience ?? input.audience), recipientCount: data.recipientCount };
}

export function adminStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    ACTIVE: "Đang hoạt động",
    Active: "Đang hoạt động",
    LOCKED: "Tạm khóa",
    INACTIVE: "Ngừng hoạt động",
    PENDING_REVIEW: "Chờ duyệt",
    DRAFT: "Bản nháp",
    OPEN: "Đang mở",
    PENDING_SETTLEMENT: "Chờ thanh toán",
    CONFIRMED: "Đã xác nhận",
    CANCELLED: "Đã hủy",
    PAID: "Đã thanh toán",
    PENDING: "Chờ xử lý",
    EXPIRED: "Hết hạn",
    REFUNDED: "Đã hoàn tiền",
    COMPLETED: "Hoàn tất",
    UNDER_VERIFICATION: "Đang xác minh",
    CLOSED: "Đã giải quyết",
    VISIBLE: "Đang hiển thị",
    APPROVED: "Đã duyệt",
    HIDDEN: "Đã ẩn",
    ACCEPTED: "Đã chấp nhận",
    REJECTED: "Đã từ chối",
    REQUESTED: "Đã yêu cầu đối soát",
    RESOLVED: "Đã đối soát",
    NONE: "Không cần đối soát",
    DEPOSIT: "Tiền cọc",
    SETTLEMENT: "Quyết toán",
  };
  return labels[status] ?? status;
}

export function adminReportCategoryLabel(category: string): string {
  const labels: Record<string, string> = {
    NO_SHOW: "Vắng mặt",
    FAKE_ATTENDANCE: "Điểm danh hộ",
    HARASSMENT: "Quấy rối",
    PAYMENT: "Thanh toán",
    OTHER: "Khác",
  };
  return labels[category] ?? category;
}
