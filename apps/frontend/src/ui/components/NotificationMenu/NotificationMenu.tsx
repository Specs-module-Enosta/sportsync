import React from "react";
import { useNavigate } from "react-router-dom";
import { currentUser, type AuthUser } from "@/lib/auth-api";
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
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

const emptyList: NotificationList = { notifications: [], unreadCount: 0 };

function notificationPath(notification: AppNotification, role?: AuthUser["role"]) {
  if (role === "ADMIN") return "/quan-tri/thong-bao";
  if (notification.type === "BOOKING_REQUEST") return "/doi-tac/quan-ly-luot-dat";
  if (role === "VENUE_OWNER") return "/doi-tac/quan-ly-luot-dat";
  if (notification.matchRoomId) {
    return `/nguoi-choi/chi-tiet-doi-cua-toi?matchId=${encodeURIComponent(notification.matchRoomId)}`;
  }
  return "/nguoi-choi/trung-tam-thong-bao";
}

function readableDate(value: string) {
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" }).format(new Date(value));
}

export const NotificationMenu = React.forwardRef<HTMLDivElement, NotificationMenuRootProps>(
  function NotificationMenu({ className = "", ...props }, ref) {
    const navigate = useNavigate();
    const [open, setOpen] = React.useState(false);
    const [account, setAccount] = React.useState<AuthUser | null>(null);
    const [list, setList] = React.useState(emptyList);
    const [loading, setLoading] = React.useState(false);
    const [error, setError] = React.useState("");
    const [pushStatus, setPushStatus] = React.useState<"checking" | "unsupported" | "missing-config" | "denied" | "ask" | "granted" | "registered" | "failed">("checking");
    const [enabling, setEnabling] = React.useState(false);
    const [toast, setToast] = React.useState("");

    const refresh = React.useCallback(async () => {
      if (!account) return;
      setLoading(true);
      setError("");
      try { setList(await getNotifications()); }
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
      if (Notification.permission === "granted") {
        void syncGrantedBrowserPush().then((registered) => {
          if (registered) setPushStatus("registered");
        }).catch(() => setPushStatus("failed"));
      }
    }, [account, refresh]);

    React.useEffect(() => {
      let unsubscribe: (() => void) | undefined;
      let active = true;
      void listenForForegroundMessages((message) => {
        setToast(message.title ? `${message.title}: ${message.body}` : message.body);
        window.dispatchEvent(new Event("sportsync:notifications-refresh"));
        void refresh();
      }).then((stop) => { if (active) unsubscribe = stop; else stop(); });
      const onVisible = () => { if (document.visibilityState === "visible") void refresh(); };
      document.addEventListener("visibilitychange", onVisible);
      return () => { active = false; unsubscribe?.(); document.removeEventListener("visibilitychange", onVisible); };
    }, [refresh]);

    React.useEffect(() => {
      if (!toast) return;
      const timeout = window.setTimeout(() => setToast(""), 6000);
      return () => window.clearTimeout(timeout);
    }, [toast]);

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
        setList((current) => ({ ...current, unreadCount: 0, notifications: current.notifications.map((item) => ({ ...item, readAt: item.readAt ?? new Date().toISOString() })) }));
      } catch (cause) { setError(cause instanceof Error ? cause.message : "Không thể cập nhật thông báo."); }
    };

    const openNotification = async (item: AppNotification) => {
      if (!item.readAt) {
        try { await markNotificationRead(item.id); } catch { /* Navigation still works if marking read is temporarily unavailable. */ }
      }
      setOpen(false);
      navigate(notificationPath(item, account?.role));
      void refresh();
    };

    return (
      <div ref={ref} className={`relative ${className}`} {...props}>
        <button
          type="button"
          aria-label={`Thông báo${list.unreadCount ? `, ${list.unreadCount} chưa đọc` : ""}`}
          aria-expanded={open}
          onClick={() => { setOpen((value) => !value); if (!open) void refresh(); }}
          className="relative flex h-10 w-10 items-center justify-center rounded-full border border-solid border-neutral-border bg-white text-neutral-700 hover:bg-neutral-50"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22c1.1 0 2-.9 2-2h-4a2 2 0 0 0 2 2m6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1z" fill="currentColor" /></svg>
          {list.unreadCount > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-error-600 px-1 text-[10px] font-bold text-white">{list.unreadCount > 99 ? "99+" : list.unreadCount}</span>}
        </button>

        {open && (
          <section className="absolute right-0 z-50 mt-2 flex max-h-[min(75vh,620px)] w-[min(390px,calc(100vw-24px))] flex-col overflow-hidden rounded-2xl border border-solid border-neutral-border bg-white shadow-xl" aria-label="Danh sách thông báo">
            <header className="flex items-center justify-between border-b border-neutral-200 px-4 py-3">
              <h2 className="font-semibold text-default-font">Thông báo</h2>
              <button type="button" onClick={() => void readAll()} disabled={!account || list.unreadCount === 0} className="text-xs font-semibold text-brand-700 disabled:opacity-50">Đánh dấu đã đọc</button>
            </header>

            {account && (pushStatus === "ask" || pushStatus === "granted" || pushStatus === "failed") && (
              <div className="border-b border-neutral-200 bg-brand-50 px-4 py-3 text-sm">
                <p className="text-neutral-700">{pushStatus === "failed" ? "Đăng ký thông báo đẩy chưa thành công." : "Bật thông báo để nhận cập nhật trận đấu và đặt sân trên trình duyệt."}</p>
                <button type="button" onClick={() => void enable()} disabled={enabling} className="mt-2 rounded-lg bg-brand-700 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60">
                  {enabling ? "Đang đăng ký…" : "Bật thông báo"}
                </button>
              </div>
            )}
            {pushStatus === "denied" && <p className="border-b border-neutral-200 px-4 py-3 text-xs text-neutral-600">Thông báo đang bị chặn. Hãy cho phép thông báo trong cài đặt quyền của trình duyệt rồi tải lại trang.</p>}
            {pushStatus === "unsupported" && <p className="border-b border-neutral-200 px-4 py-3 text-xs text-neutral-600">Trình duyệt này chưa hỗ trợ thông báo đẩy.</p>}
            {pushStatus === "missing-config" && <p className="border-b border-neutral-200 px-4 py-3 text-xs text-neutral-600">Thiếu Firebase VAPID public key. Thêm VITE_FIREBASE_VAPID_KEY vào sportsync-frontend/.env rồi khởi động lại Vite.</p>}
            {pushStatus === "registered" && <p className="border-b border-neutral-200 px-4 py-3 text-xs text-success-700">Thông báo đẩy đã được bật trên trình duyệt này.</p>}

            <div className="min-h-24 overflow-y-auto">
              {!account && <p className="px-4 py-8 text-center text-sm text-neutral-500">Đăng nhập để xem thông báo của bạn.</p>}
              {account && loading && list.notifications.length === 0 && <p className="px-4 py-8 text-center text-sm text-neutral-500">Đang tải thông báo…</p>}
              {account && error && <p role="alert" className="px-4 py-3 text-sm text-error-700">{error}</p>}
              {account && !loading && !error && list.notifications.length === 0 && <p className="px-4 py-8 text-center text-sm text-neutral-500">Bạn chưa có thông báo.</p>}
              {account && list.notifications.map((item) => (
                <button key={item.id} type="button" onClick={() => void openNotification(item)} className={`flex w-full flex-col gap-1 border-b border-neutral-100 px-4 py-3 text-left hover:bg-neutral-50 ${item.readAt ? "" : "bg-brand-50/60"}`}>
                  <span className="flex items-start gap-2 text-sm font-semibold text-default-font"><span className={`mt-1.5 h-2 w-2 flex-none rounded-full ${item.readAt ? "bg-transparent" : "bg-brand-600"}`} />{item.title}</span>
                  <span className="pl-4 text-sm text-neutral-700">{item.body}</span>
                  <time className="pl-4 text-xs text-neutral-500" dateTime={item.createdAt}>{readableDate(item.createdAt)}</time>
                </button>
              ))}
            </div>
            <button type="button" onClick={() => { setOpen(false); navigate(account?.role === "ADMIN" ? "/quan-tri/thong-bao" : "/nguoi-choi/trung-tam-thong-bao"); }} className="border-t border-neutral-200 px-4 py-3 text-center text-sm font-semibold text-brand-700">Mở trung tâm thông báo</button>
          </section>
        )}
        {toast && <div role="status" className="fixed bottom-4 right-4 z-[100] max-w-sm rounded-xl bg-neutral-900 px-4 py-3 text-sm text-white shadow-xl">{toast}</div>}
      </div>
    );
  },
);
