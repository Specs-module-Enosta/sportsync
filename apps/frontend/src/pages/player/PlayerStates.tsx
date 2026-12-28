import type { ReactNode } from "react";
import { Button } from "@/ui/components/Button";

export function moneyVnd(amount: number | null | undefined): string {
  if (amount == null || !Number.isFinite(amount)) return "Chưa có";
  return `${new Intl.NumberFormat("vi-VN").format(amount)}đ`;
}

export function dayParts(iso: string): { weekday: string; day: string } {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return { weekday: "--", day: "--" };
  return {
    weekday: new Intl.DateTimeFormat("vi-VN", { weekday: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(date),
    day: new Intl.DateTimeFormat("vi-VN", { day: "2-digit", timeZone: "Asia/Ho_Chi_Minh" }).format(date),
  };
}

export function PlayerLoading({ label = "Đang tải dữ liệu…" }: { label?: string }) {
  return (
    <p role="status" className="w-full rounded-xl border border-neutral-border bg-white p-8 text-center text-body text-subtext-color">
      {label}
    </p>
  );
}

export function PlayerError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border border-error-100 bg-error-50 p-4 text-body text-error-700">
      <span>{message}</span>
      <Button variant="secondary" size="small" onClick={onRetry}>Thử lại</Button>
    </div>
  );
}

export function PlayerEmpty({ children }: { children: ReactNode }) {
  return (
    <p className="w-full rounded-xl border border-neutral-border bg-white p-8 text-center text-body text-subtext-color">
      {children}
    </p>
  );
}
