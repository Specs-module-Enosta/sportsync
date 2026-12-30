"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Button } from "@/ui/components/Button";
import { formatVietnamDateTime, validUuid } from "@/lib/matches-api";
import { getPlayerTeam, type PlayerTeamDetail } from "@/lib/player-api";
import {
  ChatApiError, deleteTeamMessage, getTeamMessages, markTeamChatRead, sendTeamMessage,
  type ChatMessage,
} from "@/lib/chat-api";
import { PlayerEmpty, PlayerError, PlayerLoading } from "./PlayerStates";

const POLL_INTERVAL_MS = 5000;
const MAX_LENGTH = 1000;

function PlayerTeamChat() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawMatchId = searchParams.get("matchId");
  const matchId = validUuid(rawMatchId) ? rawMatchId : null;

  const [team, setTeam] = useState<PlayerTeamDetail | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [canSend, setCanSend] = useState(false);
  const [loading, setLoading] = useState(Boolean(matchId));
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [revision, setRevision] = useState(0);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const cursorRef = useRef<{ createdAt: string; id: string } | null>(null);
  const inFlightRef = useRef(false);
  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!matchId) return;
    const controller = new AbortController();
    Promise.all([
      getPlayerTeam(matchId, controller.signal),
      getTeamMessages(matchId, undefined, controller.signal),
    ])
      .then(([detail, list]) => {
        if (controller.signal.aborted) return;
        setTeam(detail);
        setMessages(list.messages);
        setCanSend(list.canSend);
        setForbidden(false);
        setError("");
        const last = list.messages[list.messages.length - 1];
        cursorRef.current = last ? { createdAt: last.createdAt, id: last.id } : null;
        void markTeamChatRead(matchId).catch(() => undefined);
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        if (cause instanceof ChatApiError && cause.status === 403) {
          setForbidden(true);
          return;
        }
        setError(cause instanceof Error ? cause.message : "Không thể tải cuộc trò chuyện.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [matchId, revision]);

  useEffect(() => {
    if (!matchId || forbidden || error) return;
    let stopped = false;
    const controller = new AbortController();

    async function poll() {
      if (stopped || inFlightRef.current || document.visibilityState !== "visible") return;
      const cursor = cursorRef.current;
      inFlightRef.current = true;
      try {
        const list = await getTeamMessages(
          matchId!,
          cursor ? { after: cursor.createdAt, afterId: cursor.id } : undefined,
          controller.signal,
        );
        if (stopped) return;
        setCanSend(list.canSend);
        if (list.messages.length > 0) {
          const last = list.messages[list.messages.length - 1];
          cursorRef.current = { createdAt: last.createdAt, id: last.id };
          setMessages((current) => {
            const seen = new Set(current.map((item) => item.id));
            const fresh = list.messages.filter((item) => !seen.has(item.id));
            return fresh.length > 0 ? [...current, ...fresh] : current;
          });
          void markTeamChatRead(matchId!).catch(() => undefined);
        }
      } catch {
        // Keep the current view; the next poll retries.
      } finally {
        inFlightRef.current = false;
      }
    }

    const timer = window.setInterval(() => { void poll(); }, POLL_INTERVAL_MS);
    return () => {
      stopped = true;
      controller.abort();
      window.clearInterval(timer);
    };
  }, [matchId, forbidden, error]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  const retry = useCallback(() => {
    setLoading(true);
    setForbidden(false);
    setError("");
    setRevision((value) => value + 1);
  }, []);

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!matchId || sending) return;
    const body = draft.trim();
    if (!body) return;
    if (body.length > MAX_LENGTH) {
      setSendError(`Tin nhắn tối đa ${MAX_LENGTH} ký tự.`);
      return;
    }
    setSending(true);
    setSendError("");
    try {
      const created = await sendTeamMessage(matchId, body);
      setMessages((current) => current.some((item) => item.id === created.id) ? current : [...current, created]);
      setDraft("");
    } catch (cause) {
      if (cause instanceof ChatApiError && cause.status === 409) {
        setCanSend(false);
        setSendError("Đội đã hủy hoặc hết hạn nên không thể gửi tin nhắn.");
      } else if (cause instanceof ChatApiError && cause.status === 403) {
        setForbidden(true);
      } else {
        setSendError(cause instanceof Error ? cause.message : "Không thể gửi tin nhắn.");
      }
    } finally {
      setSending(false);
    }
  }

  function handleInputKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (draft.trim().length > 0 && canSend && !sending) {
      event.currentTarget.form?.requestSubmit();
    }
  }

  async function removeMessage(messageId: string) {
    if (!matchId) return;
    if (!window.confirm("Xóa tin nhắn này?")) return;
    setSendError("");
    try {
      await deleteTeamMessage(matchId, messageId);
      setMessages((current) => current.map((item) =>
        item.id === messageId ? { ...item, body: null, deletedAt: new Date().toISOString() } : item));
    } catch (cause) {
      setSendError(cause instanceof Error ? cause.message : "Không thể xóa tin nhắn.");
    }
  }

  const backToTeam = matchId
    ? () => navigate(`/nguoi-choi/chi-tiet-doi-cua-toi?matchId=${matchId}`)
    : undefined;

  return (
    <div className="flex min-h-full w-full flex-col items-start bg-neutral-50">
      <AppHeader mode="player" />
      <main className="mx-auto flex w-full max-w-[960px] flex-col items-start gap-5 px-8 pb-20 pt-7 mobile:px-4 mobile:py-5">
        <header className="flex w-full flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col items-start gap-1">
            <h1 className="text-heading-2 font-heading-2 text-neutral-900">Nhóm chat đội</h1>
            {team && (
              <p className="text-body font-body text-subtext-color">
                {team.team.sportName} · {team.team.venueName} · {formatVietnamDateTime(team.team.startsAt)}
              </p>
            )}
          </div>
          {backToTeam && (
            <Button variant="secondary" onClick={backToTeam}>Quay lại chi tiết đội</Button>
          )}
        </header>

        {!matchId && <PlayerEmpty>Chưa có mã đội hợp lệ. Hãy mở chat từ trang chi tiết đội.</PlayerEmpty>}
        {matchId && loading && <PlayerLoading label="Đang tải cuộc trò chuyện…" />}
        {matchId && !loading && error && <PlayerError message={error} onRetry={retry} />}
        {matchId && !loading && forbidden && (
          <PlayerEmpty>
            Bạn không phải thành viên đang tham gia của đội này, nên không thể xem hoặc gửi tin nhắn.
          </PlayerEmpty>
        )}
        {matchId && !loading && !error && !forbidden && (
          <section className="flex w-full flex-col items-start gap-4 rounded-2xl border border-neutral-border bg-white p-5 mobile:p-4">
            <div className="flex max-h-[60vh] w-full flex-col gap-3 overflow-y-auto pr-1">
              {messages.length === 0 && (
                <p className="w-full py-10 text-center text-body text-subtext-color">
                  Chưa có tin nhắn. Hãy bắt đầu trò chuyện.
                </p>
              )}
              {messages.map((message) => {
                const deleted = message.deletedAt !== null || message.body === null;
                const canDelete = !deleted && (message.mine || team?.team.isHost === true);
                const expanded = expandedId === message.id;
                const trash = canDelete ? (
                  <button
                    type="button"
                    aria-label="Xóa tin nhắn"
                    title="Xóa tin nhắn"
                    onClick={(event) => {
                      event.stopPropagation();
                      void removeMessage(message.id);
                    }}
                    className="flex h-7 w-7 flex-none items-center justify-center self-center text-error-600 opacity-0 transition-opacity hover:text-error-700 focus-visible:opacity-100 group-hover:opacity-100 group-focus-within:opacity-100"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-[18px] w-[18px]">
                      <path d="M4 7h16" />
                      <path d="M10 11v6" />
                      <path d="M14 11v6" />
                      <path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12" />
                      <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                    </svg>
                  </button>
                ) : null;
                return (
                  <div
                    key={message.id}
                    className={`group flex w-full items-start gap-1 ${message.mine ? "justify-end" : "justify-start"}`}
                  >
                    {message.mine && trash}
                    <div
                      role="button"
                      tabIndex={0}
                      aria-expanded={expanded}
                      onClick={() => setExpandedId(expanded ? null : message.id)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setExpandedId(expanded ? null : message.id);
                        }
                      }}
                      className={`flex max-w-[80%] cursor-pointer flex-col gap-1 rounded-2xl px-4 py-2.5 mobile:max-w-[90%] ${
                        message.mine
                          ? "bg-brand-600 text-white"
                          : "border border-neutral-border bg-neutral-50 text-neutral-900"
                      }`}
                    >
                      <span className={`text-[12px] font-semibold leading-[16px] ${message.mine ? "text-brand-100" : "text-neutral-700"}`}>
                        {message.mine ? "Bạn" : message.sender.displayName}
                      </span>
                      <p className={`whitespace-pre-wrap break-words text-[14px] leading-[20px] ${deleted ? "italic opacity-70" : ""}`}>
                        {deleted ? "Tin nhắn đã bị xóa" : message.body}
                      </p>
                      {expanded && (
                        <span className={`text-[11px] leading-[16px] ${message.mine ? "text-brand-100" : "text-neutral-500"}`}>
                          {formatVietnamDateTime(message.createdAt)}
                        </span>
                      )}
                    </div>
                    {!message.mine && trash}
                  </div>
                );
              })}
              <div ref={listEndRef} />
            </div>

            {sendError && <p role="alert" className="w-full rounded-xl bg-error-50 p-3 text-caption text-error-700">{sendError}</p>}
            {!canSend && (
              <p role="status" className="w-full rounded-xl bg-neutral-100 p-3 text-caption text-neutral-700">
                Đội đã hủy hoặc hết hạn nên nhóm chat chỉ xem được tin nhắn.
              </p>
            )}
            <form onSubmit={send} className="flex w-full items-center gap-2">
              <label htmlFor="team-chat-input" className="sr-only">Nội dung tin nhắn</label>
              <textarea
                id="team-chat-input"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={handleInputKeyDown}
                maxLength={MAX_LENGTH}
                rows={1}
                disabled={!canSend || sending}
                placeholder={canSend ? "Nhập tin nhắn cho đội…" : "Không thể gửi tin nhắn"}
                className="h-11 min-h-[44px] flex-1 resize-none rounded-xl border border-neutral-border px-4 py-2.5 text-body leading-[20px] text-neutral-900 focus:border-brand-600 focus:outline-none disabled:bg-neutral-100"
              />
              <Button type="submit" className="h-11 flex-none" disabled={!canSend || sending || draft.trim().length === 0}>
                {sending ? "Đang gửi…" : "Gửi"}
              </Button>
            </form>
          </section>
        )}
      </main>
    </div>
  );
}

export default PlayerTeamChat;
