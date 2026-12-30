import React from "react";
import { useNavigate } from "react-router-dom";
import { currentUser, type AuthUser } from "@/lib/auth-api";
import {
  announceNotificationRefresh,
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  notificationTarget,
  type AppNotification,
  type NotificationList,
} from "@/lib/notifications-api";
import {
  getPushReadiness,
  enableBrowserPush,
  listenForForegroundMessages,
  syncGrantedBrowserPush,
} from "@/lib/firebase";

export interface NotificationMenuRootProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}

const emptyList: NotificationList = { notifications: [], unreadCount: 0, nextCursor: null };
const REFRESH_EVENT = "sportsync:notifications-refresh";
const CHANNEL_NAME = "sportsync-notifications";

function readableDate(value: string) {
  const minutes = Math.round((new Date(value).getTime() - Date.now()) / 60_000);
  if (Math.abs(minutes) < 1) return "vừa xong";
  if (Math.abs(minutes) < 60) return new Intl.RelativeTimeFormat("vi", { numeric: "auto" }).format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return new Intl.RelativeTimeFormat("vi", { numeric: "auto" }).format(hours, "hour");
  const days = Math.round(hours / 24);
  if (Math.abs(days) < 7) return new Intl.RelativeTimeFormat("vi", { numeric: "auto" }).format(days, "day");
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" }).format(new Date(value));
}

