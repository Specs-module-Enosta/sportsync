import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { currentUser, type AuthUser } from "@/lib/auth-api";

function AccessCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-50 px-4 py-10">
      <section className="flex w-full max-w-md flex-col items-start gap-4 rounded-2xl border border-neutral-200 bg-white p-7 shadow-sm">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-neutral-900 text-sm font-black text-white">S</span>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-400">Cổng quản trị SportSync</p>
          <h1 className="mt-1 text-xl font-bold text-neutral-900">{title}</h1>
        </div>
        {children}
      </section>
    </main>
  );
}

export default function AdminGuard({ children }: { children: ReactNode }) {
  const location = useLocation();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    currentUser(controller.signal)
      .then((account) => {
        if (controller.signal.aborted) return;
        setUser(account);
        setError("");
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setUser(null);
        setError(cause instanceof Error ? cause.message : "Không thể kiểm tra phiên đăng nhập.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [retry]);

  if (loading) {
    return (
      <AccessCard title="Đang kiểm tra quyền truy cập">
        <p role="status" className="text-sm text-neutral-600">Đang kiểm tra quyền quản trị...</p>
      </AccessCard>
    );
  }

  if (!user) {
    return (
      <AccessCard title="Cần tài khoản quản trị viên">
        <p role="alert" className="w-full rounded-xl border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-800">{error}</p>
        <div className="flex flex-wrap gap-2">
          <Link className="rounded-lg bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-700" to={`/dang-nhap?next=${encodeURIComponent(location.pathname + location.search)}`}>
            Đăng nhập
          </Link>
          <button
            type="button"
            className="rounded-lg border border-neutral-200 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
            onClick={() => { setLoading(true); setRetry((value) => value + 1); }}
          >
            Thử lại
          </button>
        </div>
      </AccessCard>
    );
  }

  if (user.role !== "ADMIN") {
    return (
      <AccessCard title="Không có quyền quản trị">
        <p className="text-sm leading-relaxed text-neutral-600">Tài khoản hiện tại không có quyền truy cập cổng quản trị.</p>
        <Link to="/" className="rounded-lg border border-neutral-200 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50">
          Về trang chủ
        </Link>
      </AccessCard>
    );
  }

  return <>{children}</>;
}
