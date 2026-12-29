import React from "react";
import { useNavigate } from "react-router-dom";
import { announceNotificationRefresh, getNotifications, markAllNotificationsRead, markNotificationRead, notificationTarget, type AppNotification } from "@/lib/notifications-api";
import { sendAdminBroadcast } from "@/lib/admin-api";
import AdminLayout from "./AdminLayout";
import { AdminEmpty, AdminFeedback, AdminLoading, inputClass, smallInputClass } from "./AdminUi";

const AUDIENCE_LABELS: Record<"ALL" | "PLAYER" | "VENUE_OWNER" | "ADMIN", string> = {
  ALL: "Tất cả tài khoản đang hoạt động",
  PLAYER: "Người chơi",
  VENUE_OWNER: "Chủ sân",
  ADMIN: "Quản trị viên",
};

function formatTime(value: string) {
  const minutes = Math.round((new Date(value).getTime() - Date.now()) / 60_000);
  if (Math.abs(minutes) < 1) return "vừa xong";
  if (Math.abs(minutes) < 60) return new Intl.RelativeTimeFormat("vi", { numeric: "auto" }).format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return new Intl.RelativeTimeFormat("vi", { numeric: "auto" }).format(hours, "hour");
  const days = Math.round(hours / 24);
  if (Math.abs(days) < 7) return new Intl.RelativeTimeFormat("vi", { numeric: "auto" }).format(days, "day");
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export default function AdminNotifications() {
  const navigate = useNavigate();
  const [items, setItems] = React.useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = React.useState(0);
  const [nextCursor, setNextCursor] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [loaded, setLoaded] = React.useState(false);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");
  const [audience, setAudience] = React.useState<"ALL" | "PLAYER" | "VENUE_OWNER" | "ADMIN">("PLAYER");
  const [title, setTitle] = React.useState("");
  const [body, setBody] = React.useState("");
  const [note, setNote] = React.useState("");
  const [sending, setSending] = React.useState(false);

  const load = React.useCallback(async () => {
    try {
      const result = await getNotifications({ limit: 30 });
      setItems(result.notifications);
      setUnreadCount(result.unreadCount);
      setNextCursor(result.nextCursor);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể tải thông báo.");
    } finally {
      setLoading(false);
      setLoaded(true);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    getNotifications({ limit: 30 })
      .then((result) => {
        if (!active) return;
        setItems(result.notifications);
        setUnreadCount(result.unreadCount);
        setNextCursor(result.nextCursor);
        setError("");
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : "Không thể tải thông báo.");
      })
      .finally(() => {
        if (active) { setLoading(false); setLoaded(true); }
      });
    const onRefresh = () => { void load(); };
    const onVisible = () => { if (document.visibilityState === "visible") void load(); };
    const interval = window.setInterval(onVisible, 30_000);
    window.addEventListener("sportsync:notifications-refresh", onRefresh);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("sportsync:notifications-refresh", onRefresh);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load]);

  const markAll = async () => {
    try {
      await markAllNotificationsRead();
      setItems((current) => current.map((item) => ({ ...item, readAt: item.readAt ?? new Date().toISOString() })));
      setUnreadCount(0);
      announceNotificationRefresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể cập nhật thông báo.");
    }
  };

  const sendBroadcast = async () => {
    if (!title.trim() || !body.trim()) {
      setError("Vui lòng nhập tiêu đề và nội dung thông báo.");
      return;
    }
    setSending(true);
    setError("");
    setNotice("");
    try {
      const result = await sendAdminBroadcast({
        audience,
        title: title.trim(),
        body: body.trim(),
        note: note.trim() || undefined,
      });
      setNotice(`Đã gửi thông báo tới ${result.recipientCount} tài khoản.`);
      setTitle("");
      setBody("");
      setNote("");
      void load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể gửi thông báo.");
    } finally {
      setSending(false);
    }
  };

  const openItem = async (item: AppNotification) => {
    if (!item.readAt) {
      try {
        await markNotificationRead(item.id);
        setItems((current) => current.map((row) => row.id === item.id ? { ...row, readAt: new Date().toISOString() } : row));
        setUnreadCount((current) => Math.max(0, current - 1));
        announceNotificationRefresh();
      } catch (cause) { setError(cause instanceof Error ? cause.message : "Không thể cập nhật thông báo."); }
    }
    navigate(notificationTarget(item, "ADMIN"));
  };

  const loadMore = async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    setError("");
    try {
      const result = await getNotifications({ limit: 30, cursor: nextCursor });
      setItems((current) => [...current, ...result.notifications.filter((item) =>
        !current.some((existing) => existing.id === item.id))]);
      setUnreadCount(result.unreadCount);
      setNextCursor(result.nextCursor);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Không thể tải thêm thông báo."); }
    finally { setLoadingMore(false); }
  };

  return (
    <AdminLayout
      title="Thông báo & gửi thông báo"
      description="Gửi thông báo hàng loạt tới nhóm người dùng và xem hộp thư của tài khoản quản trị."
    >
      <AdminFeedback error={error} notice={notice} />

      <div className="grid w-full grid-cols-12 items-start gap-6 mobile:grid-cols-1">
        <section className="col-span-5 flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm mobile:col-span-1" aria-label="Gửi thông báo hàng loạt">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="h-5 w-5">
                <path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1Z" />
                <path d="M15 8.5a5 5 0 0 1 0 7" />
                <path d="M18 5.5a9 9 0 0 1 0 13" />
              </svg>
            </span>
            <div>
              <h2 className="text-base font-bold text-neutral-900">Gửi thông báo hàng loạt</h2>
              <p className="mt-1 text-xs leading-relaxed text-neutral-500">Thông báo được thêm vào hộp thư của nhóm đang hoạt động và ghi vào nhật ký quản trị.</p>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-1.5 text-xs font-semibold text-neutral-700">
              Nhóm nhận
              <select className={smallInputClass} value={audience} onChange={(event) => setAudience(event.target.value as typeof audience)}>
                {(Object.keys(AUDIENCE_LABELS) as Array<keyof typeof AUDIENCE_LABELS>).map((value) => (
                  <option key={value} value={value}>{AUDIENCE_LABELS[value]}</option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-semibold text-neutral-700">
              Tiêu đề
              <input className={smallInputClass} maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Tiêu đề thông báo" />
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-semibold text-neutral-700">
              Nội dung
              <textarea className={`${inputClass} min-h-[120px] resize-y`} maxLength={2000} value={body} onChange={(event) => setBody(event.target.value)} placeholder="Nội dung thông báo" />
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-semibold text-neutral-700">
              Ghi chú kiểm toán <span className="font-normal text-neutral-400">(không bắt buộc)</span>
              <input className={smallInputClass} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Ví dụ: Thông báo bảo trì cuối tuần" />
            </label>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-neutral-100 pt-4">
            <p className="text-[11px] leading-relaxed text-neutral-500">Kiểm tra kỹ nhóm nhận trước khi gửi.</p>
            <button type="button" disabled={sending} onClick={() => void sendBroadcast()} className="flex-none rounded-lg bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-50">
              {sending ? "Đang gửi..." : "Gửi thông báo"}
            </button>
          </div>
        </section>

        <section className="col-span-7 flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm mobile:col-span-1" aria-label="Lịch sử thông báo">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 px-5 py-4">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-neutral-900">Hộp thư quản trị</h2>
              {unreadCount > 0 && <span className="rounded-full bg-brand-600 px-2 py-0.5 text-[11px] font-bold text-white">{unreadCount} chưa đọc</span>}
            </div>
            <button type="button" disabled={loading || unreadCount === 0} onClick={() => void markAll()} className="rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 disabled:opacity-50">
              Đánh dấu đã đọc
            </button>
          </div>

          {loading && !loaded ? (
            <AdminLoading>Đang tải thông báo...</AdminLoading>
          ) : items.length === 0 ? (
            <AdminEmpty>Bạn chưa có thông báo.</AdminEmpty>
          ) : (
            <div className="flex flex-col">
              {items.map((item) => (
                <button key={item.id} type="button" onClick={() => void openItem(item)} className={`flex w-full items-start gap-3 border-b border-neutral-100 px-5 py-4 text-left transition-colors last:border-b-0 hover:bg-neutral-50 ${item.readAt ? "" : "bg-brand-50/40"}`}>
                  <span className={`mt-1.5 h-2 w-2 flex-none rounded-full ${item.readAt ? "bg-neutral-300" : "bg-brand-600"}`} aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-neutral-900">{item.title}</span>
                      {!item.readAt && <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[10px] font-bold text-brand-700">Mới</span>}
                    </span>
                    <span className="mt-1 block text-sm leading-relaxed text-neutral-600">{item.body}</span>
                    <time className="mt-2 block text-[11px] text-neutral-400" dateTime={item.createdAt}>{formatTime(item.createdAt)}</time>
                  </span>
                </button>
              ))}
            </div>
          )}
          {nextCursor && <button type="button" disabled={loadingMore} onClick={() => void loadMore()} className="border-t border-neutral-100 px-5 py-3 text-sm font-semibold text-brand-700 disabled:opacity-60">{loadingMore ? "Đang tải…" : "Tải thêm"}</button>}
        </section>
      </div>
    </AdminLayout>
  );
}
