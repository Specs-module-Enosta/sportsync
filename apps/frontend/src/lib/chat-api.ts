const API_BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

export class ChatApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "ChatApiError";
  }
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
    throw new ChatApiError(message, response.status);
  }
  if (response.status === 204) return undefined as T;
  try {
    return (await response.json()) as T;
  } catch {
    throw new ChatApiError("Dữ liệu máy chủ không hợp lệ.", response.status);
  }
}

export interface ChatMessage {
  id: string;
  sender: { id: string; displayName: string };
  body: string | null;
  createdAt: string;
  deletedAt: string | null;
  mine: boolean;
}

export interface ChatMessageList {
  messages: ChatMessage[];
  hasMore: boolean;
  canSend: boolean;
}

function checkedMessage(value: unknown): ChatMessage {
  if (!isRecord(value) || typeof value.id !== "string" || !isRecord(value.sender) ||
      typeof value.sender.displayName !== "string" || typeof value.createdAt !== "string" ||
      (value.body !== null && typeof value.body !== "string")) {
    throw new ChatApiError("Tin nhắn không hợp lệ.", 500);
  }
  return value as unknown as ChatMessage;
}

export async function getTeamMessages(
  matchId: string,
  options?: { after?: string; afterId?: string; limit?: number },
  signal?: AbortSignal,
): Promise<ChatMessageList> {
  const params = new URLSearchParams();
  if (options?.after && options.afterId) {
    params.set("after", options.after);
    params.set("afterId", options.afterId);
  }
  if (options?.limit) params.set("limit", String(options.limit));
  const query = params.toString();
  const data = await request<unknown>(
    `/players/teams/${encodeURIComponent(matchId)}/messages${query ? `?${query}` : ""}`,
    "GET", undefined, signal,
  );
  if (!isRecord(data) || !Array.isArray(data.messages)) {
    throw new ChatApiError("Danh sách tin nhắn không hợp lệ.", 500);
  }
  return {
    messages: data.messages.map(checkedMessage),
    hasMore: data.hasMore === true,
    canSend: data.canSend !== false,
  };
}

export async function sendTeamMessage(matchId: string, body: string): Promise<ChatMessage> {
  const data = await request<unknown>(
    `/players/teams/${encodeURIComponent(matchId)}/messages`, "POST", { body });
  if (!isRecord(data)) throw new ChatApiError("Tin nhắn không hợp lệ.", 500);
  return checkedMessage(data.message);
}

export async function markTeamChatRead(matchId: string): Promise<void> {
  await request(`/players/teams/${encodeURIComponent(matchId)}/chat/read`, "POST");
}

export async function deleteTeamMessage(matchId: string, messageId: string): Promise<void> {
  await request(
    `/players/teams/${encodeURIComponent(matchId)}/messages/${encodeURIComponent(messageId)}`, "DELETE");
}
