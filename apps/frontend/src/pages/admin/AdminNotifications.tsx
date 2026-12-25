import React from "react";
import { useNavigate } from "react-router-dom";
import { currentUser, type AuthUser } from "@/lib/auth-api";
import { getNotifications, markAllNotificationsRead, markNotificationRead, type AppNotification } from "@/lib/notifications-api";
import { AdminNotificationMenu } from "@/ui/components/AdminNotificationMenu";
import { BrandLogo } from "@/ui/components/BrandLogo";

const navigation = [
  ["Tổng quan", "/quan-tri/tong-quan"],
  ["Người chơi", "/quan-tri/nguoi-choi"],
  ["Đội", "/quan-tri/doi"],
  ["Giao dịch & hoàn tiền", "/quan-tri/giao-dich-hoan-tien"],
  ["Đánh giá", "/quan-tri/danh-gia"],
  ["Thông báo", "/quan-tri/thong-bao"],
  ["Sân đối tác", "/quan-tri/san-doi-tac"],
  ["Duyệt đối tác", "/quan-tri/duyet-doi-tac"],
  ["Đối soát doanh thu", "/quan-tri/doi-soat-doanh-thu"],
] as const;

export default function AdminNotifications() {
  const navigate = useNavigate();
  const [account, setAccount] = React.useState<AuthUser | null>(null);
  const [items, setItems] = React.useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");

  const load = React.useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await getNotifications();
      setItems(result.notifications);
      setUnreadCount(result.unreadCount);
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
    window.addEventListener("sportsync:notifications-refresh", onRefresh);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("sportsync:notifications-refresh", onRefresh);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [account, load]);

  const markAll = async () => {
    try {
      await markAllNotificationsRead();
      setItems((current) => current.map((item) => ({ ...item, readAt: item.readAt ?? new Date().toISOString() })));
      setUnreadCount(0);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Không thể cập nhật thông báo."); }
  };

  const openItem = async (item: AppNotification) => {
    if (!item.readAt) {
      try { await markNotificationRead(item.id); } catch { /* Keep navigation available if marking read fails. */ }
    }
    if (item.type === "PAYMENT_RECONCILIATION") navigate("/quan-tri/giao-dich-hoan-tien");
    else if (item.matchRoomId) navigate(`/quan-tri/doi?matchId=${encodeURIComponent(item.matchRoomId)}`);
    void load();
  };

  return (
    <div className="flex min-h-screen w-full bg-page-background max-lg:flex-col">
      <aside className="flex w-64 flex-none flex-col gap-5 border-r border-neutral-border bg-white p-4 max-lg:w-full max-lg:flex-row max-lg:items-center max-lg:overflow-x-auto max-lg:border-b max-lg:border-r-0">
        <BrandLogo badge="Quản trị" onClick={() => navigate("/quan-tri/tong-quan")} />
        <nav aria-label="Điều hướng quản trị" className="flex w-full flex-col gap-1 max-lg:flex-row">
          {navigation.map(([label, path]) => (
            <button key={path} type="button" aria-current={path === "/quan-tri/thong-bao" ? "page" : undefined} onClick={() => navigate(path)} className={`rounded-lg px-3 py-2 text-left text-sm font-medium max-lg:whitespace-nowrap ${path === "/quan-tri/thong-bao" ? "bg-brand-50 text-brand-700" : "text-neutral-700 hover:bg-neutral-50"}`}>
              {label}
            </button>
          ))}
        </nav>
      </aside>

      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-6 py-8 mobile:px-4">
        <header className="flex flex-wrap items-center gap-3">
          <div className="mr-auto">
            <h1 className="text-heading-1 font-heading-1 text-default-font">Thông báo quản trị</h1>
            <p className="mt-1 text-sm text-neutral-600">Thông báo được gửi tới tài khoản quản trị đang đăng nhập.</p>
          </div>
          <AdminNotificationMenu />
          <button type="button" disabled={!account || unreadCount === 0} onClick={() => void markAll()} className="rounded-lg border border-neutral-300 px-3 py-2 text-sm font-semibold text-neutral-700 disabled:opacity-50">Đánh dấu đã đọc</button>
        </header>

        {!account && !loading && <p className="rounded-xl border border-neutral-200 bg-white p-6 text-sm text-neutral-600">Đăng nhập để xem thông báo của bạn.</p>}
        {loading && <p className="rounded-xl border border-neutral-200 bg-white p-6 text-sm text-neutral-600">Đang tải thông báo…</p>}
        {error && <p role="alert" className="rounded-xl border border-error-200 bg-error-50 p-4 text-sm text-error-700">{error}</p>}
        {!loading && account && !error && items.length === 0 && <p className="rounded-xl border border-neutral-200 bg-white p-8 text-center text-sm text-neutral-600">Bạn chưa có thông báo.</p>}
        {!loading && items.length > 0 && (
          <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white" aria-label="Lịch sử thông báo">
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
      </main>
    </div>
  );
}
