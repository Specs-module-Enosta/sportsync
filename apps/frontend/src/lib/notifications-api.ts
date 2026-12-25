const API_BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  matchRoomId: string | null;
  courtBookingId: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationList {
  notifications: AppNotification[];
  unreadCount: number;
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

export async function getNotifications(): Promise<NotificationList> {
  const result = await request<NotificationList>("");
  if (!Array.isArray(result.notifications) || !Number.isInteger(result.unreadCount)) {
    throw new Error("Dữ liệu thông báo không hợp lệ.");
  }
  return result;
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
