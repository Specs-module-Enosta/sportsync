import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { currentUser, signOut, type AuthUser } from "@/lib/auth-api";
import { NotificationMenu } from "@/ui/components/NotificationMenu";

type NavIconName =
  | "overview"
  | "players"
  | "teams"
  | "transactions"
  | "venues"
  | "approval"
  | "revenue"
  | "trust"
  | "reviews"
  | "reports"
  | "sports"
  | "audit"
  | "settings"
  | "broadcast"
  | "logout";

const ICONS: Record<NavIconName, ReactNode> = {
  overview: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  players: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </>
  ),
  teams: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
      <path d="M16 5.5a3.5 3.5 0 0 1 0 6.8" />
      <path d="M17.5 14.5A6 6 0 0 1 21.5 20" />
    </>
  ),
  transactions: (
    <>
      <rect x="2.5" y="5" width="19" height="14" rx="2" />
      <path d="M2.5 10h19" />
      <path d="M6 15h4" />
    </>
  ),
  venues: (
    <>
      <path d="M4 21V8l8-5 8 5v13" />
      <path d="M9 21v-6h6v6" />
      <path d="M9 10h.01M15 10h.01" />
    </>
  ),
  approval: (
    <>
      <path d="M9 4h6a1 1 0 0 1 1 1v1H8V5a1 1 0 0 1 1-1Z" />
      <path d="M8 6H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-2" />
      <path d="m9 14 2 2 4-4" />
    </>
  ),
  revenue: (
    <>
      <path d="M4 20V10" />
      <path d="M10 20V4" />
      <path d="M16 20v-7" />
      <path d="M22 20H2" />
    </>
  ),
  trust: (
    <>
      <path d="M12 3 4.5 6v5.5c0 4.5 3.1 7.8 7.5 9.5 4.4-1.7 7.5-5 7.5-9.5V6L12 3Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  reviews: (
    <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9L12 3Z" />
  ),
  reports: (
    <>
      <path d="M5 21V4" />
      <path d="M5 5c4-3 8 3 14 0v10c-6 3-10-3-14 0" />
    </>
  ),
  sports: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 4.5c1.5 3 1.5 5.5 0 8.5M16 4.5c-1.5 3-1.5 5.5 0 8.5" />
      <path d="M3.5 10.5h17M4 15.5h16" />
    </>
  ),
  audit: (
    <>
      <path d="M4 5h16" />
      <path d="M4 12h16" />
      <path d="M4 19h10" />
      <circle cx="19" cy="19" r="2" />
    </>
  ),
  settings: (
    <>
      <path d="M4 6h10M18 6h2" />
      <circle cx="16" cy="6" r="2" />
      <path d="M4 12h2M10 12h10" />
      <circle cx="8" cy="12" r="2" />
      <path d="M4 18h10M18 18h2" />
      <circle cx="16" cy="18" r="2" />
    </>
  ),
  broadcast: (
    <>
      <path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1Z" />
      <path d="M15 8.5a5 5 0 0 1 0 7" />
      <path d="M18 5.5a9 9 0 0 1 0 13" />
    </>
  ),
  logout: (
    <>
      <path d="M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5" />
      <path d="m15 8 4 4-4 4" />
      <path d="M19 12H9" />
    </>
  ),
};

function AdminIcon({ name, className = "h-4 w-4" }: { name: NavIconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {ICONS[name]}
    </svg>
  );
}