export const NotificationMenu = React.forwardRef<HTMLDivElement, NotificationMenuRootProps>(
  function NotificationMenu({ className = "", ...props }, ref) {
    const navigate = useNavigate();
    const rootRef = React.useRef<HTMLDivElement | null>(null);
    const [open, setOpen] = React.useState(false);
    const [account, setAccount] = React.useState<AuthUser | null>(null);
    const [list, setList] = React.useState(emptyList);
    const [loading, setLoading] = React.useState(false);
    const [loadingMore, setLoadingMore] = React.useState(false);
    const [error, setError] = React.useState("");
    const [pushStatus, setPushStatus] = React.useState<"checking" | "unsupported" | "missing-config" | "denied" | "ask" | "granted" | "registered" | "failed">("checking");
    const [enabling, setEnabling] = React.useState(false);

    const setRootRef = React.useCallback((node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    }, [ref]);

    const refresh = React.useCallback(async () => {
      if (!account) {
        setList(emptyList);
        return;
      }
      setLoading(true);
      setError("");
      try { setList(await getNotifications({ limit: 30 })); }
      catch (cause) { setError(cause instanceof Error ? cause.message : "Không thể tải thông báo."); }
      finally { setLoading(false); }
    }, [account]);

    React.useEffect(() => {
      let live = true;
      currentUser().then((user) => { if (live) setAccount(user); }).catch(() => { if (live) setAccount(null); });
      void getPushReadiness().then((readiness) => {
        if (!live) return;
        if (readiness !== "ready") setPushStatus(readiness);
        else if (Notification.permission === "denied") setPushStatus("denied");
        else if (Notification.permission === "granted") setPushStatus("granted");
        else setPushStatus("ask");
      }).catch(() => { if (live) setPushStatus("unsupported"); });
      return () => { live = false; };
    }, []);

    React.useEffect(() => {
      if (!account) return;
      void refresh();
      if ("Notification" in window && Notification.permission === "granted") {
        void syncGrantedBrowserPush().then((registered) => {
          if (registered) setPushStatus("registered");
        }).catch(() => setPushStatus("failed"));
      }
    }, [account, refresh]);

    React.useEffect(() => {
      let unsubscribe: (() => void) | undefined;
      let active = true;
      void listenForForegroundMessages(() => {
      announceNotificationRefresh();
        void refresh();
      }).then((stop) => { if (active) unsubscribe = stop; else stop(); });

      const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(CHANNEL_NAME) : null;
      const onChannelMessage = (event: MessageEvent<{ type?: string }>) => {
        if (event.data?.type !== "refresh") return;
        window.dispatchEvent(new Event(REFRESH_EVENT));
        void refresh();
      };
      channel?.addEventListener("message", onChannelMessage);
      const onVisible = () => { if (document.visibilityState === "visible") void refresh(); };
      document.addEventListener("visibilitychange", onVisible);
      window.addEventListener("focus", onVisible);
      const interval = window.setInterval(onVisible, 30_000);
      return () => {
        active = false;
        unsubscribe?.();
        channel?.removeEventListener("message", onChannelMessage);
        channel?.close();
        document.removeEventListener("visibilitychange", onVisible);
        window.removeEventListener("focus", onVisible);
        window.clearInterval(interval);
      };
    }, [refresh]);

    React.useEffect(() => {
      if (!open) return;
      const onPointerDown = (event: PointerEvent) => {
        if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false);
      };
      const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
      document.addEventListener("pointerdown", onPointerDown);
      document.addEventListener("keydown", onKeyDown);
      return () => {
        document.removeEventListener("pointerdown", onPointerDown);
        document.removeEventListener("keydown", onKeyDown);
      };
    }, [open]);

    const enable = async () => {
      setEnabling(true);
      setError("");
      try {
        const result = await enableBrowserPush();
        setPushStatus(result === "registered" ? "registered" : result);
      } catch (cause) {
        setPushStatus("failed");
        setError(cause instanceof Error ? cause.message : "Không thể đăng ký thông báo đẩy.");
      } finally { setEnabling(false); }
    };

    const readAll = async () => {
      try {
        await markAllNotificationsRead();
        setList((current) => ({
          ...current,
          unreadCount: 0,
          notifications: current.notifications.map((item) => ({ ...item, readAt: item.readAt ?? new Date().toISOString() })),
        }));
      announceNotificationRefresh();
      } catch (cause) { setError(cause instanceof Error ? cause.message : "Không thể cập nhật thông báo."); }
    };

    const loadMore = async () => {
      if (!list.nextCursor || loadingMore) return;
      setLoadingMore(true);
      setError("");
      try {
        const page = await getNotifications({ limit: 30, cursor: list.nextCursor });
        setList((current) => ({
          ...page,
          notifications: [...current.notifications, ...page.notifications.filter((item) =>
            !current.notifications.some((existing) => existing.id === item.id))],
        }));
      } catch (cause) { setError(cause instanceof Error ? cause.message : "Không thể tải thêm thông báo."); }
      finally { setLoadingMore(false); }
    };

    const openNotification = async (item: AppNotification) => {
      if (!item.readAt) {
        try {
          await markNotificationRead(item.id);
          setList((current) => ({
            ...current,
            unreadCount: Math.max(0, current.unreadCount - 1),
            notifications: current.notifications.map((row) => row.id === item.id ? { ...row, readAt: new Date().toISOString() } : row),
          }));
          announceNotificationRefresh();
        } catch (cause) { setError(cause instanceof Error ? cause.message : "Không thể cập nhật thông báo."); }
      }
      setOpen(false);
      navigate(notificationTarget(item, account?.role));
    };

    return (
      <div ref={setRootRef} className={`relative ${className}`} {...props}>
        <button
          type="button"
          aria-label={`Thông báo${list.unreadCount ? `, ${list.unreadCount} chưa đọc` : ""}`}
          aria-expanded={open}
          aria-haspopup="dialog"
          onClick={() => { setOpen((value) => !value); if (!open) void refresh(); }}
          className="relative flex h-10 w-10 items-center justify-center rounded-full border border-solid border-neutral-border bg-white text-neutral-700 hover:bg-neutral-50"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M10 21h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          {list.unreadCount > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-error-600 px-1 text-[10px] font-bold text-white">{list.unreadCount > 99 ? "99+" : list.unreadCount}</span>}
        </button>

        {open && (
          <section className="absolute right-0 z-50 mt-2 flex max-h-[min(75vh,620px)] w-[min(390px,calc(100vw-24px))] flex-col overflow-hidden rounded-2xl border border-solid border-neutral-border bg-white shadow-xl" aria-label="Danh sách thông báo" role="dialog">
            <header className="flex items-center justify-between border-b border-neutral-200 px-4 py-3">
              <h2 className="font-semibold text-default-font">Thông báo</h2>
              <div className="flex items-center gap-3">
                <button type="button" aria-label="Làm mới thông báo" onClick={() => void refresh()} className="text-xs font-semibold text-brand-700">Làm mới</button>
                <button type="button" onClick={() => void readAll()} disabled={!account || list.unreadCount === 0} className="text-xs font-semibold text-brand-700 disabled:opacity-50">Đánh dấu đã đọc</button>
              </div>
            </header>

            {account && (pushStatus === "ask" || pushStatus === "granted" || pushStatus === "failed") && (
              <div className="border-b border-neutral-200 bg-brand-50 px-4 py-3 text-sm">
                <p className="text-neutral-700">{pushStatus === "failed" ? "Đăng ký thông báo đẩy chưa thành công." : "Bật thông báo đẩy để nhận cập nhật khi bạn không mở Sport Sync."}</p>
                <button type="button" onClick={() => void enable()} disabled={enabling} className="mt-2 rounded-lg bg-brand-700 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60">
                  {enabling ? "Đang đăng ký…" : "Bật thông báo"}
                </button>
              </div>
            )}
            {pushStatus === "denied" && <p className="border-b border-neutral-200 px-4 py-3 text-xs text-neutral-600">Thông báo đẩy đang bị chặn. Bạn có thể bật quyền trong cài đặt trình duyệt.</p>}
            {pushStatus === "unsupported" && <p className="border-b border-neutral-200 px-4 py-3 text-xs text-neutral-600">Trình duyệt này chưa hỗ trợ thông báo đẩy.</p>}
            {pushStatus === "missing-config" && <p className="border-b border-neutral-200 px-4 py-3 text-xs text-neutral-600">Thiếu cấu hình Firebase Web hoặc VAPID key. Cấu hình VITE_FIREBASE_* trong môi trường frontend rồi khởi động lại ứng dụng.</p>}
            {pushStatus === "registered" && <p className="border-b border-neutral-200 px-4 py-3 text-xs text-success-700">Thông báo đẩy đã được bật trên trình duyệt này.</p>}

            <div className="min-h-24 overflow-y-auto">
              {!account && <p className="px-4 py-8 text-center text-sm text-neutral-500">Đăng nhập để xem thông báo của bạn.</p>}
              {account && loading && list.notifications.length === 0 && <p className="px-4 py-8 text-center text-sm text-neutral-500">Đang tải thông báo…</p>}
              {account && error && <div role="alert" className="px-4 py-3 text-sm text-error-700"><p>{error}</p><button type="button" onClick={() => void refresh()} className="mt-2 font-semibold underline">Thử lại</button></div>}
              {account && !loading && !error && list.notifications.length === 0 && <p className="px-4 py-8 text-center text-sm text-neutral-500">Bạn chưa có thông báo.</p>}
              {account && list.notifications.map((item) => (
                <button key={item.id} type="button" onClick={() => void openNotification(item)} className={`flex w-full flex-col gap-1 border-b border-neutral-100 px-4 py-3 text-left hover:bg-neutral-50 ${item.readAt ? "" : "bg-brand-50/60"}`}>
                  <span className="flex items-start gap-2 text-sm font-semibold text-default-font"><span className={`mt-1.5 h-2 w-2 flex-none rounded-full ${item.readAt ? "bg-transparent" : "bg-brand-600"}`} />{item.title}</span>
                  <span className="pl-4 text-sm text-neutral-700">{item.body}</span>
                  <time className="pl-4 text-xs text-neutral-500" dateTime={item.createdAt}>{readableDate(item.createdAt)}</time>
                </button>
              ))}
              {account && list.nextCursor && <button type="button" disabled={loadingMore} onClick={() => void loadMore()} className="w-full px-4 py-3 text-center text-sm font-semibold text-brand-700 disabled:opacity-60">{loadingMore ? "Đang tải…" : "Tải thêm"}</button>}
            </div>
            <button type="button" onClick={() => { setOpen(false); navigate(account?.role === "ADMIN" ? "/quan-tri/thong-bao" : "/nguoi-choi/trung-tam-thong-bao"); }} className="border-t border-neutral-200 px-4 py-3 text-center text-sm font-semibold text-brand-700">Mở trung tâm thông báo</button>
          </section>
        )}
      </div>
    );
  },
);
