const API_BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

export interface AuthUser {
  id: string;
  email: string | null;
  username?: string | null;
  phone?: string | null;
  role: "PLAYER" | "VENUE_OWNER" | "ADMIN";
}

export type SignUpRole = "PLAYER" | "VENUE_OWNER";

async function authRequest<T>(path: string, method: "GET" | "POST",
  payload?: object, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${API_BASE}/users/${path}`, {
    method,
    credentials: "include",
    ...(payload ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) } : {}),
    signal,
  });
  if (!response.ok) {
    let message = `Yêu cầu không thành công (${response.status}).`;
    try {
      const body: unknown = await response.json();
      if (body && typeof body === "object" && "error" in body && typeof body.error === "string") {
        message = body.error;
      }
    } catch { /* Preserve the HTTP status when the response is not JSON. */ }
    throw new Error(message);
  }
  const result: unknown = await response.json();
  if (!result || typeof result !== "object") throw new Error("Phản hồi xác thực không hợp lệ.");
  return result as T;
}

function checkedUser(value: unknown): AuthUser {
  if (!value || typeof value !== "object" || !("id" in value) ||
    !("email" in value) || !("role" in value) ||
    typeof value.id !== "string" || (value.email !== null && typeof value.email !== "string") ||
    !["PLAYER", "VENUE_OWNER", "ADMIN"].includes(String(value.role))) {
    throw new Error("Thông tin tài khoản không hợp lệ.");
  }
  return value as AuthUser;
}

export async function signIn(identifier: string, password: string): Promise<AuthUser> {
  const response = await authRequest<{ user: unknown }>("signIn", "POST", { identifier, password });
  return checkedUser(response.user);
}

export async function signUp(
  email: string,
  password: string,
  role: SignUpRole,
  options: { username: string; displayName?: string; phone: string },
): Promise<AuthUser> {
  const response = await authRequest<{ user: unknown }>("signUp", "POST", {
    ...(email.trim() ? { email: email.trim() } : {}),
    username: options.username,
    password,
    role,
    ...(options?.displayName ? { displayName: options.displayName } : {}),
    ...(options?.phone ? { phone: options.phone } : {}),
  });
  return checkedUser(response.user);
}

export async function currentUser(signal?: AbortSignal): Promise<AuthUser> {
  const response = await authRequest<{ user: unknown }>("me", "GET", undefined, signal);
  return checkedUser(response.user);
}

export async function signOut(): Promise<void> {
  await authRequest("signOut", "POST");
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  await authRequest("changePassword", "POST", { currentPassword, newPassword });
}