const NAV_GROUPS: Array<{
  label?: string;
  items: Array<{ label: string; path: string; icon: NavIconName; match?: string }>;
}> = [
  {
    items: [
      { label: "Tổng quan", path: "/quan-tri/tong-quan", icon: "overview" },
    ],
  },
  {
    label: "Vận hành",
    items: [
      { label: "Người chơi", path: "/quan-tri/nguoi-choi", icon: "players" },
      { label: "Đội đang mở", path: "/quan-tri/doi", icon: "teams" },
      { label: "Giao dịch & hoàn tiền", path: "/quan-tri/giao-dich-hoan-tien", icon: "transactions", match: "/quan-tri/chi-tiet-hoan-tien" },
      { label: "Sân đối tác", path: "/quan-tri/san-doi-tac", icon: "venues" },
      { label: "Duyệt hồ sơ đối tác", path: "/quan-tri/duyet-doi-tac", icon: "approval" },
      { label: "Đối soát doanh thu", path: "/quan-tri/doi-soat-doanh-thu", icon: "revenue" },
    ],
  },
  {
    label: "Kiểm duyệt",
    items: [
      { label: "Điểm uy tín", path: "/quan-tri/trust-score", icon: "trust" },
      { label: "Đánh giá", path: "/quan-tri/danh-gia", icon: "reviews" },
      { label: "Báo cáo vi phạm", path: "/quan-tri/bao-cao-vi-pham", icon: "reports" },
    ],
  },
  {
    label: "Hệ thống",
    items: [
      { label: "Cấu hình môn thể thao", path: "/quan-tri/mon-the-thao", icon: "sports" },
      { label: "Nhật ký quản trị", path: "/quan-tri/nhat-ky-quan-tri", icon: "audit" },
      { label: "Cài đặt hệ thống", path: "/quan-tri/cai-dat-he-thong", icon: "settings" },
    ],
  },
];

function isActive(pathname: string, item: { path: string; match?: string }) {
  return pathname === item.path || (!!item.match && pathname.startsWith(item.match));
}

function accountName(account: AuthUser | null) {
  if (!account) return "Quản trị viên";
  return account.email || "Quản trị viên";
}

