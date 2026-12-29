import { useEffect, useState } from "react";
import { TOAST_EVENT } from "@/lib/toast";

export function ToastHost() {
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);

  useEffect(() => {
    let id = 0;
    const listener = (event: Event) => {
      const message = (event as CustomEvent<string>).detail;
      if (typeof message !== "string" || !message.trim()) return;
      id += 1;
      setToast({ id, message });
    };
    window.addEventListener(TOAST_EVENT, listener);
    return () => window.removeEventListener(TOAST_EVENT, listener);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => {
      setToast((current) => (current?.id === toast.id ? null : current));
    }, 6000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-[100] flex max-w-[min(24rem,calc(100vw-2rem))] items-start gap-3 rounded-xl bg-neutral-900 px-4 py-3 text-sm text-white shadow-xl"
    >
      <span className="flex-1">{toast.message}</span>
      <button
        type="button"
        aria-label="Đóng thông báo"
        onClick={() => setToast(null)}
        className="rounded p-0.5 text-white/70 transition hover:text-white focus-visible:outline-2 focus-visible:outline-white"
      >
        ×
      </button>
    </div>
  );
}
