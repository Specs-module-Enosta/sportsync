const API_BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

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
    let message = `Yêu cầu không thành công (${response.status}).`;
    try {
      const body: unknown = await response.json();
      if (isRecord(body) && typeof body.error === "string") message = body.error;
    } catch { /* keep the fallback */ }
    throw new Error(message);
  }
  try {
    return await response.json();
  } catch {
    throw new Error("Dữ liệu máy chủ không hợp lệ.");
  }
}

export interface ReputationEventView {
  id: string;
  scoreDelta: number;
  scoreBefore: number;
  scoreAfter: number;
  reason: string;
  eventType: string;
  createdAt: string;
  canAppeal: boolean;
}

export interface ReputationAppealView {
  id: string;
  reputationEventId: string | null;
  reason: string;
  evidence: string | null;
  status: string;
  decisionNote: string | null;
  decidedAt: string | null;
  createdAt: string;
}

export interface MyReputation {
  user: { id: string; email: string | null; displayName: string; reputationScore: number; reputationUpdatedAt: string | null };
  events: ReputationEventView[];
  appeals: ReputationAppealView[];
}

export async function getMyReputation(signal?: AbortSignal): Promise<MyReputation> {
  return (await request("/reputation/me", "GET", undefined, signal)) as MyReputation;
}

export async function submitReputationAppeal(input: {
  reputationEventId: string; reason: string; evidence?: string;
}): Promise<void> {
  await request("/reputation/appeals", "POST", input);
}

export interface ReviewView {
  id: string;
  matchRoomId: string;
  rating: number;
  comment: string | null;
  recommendedLevel: number | null;
  createdAt: string;
  moderationStatus: string;
  revieweeName?: string | null;
  venueName: string;
  startsAt: string;
}

export interface EligibleReview {
  matchRoomId: string;
  reviewerParticipantId: string;
  revieweeParticipantId: string;
  revieweeName: string | null;
  venueName: string;
  startsAt: string;
}

export interface MyReviews {
  eligible: EligibleReview[];
  given: ReviewView[];
  received: ReviewView[];
}

export async function getMyReviews(signal?: AbortSignal): Promise<MyReviews> {
  const data = await request("/reviews/me", "GET", undefined, signal);
  if (!isRecord(data) || !Array.isArray(data.eligible) || !Array.isArray(data.given) || !Array.isArray(data.received)) {
    throw new Error("Dữ liệu đánh giá không hợp lệ.");
  }
  return data as unknown as MyReviews;
}

export async function submitReview(input: {
  revieweeParticipantId: string;
  rating: number;
  comment?: string;
  recommendedLevel?: number | null;
}): Promise<void> {
  await request("/reviews", "POST", input);
}

export interface PublicReview {
  id: string;
  rating: number;
  comment: string | null;
  recommendedLevel: number | null;
  createdAt: string;
  revieweeName: string | null;
  venueName: string;
}

export async function getPublicReviews(signal?: AbortSignal): Promise<PublicReview[]> {
  const data = await request("/reviews/public", "GET", undefined, signal);
  if (!isRecord(data) || !Array.isArray(data.reviews)) throw new Error("Dữ liệu đánh giá công khai không hợp lệ.");
  return data.reviews as PublicReview[];
}

export interface ReportOption {
  matchRoomId: string;
  reportedUserId: string;
  reportedName: string | null;
  startsAt: string;
  venueName: string;
}

export async function getReportOptions(signal?: AbortSignal): Promise<ReportOption[]> {
  const data = await request("/reports/options", "GET", undefined, signal);
  if (!isRecord(data) || !Array.isArray(data.options)) throw new Error("Dữ liệu báo cáo không hợp lệ.");
  return data.options as ReportOption[];
}

export async function submitViolationReport(input: {
  reportedUserId: string;
  matchRoomId?: string | null;
  category: "NO_SHOW" | "FAKE_ATTENDANCE" | "HARASSMENT" | "PAYMENT" | "OTHER";
  description: string;
}): Promise<void> {
  await request("/reports", "POST", input);
}
