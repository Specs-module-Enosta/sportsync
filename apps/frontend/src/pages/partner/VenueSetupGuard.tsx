import { useEffect, useState, type ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { getOwnerVenues } from "@/lib/courts-api";
import { Button } from "@/ui/components/Button";

export default function VenueSetupGuard({ children }: { children: ReactNode }) {
  const [hasVenues, setHasVenues] = useState<boolean | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    getOwnerVenues(controller.signal).then((venues) => {
      if (!controller.signal.aborted) setHasVenues(venues.length > 0);
    }).catch((cause: unknown) => {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Không thể kiểm tra cụm sân.");
    });
    return () => controller.abort();
  }, [retry]);
  if (error) return <main className="mx-auto flex max-w-xl flex-col gap-4 p-8">
    <p role="alert">{error}</p>
    <Button onClick={() => { setError(""); setRetry((value) => value + 1); }}>Thử lại</Button>
  </main>;
  if (hasVenues === null) return <p role="status" className="p-8">Đang kiểm tra cụm sân…</p>;
  if (!hasVenues) return <Navigate to="/doi-tac/tong-quan" replace />;
  return <>{children}</>;
}