function accountInitials(account: AuthUser | null) {
  const name = accountName(account).trim();
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export default function AdminLayout({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [signingOut, setSigningOut] = useState(false);
  const [account, setAccount] = useState<AuthUser | null>(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    currentUser()
      .then((user) => { if (active) setAccount(user); })
      .catch(() => { /* AdminGuard already checked the session. */ });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!accountMenuOpen) return;
    function handlePointerDown(event: MouseEvent) {
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target as Node)) setAccountMenuOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setAccountMenuOpen(false);
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [accountMenuOpen]);

  async function logOut() {
    if (signingOut) return;
    setAccountMenuOpen(false);
    setSigningOut(true);
    try {
      await signOut();
    } catch {
      // The session cookie may already be expired; go to sign in either way.
    } finally {
      navigate("/dang-nhap");
      setSigningOut(false);
    }
  }

  return (
    <div className="flex min-h-screen w-full items-stretch bg-neutral-50 mobile:flex-col">
      <aside className="sticky top-0 flex h-screen w-64 flex-none flex-col overflow-hidden bg-neutral-950 text-white mobile:relative mobile:h-auto mobile:w-full mobile:overflow-visible">
        <div className="flex items-center gap-3 px-5 py-5 mobile:px-4 mobile:py-3">
          <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-700 text-lg font-black text-white shadow-lg shadow-brand-900/30">
            S
          </span>
          <div className="min-w-0">
            <p className="text-[15px] font-bold leading-tight tracking-tight">SportSync</p>
            <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-neutral-400">Quản trị vận hành</p>
          </div>
        </div>

        <nav
          aria-label="Điều hướng quản trị"
          className="flex min-h-0 w-full flex-1 flex-col gap-5 overflow-y-auto px-3 pb-4 mobile:flex-none mobile:flex-row mobile:items-center mobile:gap-1 mobile:overflow-x-auto mobile:border-t mobile:border-white/10 mobile:px-3 mobile:py-2 mobile:whitespace-nowrap"
        >
          {NAV_GROUPS.map((group, groupIndex) => (
            <div key={group.label ?? groupIndex} className="contents">
              {group.label && (
                <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-500 mobile:hidden">
                  {group.label}
                </p>
              )}
              {group.items.map((item) => {
                const active = isActive(pathname, item);
                return (
                  <button
                    key={item.path}
                    type="button"
                    aria-current={active ? "page" : undefined}
                    className={`group relative flex min-h-[40px] w-full flex-none items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-brand-400 mobile:w-auto mobile:flex-none ${
                      active
                        ? "bg-white/10 text-white shadow-inner shadow-white/5"
                        : "text-neutral-400 hover:bg-white/5 hover:text-white"
                    }`}
                    onClick={() => navigate(item.path)}
                  >
                    {active && <span aria-hidden="true" className="absolute bottom-2 left-0 top-2 w-0.5 rounded-full bg-brand-400 mobile:hidden" />}
                    <AdminIcon name={item.icon} className={`h-4 w-4 flex-none ${active ? "text-brand-300" : "text-neutral-500 group-hover:text-neutral-300"}`} />
                    {item.label}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 w-full flex-none items-center justify-between gap-3 border-b border-neutral-200 bg-white/90 px-8 backdrop-blur mobile:px-4">
          <div className="flex min-w-0 items-center gap-2 text-xs font-medium text-neutral-500">
            <span className="text-neutral-400">Cổng quản trị</span>
            <span aria-hidden="true" className="text-neutral-300">/</span>
            <span className="truncate font-semibold text-neutral-800">{title}</span>
          </div>

          <div className="flex flex-none items-center gap-2">
            <button
              type="button"
              onClick={() => navigate("/quan-tri/thong-bao")}
              className={`hidden h-10 items-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-colors mobile:hidden ${
                pathname === "/quan-tri/thong-bao"
                  ? "border-brand-200 bg-brand-50 text-brand-700"
                  : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
              }`}
            >
              <AdminIcon name="broadcast" className="h-4 w-4" />
              Gửi thông báo
            </button>
            <NotificationMenu />
            <div className="mx-1 h-8 w-px bg-neutral-200 mobile:hidden" aria-hidden="true" />
            <div ref={accountMenuRef} className="relative">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={accountMenuOpen}
                aria-label="Mở menu tài khoản quản trị"
                className="flex h-10 items-center gap-2 rounded-lg px-1.5 transition-colors hover:bg-neutral-100"
                onClick={() => setAccountMenuOpen((open) => !open)}
              >
                <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-neutral-900 text-[11px] font-bold text-white">
                  {accountInitials(account)}
                </span>
                <span className="min-w-0 text-left leading-tight mobile:hidden">
                  <span className="block max-w-[160px] truncate text-xs font-semibold text-neutral-900">{accountName(account)}</span>
                  <span className="block text-[11px] text-neutral-500">Quản trị viên</span>
                </span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`h-4 w-4 flex-none text-neutral-400 transition-transform ${accountMenuOpen ? "rotate-180" : ""}`}>
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>

              {accountMenuOpen && (
                <div role="menu" aria-label="Tài khoản quản trị" className="absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-xl">
                  <div className="flex items-center gap-3 border-b border-neutral-100 px-4 py-3.5">
                    <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-neutral-900 text-xs font-bold text-white">
                      {accountInitials(account)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-neutral-900">{accountName(account)}</p>
                      <p className="mt-0.5 text-[11px] text-neutral-500">Quản trị viên</p>
                    </div>
                  </div>
                  <div className="p-1.5">
                    <button
                      type="button"
                      role="menuitem"
                      disabled={signingOut}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-error-700 transition-colors hover:bg-error-50 disabled:opacity-50"
                      onClick={() => void logOut()}
                    >
                      <AdminIcon name="logout" className="h-4 w-4" />
                      {signingOut ? "Đang đăng xuất…" : "Đăng xuất"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex w-full min-w-0 flex-1 flex-col gap-6 px-8 py-7 mobile:px-4 mobile:py-5">
          <header className="flex w-full flex-wrap items-start justify-between gap-3">
            <div className="flex max-w-3xl flex-col gap-1.5">
              <h1 className="text-[28px] font-bold leading-tight tracking-tight text-neutral-900 mobile:text-2xl">{title}</h1>
              {description && <p className="text-sm leading-relaxed text-neutral-600">{description}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
          </header>
          {children}
        </main>
      </div>
    </div>
  );
}
