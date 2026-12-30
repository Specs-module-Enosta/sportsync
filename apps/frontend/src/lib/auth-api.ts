const API_BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

export interface AuthUser {
  id: string;
  email: string | null;
  username?: string | null;
  phone?: string | null;
  role: "PLAYER" | "VENUE_OWNER" | "ADMIN";
}

export type SignUpRole = "PLAYER" | "VENUE_OWNER";

const CACHED_ROLE_KEY = "sportsync.auth.role";
let accessToken: string | null = null;

export function cachedUserRole(): AuthUser["role"] | null {
  try {
    const role = window.sessionStorage.getItem(CACHED_ROLE_KEY);
    return role === "PLAYER" || role === "VENUE_OWNER" || role === "ADMIN" ? role : null;
  } catch {
    return null;
  }
}

function cacheUserRole(user: AuthUser) {
  try { window.sessionStorage.setItem(CACHED_ROLE_KEY, user.role); } catch { /* The server session remains authoritative. */ }
}

function clearCachedUserRole() {
  try { window.sessionStorage.removeItem(CACHED_ROLE_KEY); } catch { /* The server session remains authoritative. */ }
}

async function authRequest<T>(path: string, method: "GET" | "POST",
  payload?: object, signal?: AbortSignal): Promise<T> {
  const headers: Record<string, string> = {};
  if (payload) headers["Content-Type"] = "application/json";
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const response = await fetch(`${API_BASE}/users/${path}`, {
    method,
    credentials: "include",
    ...(Object.keys(headers).length ? { headers } : {}),
    ...(payload ? { body: JSON.stringify(payload) } : {}),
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
  const response = await authRequest<{ user: unknown; accessToken: string }>("signIn", "POST", { identifier, password });
  if (typeof response.accessToken !== "string" || !response.accessToken) {
    throw new Error("Phản hồi đăng nhập thiếu access token.");
  }
  const user = checkedUser(response.user);
  accessToken = response.accessToken;
  cacheUserRole(user);
  return user;
}

export async function sendSignupOtp(email: string): Promise<void> {
  await authRequest("sendSignUpOtp", "POST", { email });
}

export async function signUp(
  email: string,
  password: string,
  role: SignUpRole,
  verificationCode: string,
  options: { username: string; displayName?: string; phone: string },
): Promise<AuthUser> {
  const response = await authRequest<{ user: unknown; accessToken: string }>("signUp", "POST", {
    email: email.trim(),
    verificationCode,
    username: options.username,
    password,
    role,
    ...(options?.displayName ? { displayName: options.displayName } : {}),
    ...(options?.phone ? { phone: options.phone } : {}),
  });
  if (typeof response.accessToken !== "string" || !response.accessToken) {
    throw new Error("Phản hồi đăng ký thiếu access token.");
  }
  const user = checkedUser(response.user);
  accessToken = response.accessToken;
  cacheUserRole(user);
  return user;
}

export async function sendPasswordResetOtp(email: string): Promise<void> {
  await authRequest("forgotPassword", "POST", { email });
}

export async function resetPassword(email: string, code: string, newPassword: string): Promise<void> {
  await authRequest("resetPassword", "POST", { email, code, newPassword });
  accessToken = null;
  clearCachedUserRole();
}

export async function currentUser(signal?: AbortSignal): Promise<AuthUser> {
  const response = await authRequest<{ user: unknown }>("me", "GET", undefined, signal);
  const user = checkedUser(response.user);
  cacheUserRole(user);
  return user;
}

export async function signOut(): Promise<void> {
  try {
    await authRequest("signOut", "POST");
  } finally {
    accessToken = null;
    clearCachedUserRole();
  }
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  await authRequest("changePassword", "POST", { currentPassword, newPassword });
  accessToken = null;
  clearCachedUserRole();
}
