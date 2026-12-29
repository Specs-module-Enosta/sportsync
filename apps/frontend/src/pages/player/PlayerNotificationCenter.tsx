import React from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Button } from "@/ui/components/Button";
import { currentUser, type AuthUser } from "@/lib/auth-api";
import {
  getNotifications,
  announceNotificationRefresh,
  markAllNotificationsRead,
  markNotificationRead,
  notificationTarget,
  type AppNotification,
} from "@/lib/notifications-api";

const REFRESH_EVENT = "sportsync:notifications-refresh";

export default function PlayerNotificationCenter() {
  const navigate = useNavigate();
  const [account, setAccount] = React.useState<AuthUser | null>(null);
  const [items, setItems] = React.useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = React.useState(0);
  const [nextCursor, setNextCursor] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [error, setError] = React.useState("");
  const headerMode = account?.role === "VENUE_OWNER" ? "partner" : "player";

  const load = React.useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await getNotifications({ limit: 30 });
      setItems(result.notifications);
      setUnreadCount(result.unreadCount);
      setNextCursor(result.nextCursor);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể tải thông báo.");
    } finally { setLoading(false); }
  }, []);

  React.useEffect(() => {
    let active = true;
    currentUser().then((user) => {
      if (!active) return;
      setAccount(user);
      if (user) void load();
      else setLoading(false);
    }).catch(() => { if (active) { setAccount(null); setLoading(false); } });
    return () => { active = false; };
  }, [load]);

  React.useEffect(() => {
    const onRefresh = () => { if (account) void load(); };
    const onVisible = () => { if (account && document.visibilityState === "visible") void load(); };
    const interval = window.setInterval(onVisible, 30_000);
    window.addEventListener(REFRESH_EVENT, onRefresh);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener(REFRESH_EVENT, onRefresh);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [account, load]);

  const loadMore = async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    setError("");
    try {
      const result = await getNotifications({ limit: 30, cursor: nextCursor });
      setItems((current) => [...current, ...result.notifications.filter((item) =>
        !current.some((existing) => existing.id === item.id))]);
      setNextCursor(result.nextCursor);
      setUnreadCount(result.unreadCount);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Không thể tải thêm thông báo."); }
    finally { setLoadingMore(false); }
  };

  const markAll = async () => {
    try {
      await markAllNotificationsRead();
      setItems((current) => current.map((item) => ({ ...item, readAt: item.readAt ?? new Date().toISOString() })));
      setUnreadCount(0);
      announceNotificationRefresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Không thể cập nhật thông báo."); }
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
    navigate(notificationTarget(item, account?.role));
  };

  return (
    <div className="flex min-h-full w-full flex-col bg-page-background">
      <AppHeader mode={headerMode} />
      <main className="mx-auto flex w-full max-w-[900px] flex-col gap-6 px-6 py-10 mobile:px-4 mobile:py-6">
        <header className="flex flex-wrap items-end gap-4">
          <div className="mr-auto">
            <h1 className="text-heading-1 font-heading-1 text-default-font">Thông báo</h1>
            <p className="mt-2 text-body text-subtext-color">Các cập nhật về tài khoản, giao dịch, trận đấu và đặt sân.</p>
          </div>
          <Button variant="secondary" onClick={() => void load()} disabled={loading}>Làm mới</Button>
          <Button variant="secondary" disabled={!account || unreadCount === 0} onClick={() => void markAll()}>Đánh dấu đã đọc</Button>
        </header>

        {!account && !loading && <p className="rounded-xl border border-neutral-border bg-white p-6 text-sm text-neutral-600">Đăng nhập để xem thông báo của bạn.</p>}
        {loading && <p className="rounded-xl border border-neutral-border bg-white p-6 text-sm text-neutral-600">Đang tải thông báo…</p>}
        {error && <p role="alert" className="rounded-xl border border-error-200 bg-error-50 p-4 text-sm text-error-700">{error}</p>}
        {!loading && account && !error && items.length === 0 && <p className="rounded-xl border border-neutral-border bg-white p-8 text-center text-sm text-neutral-600">Bạn chưa có thông báo.</p>}

        {!loading && items.length > 0 && (
          <section className="overflow-hidden rounded-2xl border border-solid border-neutral-border bg-white" aria-label="Lịch sử thông báo">
            {items.map((item) => (
              <button key={item.id} type="button" onClick={() => void openItem(item)} className={`flex w-full items-start gap-3 border-b border-neutral-100 px-5 py-4 text-left last:border-b-0 hover:bg-neutral-50 mobile:px-4 ${item.readAt ? "" : "bg-brand-50/50"}`}>
                <span className={`mt-2 h-2.5 w-2.5 flex-none rounded-full ${item.readAt ? "bg-neutral-300" : "bg-brand-600"}`} aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-default-font">{item.title}</span>
                  <span className="mt-1 block text-sm text-neutral-700">{item.body}</span>
                  <time className="mt-2 block text-xs text-neutral-500" dateTime={item.createdAt}>{new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.createdAt))}</time>
                </span>
                {!item.readAt && <span className="rounded-full bg-brand-100 px-2 py-1 text-xs font-semibold text-brand-700">Mới</span>}
              </button>
            ))}
          </section>
        )}
        {nextCursor && <Button variant="secondary" disabled={loadingMore} onClick={() => void loadMore()}>{loadingMore ? "Đang tải…" : "Tải thêm"}</Button>}
      </main>
    </div>
  );
}
