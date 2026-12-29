const API_BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

export interface AuthUser {
  id: string;
  email: string;
  role: "PLAYER" | "VENUE_OWNER" | "ADMIN";
}

export type SignUpRole = "PLAYER" | "VENUE_OWNER";

const CACHED_ROLE_KEY = "sportsync.auth.role";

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
  payload?: { email: string; password: string; role?: SignUpRole; displayName?: string; phone?: string }, signal?: AbortSignal): Promise<T> {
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
    typeof value.id !== "string" || typeof value.email !== "string" ||
    !["PLAYER", "VENUE_OWNER", "ADMIN"].includes(String(value.role))) {
    throw new Error("Thông tin tài khoản không hợp lệ.");
  }
  return value as AuthUser;
}

export async function signIn(email: string, password: string): Promise<AuthUser> {
  const response = await authRequest<{ user: unknown }>("signIn", "POST", { email, password });
  const user = checkedUser(response.user);
  cacheUserRole(user);
  return user;
}

export async function signUp(
  email: string,
  password: string,
  role: SignUpRole,
  options?: { displayName?: string; phone?: string },
): Promise<AuthUser> {
  const response = await authRequest<{ user: unknown }>("signUp", "POST", {
    email,
    password,
    role,
    ...(options?.displayName ? { displayName: options.displayName } : {}),
    ...(options?.phone ? { phone: options.phone } : {}),
  });
  const user = checkedUser(response.user);
  cacheUserRole(user);
  return user;
}

export async function currentUser(signal?: AbortSignal): Promise<AuthUser> {
  const response = await authRequest<{ user: unknown }>("me", "GET", undefined, signal);
  const user = checkedUser(response.user);
  cacheUserRole(user);
  return user;
}

export async function signOut(): Promise<void> {
  await authRequest("signOut", "POST");
  clearCachedUserRole();
}
