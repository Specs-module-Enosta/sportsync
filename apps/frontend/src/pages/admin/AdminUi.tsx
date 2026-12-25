import type { ReactNode } from "react";

export const inputClass = "w-full rounded-lg border border-solid border-neutral-200 bg-white px-3.5 py-2.5 text-sm font-normal text-neutral-900 shadow-sm outline-none placeholder:text-neutral-400 transition-colors focus-visible:border-brand-500 focus-visible:outline-2 focus-visible:outline-brand-100";
export const smallInputClass = "w-full rounded-lg border border-solid border-neutral-200 bg-white px-3 py-2 text-sm font-normal text-neutral-900 shadow-sm outline-none placeholder:text-neutral-400 transition-colors focus-visible:border-brand-500 focus-visible:outline-2 focus-visible:outline-brand-100";
export const cardClass = "flex w-full flex-col items-start gap-4 rounded-2xl border border-solid border-neutral-200 bg-white p-5 shadow-sm";

export function AdminFeedback({
  error,
  notice,
  onRetry,
}: {
  error?: string;
  notice?: string;
  onRetry?: () => void;
}) {
  if (!error && !notice) return null;
  return (
    <>
      {error && (
        <div role="alert" className="flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border border-error-200 bg-error-50 px-4 py-3 text-sm font-medium text-error-800">
          <span>{error}</span>
          {onRetry && (
            <button
              type="button"
              className="rounded-lg border border-error-200 bg-white px-3 py-1.5 text-xs font-semibold text-error-700 hover:bg-error-50"
              onClick={onRetry}
            >
              Thử lại
            </button>
          )}
        </div>
      )}
      {notice && (
        <p role="status" className="w-full rounded-xl border border-success-100 bg-success-50 px-4 py-3 text-sm font-medium text-success-800">
          {notice}
        </p>
      )}
    </>
  );
}

export function AdminLoading({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="w-full rounded-2xl border border-neutral-200 bg-white p-8 text-center text-sm text-neutral-500 shadow-sm">
      {children}
    </p>
  );
}

export function AdminEmpty({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="w-full rounded-2xl border border-dashed border-neutral-300 bg-white p-8 text-center text-sm text-neutral-500">
      {children}
    </p>
  );
}

export function FilterButton({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-brand-500 ${
        active
          ? "bg-neutral-900 text-white shadow-sm"
          : "border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50"
      }`}
    >
      {children}
    </button>
  );
}
