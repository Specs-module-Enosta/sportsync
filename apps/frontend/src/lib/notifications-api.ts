const API_BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");
const REFRESH_EVENT = "sportsync:notifications-refresh";
const CHANNEL_NAME = "sportsync-notifications";

export function announceNotificationRefresh() {
  window.dispatchEvent(new Event(REFRESH_EVENT));
  if (typeof BroadcastChannel !== "undefined") {
    const channel = new BroadcastChannel(CHANNEL_NAME);
    channel.postMessage({ type: "refresh" });
    channel.close();
  }
}

export interface AppNotification {
  id: string;
  type: string;
  category: string;
  title: string;
  body: string;
  entityType: string | null;
  entityId: string | null;
  targetUrl: string | null;
  matchRoomId: string | null;
  courtBookingId: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationList {
  notifications: AppNotification[];
  unreadCount: number;
  nextCursor: string | null;
}

async function request<T>(path: string, method = "GET", payload?: object): Promise<T> {
  const response = await fetch(`${API_BASE}/notifications${path}`, {
    method,
    credentials: "include",
    ...(payload ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) } : {}),
  });
  if (!response.ok) {
    let message = `Không thể tải thông báo (${response.status}).`;
    try {
      const body: unknown = await response.json();
      if (body && typeof body === "object" && "error" in body && typeof body.error === "string") message = body.error;
    } catch { /* Keep the HTTP status message. */ }
    throw new Error(message);
  }
  return await response.json() as T;
}

export async function getNotifications(input: { limit?: number; cursor?: string } = {}): Promise<NotificationList> {
  const query = new URLSearchParams();
  if (input.limit !== undefined) query.set("limit", String(input.limit));
  if (input.cursor) query.set("cursor", input.cursor);
  const queryString = query.toString();
  const result = await request<NotificationList>(queryString ? `?${queryString}` : "");
  if (!Array.isArray(result.notifications) || !Number.isInteger(result.unreadCount)) {
    throw new Error("Dữ liệu thông báo không hợp lệ.");
  }
  return result;
}

export async function getUnreadNotificationCount(): Promise<number> {
  const result = await request<{ unreadCount: number }>("/unread-count");
  if (!Number.isInteger(result.unreadCount) || result.unreadCount < 0) {
    throw new Error("Dữ liệu số lượng thông báo không hợp lệ.");
  }
  return result.unreadCount;
}

export function notificationTarget(notification: AppNotification, role?: string) {
  const target = notification.targetUrl;
  if (target?.startsWith("/") && !target.startsWith("//") && !target.includes("\\")) return target;
  if (role === "ADMIN") return "/quan-tri/thong-bao";
  if (notification.type === "PAYMENT_RECONCILIATION") return "/quan-tri/giao-dich-hoan-tien";
  if (notification.category === "WALLET" || notification.category === "PAYMENT" || notification.type === "TOPUP") {
    return "/nguoi-choi/giao-dich-cua-toi";
  }
  if (notification.courtBookingId) {
    return role === "VENUE_OWNER"
      ? `/doi-tac/chi-tiet-luot-dat?bookingId=${encodeURIComponent(notification.courtBookingId)}`
      : `/nguoi-choi/trang-thai-dat-san?bookingId=${encodeURIComponent(notification.courtBookingId)}`;
  }
  if (notification.type === "BOOKING_REQUEST" || role === "VENUE_OWNER") return "/doi-tac/quan-ly-luot-dat";
  if (notification.matchRoomId) {
    return `/nguoi-choi/chi-tiet-doi-cua-toi?matchId=${encodeURIComponent(notification.matchRoomId)}`;
  }
  if (notification.entityType === "VENUE") return "/doi-tac/thong-tin-cum-san";
  return "/nguoi-choi/trung-tam-thong-bao";
}

export async function registerFcmToken(token: string, deviceLabel: string): Promise<void> {
  await request("/tokens", "POST", { token, deviceLabel });
}

export async function unregisterFcmToken(token: string): Promise<void> {
  await request("/tokens/unregister", "POST", { token });
}

export async function markNotificationRead(id: string): Promise<void> {
  await request(`/${encodeURIComponent(id)}/read`, "PATCH", {});
}

export async function markAllNotificationsRead(): Promise<void> {
  await request("/read-all", "POST", {});
}
