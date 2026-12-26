import { useEffect, useState, type ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { currentUser, type AuthUser } from "@/lib/auth-api";

export default function CreateTeamGuard({ children }: { children: ReactNode }) {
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

  const next = encodeURIComponent(location.pathname + location.search);
  if (loading) return <p role="status" className="p-8">Đang kiểm tra đăng nhập...</p>;
  if (!user) {
    if (error === "Authentication required") {
      return <Navigate to={`/dang-nhap?next=${next}`} replace />;
    }
    return (
      <main className="mx-auto max-w-xl p-8">
        <h1 className="text-heading-2 font-heading-2">Cần đăng nhập</h1>
        <p role="alert" className="mt-3">{error}</p>
        <div className="mt-5 flex gap-4">
          <Link className="text-brand-700 underline" to={`/dang-nhap?next=${next}`}>Đăng nhập</Link>
          <button type="button" className="text-brand-700 underline" onClick={() => { setLoading(true); setRetry((value) => value + 1); }}>Thử lại</button>
        </div>
      </main>
    );
  }
  return <>{children}</>;
}
