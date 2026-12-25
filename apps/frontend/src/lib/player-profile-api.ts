const API_BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

export interface PlayerProfileData {
  displayName: string;
  bio: string;
  readyToPlay: boolean;
}

function checkedProfile(value: unknown): PlayerProfileData {
  if (!value || typeof value !== "object" || !("profile" in value)) {
    throw new Error("Phản hồi hồ sơ không hợp lệ.");
  }
  const profile = value.profile;
  if (!profile || typeof profile !== "object" ||
    !("displayName" in profile) || typeof profile.displayName !== "string" ||
    !("bio" in profile) || typeof profile.bio !== "string" ||
    !("readyToPlay" in profile) || typeof profile.readyToPlay !== "boolean") {
    throw new Error("Phản hồi hồ sơ không hợp lệ.");
  }
  return profile as PlayerProfileData;
}

async function request(method: "GET" | "PATCH", profile?: PlayerProfileData, signal?: AbortSignal) {
  const response = await fetch(`${API_BASE}/users/me/profile`, {
    method,
    credentials: "include",
    signal,
    ...(profile ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(profile) } : {}),
  });
  if (!response.ok) {
    let message = `Không thể tải hoặc lưu hồ sơ (${response.status}).`;
    try {
      const body: unknown = await response.json();
      if (body && typeof body === "object" && "error" in body && typeof body.error === "string") {
        message = body.error;
      }
    } catch { /* Keep the HTTP status if the response is not JSON. */ }
    const error = new Error(message);
    Object.assign(error, { status: response.status });
    throw error;
  }
  try {
    return checkedProfile(await response.json());
  } catch {
    throw new Error("Phản hồi hồ sơ không hợp lệ.");
  }
}

export function getPlayerProfile(signal?: AbortSignal) {
  return request("GET", undefined, signal);
}

export function updatePlayerProfile(profile: PlayerProfileData) {
  return request("PATCH", profile);
}
