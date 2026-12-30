"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useLocation } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { PaymentQr } from "@/ui/components/PaymentQr/PaymentQr";
import { formatVietnamDateTime, trustedHttpsUrl } from "@/lib/matches-api";
import { hasRenderableQr } from "@/lib/qr-payload";
import {
  createTopup, formatVnd, getTopup, getWallet, parseVndDigits, retryTopupLink,
  TOPUP_MAX_AMOUNT, TOPUP_MIN_AMOUNT,
  type Topup, type WalletSummary, type WalletTransaction,
} from "@/lib/wallet-api";

const PRESET_AMOUNTS = [50_000, 100_000, 200_000, 500_000];
const POLL_INTERVAL_MS = 5_000;

type TransactionFilter = "ALL" | "TOPUP" | "DEPOSIT" | "REFUND";

const FILTERS: { key: TransactionFilter; label: string }[] = [
  { key: "ALL", label: "Tất cả" },
  { key: "TOPUP", label: "Nạp tiền" },
  { key: "DEPOSIT", label: "Thanh toán" },
  { key: "REFUND", label: "Hoàn tiền" },
];

function errorMessage(cause: unknown, fallback: string): string {
  return cause instanceof Error && cause.message ? cause.message : fallback;
}

function topupStatusLabel(status: string): string {
  switch (status.toUpperCase()) {
    case "PENDING": return "Chờ thanh toán";
    case "PAID": return "Đã thanh toán";
    case "EXPIRED": return "Hết hạn";
    case "CANCELLED": return "Đã hủy";
    default: return status;
  }
}

function transactionStatusLabel(status: string): string {
  switch (status.toUpperCase()) {
    case "COMPLETED": return "Thành công";
    case "PENDING": return "Đang xử lý";
    case "FAILED": return "Thất bại";
    case "CANCELLED": return "Đã hủy";
    default: return status;
  }
}

function transactionTitle(transaction: WalletTransaction): string {
  const type = transaction.transactionType.toUpperCase();
  if (type === "TOPUP") return "Nạp tiền qua PayOS (VietQR)";
  if (type === "DEPOSIT_PAYMENT") return "Thanh toán tiền cọc bằng ví";
  if (type === "SETTLEMENT_PAYMENT") return "Thanh toán quyết toán bằng ví";
  if (type === "BOOKING_PAYMENT") return "Thanh toán đặt sân bằng ví";
  if (type === "SOS_POST_FEE") return "Phí đăng tin tìm người SOS";
  if (type === "BOOKING_REFUND") return "Hoàn tiền đặt sân vào ví";
  if (type.includes("REFUND")) return "Hoàn tiền vào ví";
  return transaction.description?.trim() || `Giao dịch ${type}`;
}

function matchesFilter(transaction: WalletTransaction, filter: TransactionFilter): boolean {
  if (filter === "ALL") return true;
  const type = transaction.transactionType.toUpperCase();
  if (filter === "TOPUP") return type === "TOPUP";
  if (filter === "REFUND") return type.includes("REFUND");
  return type.includes("DEPOSIT") || type.includes("PAYMENT") || type === "SOS_POST_FEE" ||
    type === "HOLD" || type === "WITHDRAW";
}

function formatRemaining(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function PlayerMyTransactions() {
  const { search } = useLocation();
  const [summary, setSummary] = useState<WalletSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [topup, setTopup] = useState<Topup | null>(null);
  const [topupError, setTopupError] = useState("");
  const [topupBusy, setTopupBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [amountInput, setAmountInput] = useState("100000");
  const [filter, setFilter] = useState<TransactionFilter>("ALL");
  const [now, setNow] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const refreshWallet = useCallback(async (signal?: AbortSignal, syncTopup = true) => {
    const data = await getWallet(signal);
    setSummary(data);
    if (syncTopup) {
      setTopup((current) => {
        if (current) {
          const status = current.status.toUpperCase();
          if (status === "PAID" || (status === "PENDING" && Date.parse(current.expiresAt) > Date.now())) {
            return current;
          }
        }
        return data.pendingTopup;
      });
    }
    return data;
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams(search);
    const returnedFromPayOS = params.has("orderCode") || params.has("status");
    getWallet(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setSummary(data);
        setTopup((current) => {
          if (current) {
            const status = current.status.toUpperCase();
            if (status === "PAID" || (status === "PENDING" && Date.parse(current.expiresAt) > Date.now())) {
              return current;
            }
          }
          return data.pendingTopup;
        });
        setError("");
        if (returnedFromPayOS) {
          setNotice("Đã tải trạng thái ví. Số dư chỉ được cộng khi PayOS xác nhận thanh toán; nếu vừa thanh toán, hãy chờ hoặc bấm kiểm tra trạng thái.");
        }
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setError(errorMessage(cause, "Không thể tải dữ liệu ví. Vui lòng thử lại."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [search]);

  const topupStatus = topup?.status.toUpperCase() ?? "";
  const topupExpiresAt = topup ? Date.parse(topup.expiresAt) : 0;
  const activePending = topup && topupStatus === "PENDING" && topupExpiresAt > now ? topup : null;
  const activeTopupId = activePending?.id ?? null;

  useEffect(() => {
    if (!activeTopupId) return;
    const controller = new AbortController();
    let stopped = false;
    const check = async () => {
      try {
        const next = await getTopup(activeTopupId, controller.signal);
        if (stopped) return;
        setTopup((current) => (current && current.id === next.id ? next : current));
        if (next.status.toUpperCase() === "PAID") {
          setTopupError("");
          setNotice("PayOS đã xác nhận thanh toán. Số dư ví đã được cập nhật.");
          refreshWallet(undefined, false)
            .then(() => window.dispatchEvent(new Event("wallet:updated")))
            .catch(() => { /* The user can refresh the wallet manually. */ });
        } else if (["EXPIRED", "CANCELLED"].includes(next.status.toUpperCase())) {
          setNotice("Mã nạp tiền không còn hiệu lực. Bạn có thể tạo mã nạp mới.");
        }
      } catch (cause) {
        if (!stopped && !(cause instanceof DOMException && cause.name === "AbortError")) {
          setTopupError(errorMessage(cause, "Không thể kiểm tra trạng thái thanh toán. Hệ thống sẽ tự thử lại."));
        }
      }
    };
    const timer = window.setInterval(() => { void check(); }, POLL_INTERVAL_MS);
    return () => {
      stopped = true;
      controller.abort();
      window.clearInterval(timer);
    };
  }, [activeTopupId, refreshWallet]);

  const transactions = useMemo(() => summary?.transactions ?? [], [summary]);
  const filteredTransactions = useMemo(
    () => transactions.filter((transaction) => matchesFilter(transaction, filter)),
    [transactions, filter],
  );

  const amountValue = parseVndDigits(amountInput);
  const amountValid = amountValue !== null && amountValue >= TOPUP_MIN_AMOUNT && amountValue <= TOPUP_MAX_AMOUNT;
  const checkoutUrl = trustedHttpsUrl(topup?.checkoutUrl);
  const hasQr = hasRenderableQr(topup?.qrCode);

  async function handleReload() {
    if (refreshing) return;
    setRefreshing(true);
    setError("");
    try {
      const data = await refreshWallet(undefined, true);
      setNotice(data.pendingTopup
        ? "Đã làm mới ví. Bạn vẫn còn một mã nạp đang chờ thanh toán."
        : "Đã làm mới trạng thái ví.");
      window.dispatchEvent(new Event("wallet:updated"));
    } catch (cause) {
      setError(errorMessage(cause, "Không thể tải dữ liệu ví. Vui lòng thử lại."));
    } finally {
      setRefreshing(false);
    }
  }

  async function handleCreateTopup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (topupBusy) return;
    if (!amountValid || amountValue === null) {
      setTopupError(`Số tiền nạp phải là số nguyên từ ${formatVnd(TOPUP_MIN_AMOUNT)} đến ${formatVnd(TOPUP_MAX_AMOUNT)}.`);
      return;
    }
    setTopupBusy(true);
    setTopupError("");
    setNotice("");
    setError("");
    try {
      const result = await createTopup(amountValue);
      setTopup(result.topup);
      setCopied(false);
      if (result.paymentProviderUnavailable || !trustedHttpsUrl(result.topup.checkoutUrl)) {
        setTopupError("Cổng PayOS chưa sẵn sàng để tạo liên kết. Đơn nạp đã được lưu ở trạng thái chờ; hãy bấm \"Tạo lại liên kết PayOS\".");
      } else {
        setNotice("Đã tạo mã nạp tiền. Quét VietQR hoặc mở trang PayOS; số dư chỉ cộng sau khi PayOS xác nhận thanh toán.");
      }
      refreshWallet(undefined, false).catch(() => { /* Polling or manual refresh updates the summary later. */ });
    } catch (cause) {
      setTopupError(errorMessage(cause, "Không thể tạo yêu cầu nạp tiền."));
    } finally {
      setTopupBusy(false);
    }
  }

  async function handleRetryLink() {
    if (!topup || topupBusy) return;
    setTopupBusy(true);
    setTopupError("");
    setNotice("");
    try {
      const next = await retryTopupLink(topup.id);
      setTopup(next);
      if (!trustedHttpsUrl(next.checkoutUrl)) {
        setTopupError("Cổng PayOS vẫn chưa trả về liên kết thanh toán. Vui lòng thử lại sau.");
      } else {
        setNotice("Đã tạo lại liên kết PayOS cho đơn nạp đang chờ.");
      }
    } catch (cause) {
      setTopupError(errorMessage(cause, "Không thể tạo lại liên kết PayOS."));
    } finally {
      setTopupBusy(false);
    }
  }

  async function handleCheckTopup() {
    if (!topup || checking) return;
    setChecking(true);
    setTopupError("");
    try {
      const next = await getTopup(topup.id);
      setTopup(next);
      const status = next.status.toUpperCase();
      if (status === "PAID") {
        setNotice("PayOS đã xác nhận thanh toán qua webhook. Số dư ví đã được cập nhật.");
        await refreshWallet(undefined, false);
        window.dispatchEvent(new Event("wallet:updated"));
      } else if (status === "PENDING") {
        setNotice(Date.parse(next.expiresAt) <= Date.now()
          ? "Mã nạp tiền đã hết hạn. Hãy tạo mã nạp mới."
          : "PayOS chưa ghi nhận thanh toán cho mã này. Trang sẽ tự kiểm tra lại khi mã còn hiệu lực.");
      } else {
        setNotice("Giao dịch nạp tiền không còn ở trạng thái chờ thanh toán.");
      }
    } catch (cause) {
      setTopupError(errorMessage(cause, "Không thể kiểm tra trạng thái thanh toán."));
    } finally {
      setChecking(false);
    }
  }

  async function handleCopyDescription() {
    if (!topup?.description) return;
    try {
      await navigator.clipboard.writeText(topup.description);
      setCopied(true);
    } catch {
      setTopupError("Không thể sao chép tự động. Hãy chép nội dung chuyển khoản thủ công.");
    }
  }

  function handleAmountChange(value: string) {
    setAmountInput(value.replace(/[^\d]/g, "").slice(0, String(TOPUP_MAX_AMOUNT).length));
  }

  const balanceText = summary ? formatVnd(summary.wallet.balance) : loading ? "Đang tải…" : "—";
  const monthlyTopupText = summary
    ? formatVnd(summary.wallet.totalTopupThisMonth)
    : loading ? "Đang tải…" : "—";

  return (
    <div className="flex min-h-full w-full flex-col items-start bg-neutral-50">
      <AppHeader mode="player" />
      <main className="mx-auto flex w-full max-w-[1200px] flex-col items-start gap-6 px-8 py-8 mobile:px-4 mobile:py-5">
        <div className="flex w-full flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col items-start gap-1">
            <span className="font-['Be_Vietnam_Pro'] text-[12px] font-[700] leading-[16px] text-brand-700">
              VÍ &amp; GIAO DỊCH · PAYOS
            </span>
            <h1 className="font-['Be_Vietnam_Pro'] text-[28px] font-[700] leading-[36px] text-neutral-900 mobile:text-[22px] mobile:leading-[30px] mobile:tracking-normal">
              Nạp tiền &amp; Lịch sử giao dịch
            </h1>
            <p className="font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] text-neutral-600">
              Nạp tiền vào ví cá nhân qua cổng PayOS (VietQR 24/7). Số dư chỉ được cộng sau khi máy chủ xác minh webhook thanh toán.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleReload}
              disabled={refreshing || loading}
              className="cursor-pointer rounded-full border border-solid border-neutral-border bg-white px-3.5 py-1.5 font-['Be_Vietnam_Pro'] text-[12px] font-[700] leading-[16px] text-neutral-700 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-brand-600"
            >
              {refreshing ? "Đang làm mới…" : "Làm mới ví"}
            </button>
            <span className="rounded-full border border-solid border-success-200 bg-success-50 px-3.5 py-1.5 font-['Be_Vietnam_Pro'] text-[12px] font-[700] leading-[16px] text-success-800">
              PayOS · Tự động đối soát 24/7
            </span>
          </div>
        </div>

        {error && (
          <p role="alert" className="w-full rounded-xl border border-solid border-error-200 bg-white px-4 py-3 text-[13px] text-error-700">
            {error}{" "}
            <button type="button" className="underline" onClick={handleReload}>Thử lại</button>
          </p>
        )}
        {notice && (
          <p role="status" className="w-full rounded-xl border border-solid border-brand-200 bg-brand-50 px-4 py-3 text-[13px] text-brand-700">
            {notice}
          </p>
        )}

        <div className="grid w-full grid-cols-3 items-stretch gap-4 mobile:grid-cols-1" data-layer-name="Wallet Summary Row">
          <div className="flex flex-col items-start gap-1.5 rounded-2xl bg-[#0b1120] px-5 py-5 text-white">
            <div className="flex w-full items-center justify-between">
              <span className="font-['Be_Vietnam_Pro'] text-[12px] font-[500] leading-[16px] text-neutral-300">
                Số dư khả dụng
              </span>
              <span className="rounded-full bg-[#d5f34a] px-2 py-0.5 font-['Be_Vietnam_Pro'] text-[11px] font-[700] leading-[14px] text-[#0b1120]">
                VND
              </span>
            </div>
            <span className="font-['Be_Vietnam_Pro'] text-[28px] font-[700] leading-[36px] text-white">
              {balanceText}
            </span>
          </div>
          <div className="flex flex-col items-start gap-1.5 rounded-2xl border border-solid border-neutral-border bg-white px-5 py-5">
            <span className="font-['Be_Vietnam_Pro'] text-[12px] font-[500] leading-[16px] text-neutral-600">
              Đang chờ thanh toán
            </span>
            <span className="font-['Be_Vietnam_Pro'] text-[28px] font-[700] leading-[36px] text-brand-700">
              {activePending ? formatVnd(activePending.amount) : formatVnd(0)}
            </span>
            {activePending && (
              <span className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[16px] text-neutral-500">
                Mã {activePending.description} còn hiệu lực
              </span>
            )}
          </div>
          <div className="flex flex-col items-start gap-1.5 rounded-2xl border border-solid border-neutral-border bg-white px-5 py-5">
            <span className="font-['Be_Vietnam_Pro'] text-[12px] font-[500] leading-[16px] text-neutral-600">
              Tổng đã nạp tháng này
            </span>
            <span className="font-['Be_Vietnam_Pro'] text-[28px] font-[700] leading-[36px] text-success-700">
              {monthlyTopupText}
            </span>
          </div>
        </div>

        <div className="grid w-full grid-cols-12 items-start gap-6 mobile:grid-cols-1" data-layer-name="PayOS Two Column">
          <section
            className="col-span-7 flex flex-col items-start gap-5 rounded-2xl border border-solid border-neutral-border bg-white px-6 py-6 mobile:col-span-1 mobile:px-4 mobile:py-4"
            data-layer-name="PayOS Topup Card"
          >
            <div className="flex w-full items-center justify-between gap-3">
              <div className="flex flex-col items-start gap-0.5">
                <h2 className="font-['Be_Vietnam_Pro'] text-[18px] font-[700] leading-[26px] text-neutral-900">
                  Nạp tiền qua cổng PayOS
                </h2>
                <span className="font-['Be_Vietnam_Pro'] text-[13px] font-[400] leading-[18px] text-neutral-600">
                  Quét mã VietQR hoặc mở trang PayOS · Liên kết hết hạn sau 15 phút
                </span>
              </div>
              <span className="rounded-full bg-brand-50 px-3 py-1 font-['Be_Vietnam_Pro'] text-[11px] font-[700] leading-[14px] text-brand-700">
                Chỉ dùng PayOS
              </span>
            </div>

            <div className="flex w-full items-center justify-between rounded-xl border-2 border-solid border-brand-600 bg-brand-50/40 px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-brand-600">
                  <span className="font-['Be_Vietnam_Pro'] text-[12px] font-[800] leading-[16px] text-white">
                    QR
                  </span>
                </div>
                <div className="flex flex-col items-start">
                  <span className="font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-neutral-900">
                    PayOS · Chuyển khoản VietQR 24/7
                  </span>
                  <span className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[16px] text-neutral-600">
                    Liên kết và mã QR do máy chủ tạo từ PayOS
                  </span>
                </div>
              </div>
              <span className="font-['Be_Vietnam_Pro'] text-[12px] font-[700] leading-[16px] text-brand-700">
                Đang chọn ✓
              </span>
            </div>

            {topupError && (
              <p role="alert" className="w-full rounded-xl border border-solid border-error-200 bg-error-50 px-4 py-3 text-[13px] text-error-700">
                {topupError}
              </p>
            )}

            <form className="flex w-full flex-col items-start gap-2.5" onSubmit={handleCreateTopup} noValidate>
              <label htmlFor="topup-amount" className="font-['Be_Vietnam_Pro'] text-[13px] font-[600] leading-[18px] text-neutral-800">
                Chọn số tiền cần nạp
              </label>
              <div className="grid w-full grid-cols-4 items-stretch gap-2.5 mobile:grid-cols-2">
                {PRESET_AMOUNTS.map((amount) => {
                  const active = amountValue === amount;
                  return (
                    <button
                      key={amount}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setAmountInput(String(amount))}
                      className={active
                        ? "flex h-11 cursor-pointer items-center justify-center rounded-xl border-2 border-solid border-brand-600 bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-600"
                        : "flex h-11 cursor-pointer items-center justify-center rounded-xl border border-solid border-neutral-border bg-white hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-brand-600"}
                    >
                      <span className={active
                        ? "font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-brand-700"
                        : "font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[20px] text-neutral-800"}>
                        {formatVnd(amount)}
                      </span>
                    </button>
                  );
                })}
              </div>
              <input
                id="topup-amount"
                className="h-11 w-full flex-none rounded-xl border border-solid border-neutral-border bg-neutral-50 px-3.5 font-['Be_Vietnam_Pro'] text-[14px] font-[500] leading-[20px] text-neutral-900 outline-none placeholder:text-[#98a2b3] focus-visible:border-brand-600 focus-visible:outline-2 focus-visible:outline-brand-600"
                placeholder="Hoặc nhập số tiền khác (tối thiểu 10.000đ)..."
                value={amountInput}
                onChange={(event) => handleAmountChange(event.target.value)}
                inputMode="numeric"
                autoComplete="off"
                maxLength={String(TOPUP_MAX_AMOUNT).length}
              />
              <div className="flex w-full flex-wrap items-center justify-between gap-2">
                <span className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[16px] text-neutral-500">
                  {amountValue !== null && amountInput !== ""
                    ? `Số tiền: ${formatVnd(amountValue)} · Từ ${formatVnd(TOPUP_MIN_AMOUNT)} đến ${formatVnd(TOPUP_MAX_AMOUNT)}`
                    : `Nhập số tiền từ ${formatVnd(TOPUP_MIN_AMOUNT)} đến ${formatVnd(TOPUP_MAX_AMOUNT)}`}
                </span>
                {!amountValid && amountInput !== "" && (
                  <span className="font-['Be_Vietnam_Pro'] text-[12px] font-[600] leading-[16px] text-error-700">
                    Số tiền không hợp lệ
                  </span>
                )}
              </div>
              <button
                type="submit"
                disabled={topupBusy || !amountValid}
                className="flex h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-brand-600 font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-brand-600"
              >
                {topupBusy ? "Đang tạo mã PayOS…" : "Tạo mã nạp tiền qua PayOS"}
              </button>
            </form>

            {!topup && (
              <div className="flex w-full items-center gap-5 rounded-2xl border border-solid border-neutral-border bg-neutral-50 px-4 py-4">
                <div className="flex h-40 w-40 flex-none items-center justify-center rounded-xl border border-solid border-neutral-200 bg-white px-3 py-3">
                  <svg className="h-full w-full text-neutral-300" width="1em" height="1em" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M3 3h8v8H3zm2 2v4h4V5zm8-2h8v8h-8zm2 2v4h4V5zM3 13h8v8H3zm2 2v4h4v-4zm13-2h3v2h-3zm-5 0h3v3h-3zm3 3h2v2h-2zm2 2h3v3h-3zm-5 1h3v2h-3zm3-4h3v2h-3z"
                      fill="currentColor"
                      fillOpacity="1"
                    />
                  </svg>
                </div>
                <div className="flex min-w-[0px] flex-1 flex-col items-start gap-2">
                  <span className="font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-neutral-900">
                    Chưa có mã nạp tiền đang chờ
                  </span>
                  <span className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[16px] text-neutral-600">
                    Chọn số tiền và bấm tạo mã để nhận liên kết PayOS. Mã QR chỉ xuất hiện sau khi máy chủ tạo thành công.
                  </span>
                </div>
              </div>
            )}

            {topup && (
              <div className="flex w-full flex-col gap-4 rounded-2xl border border-solid border-neutral-border bg-neutral-50 px-4 py-4">
                <div className="flex w-full flex-wrap items-center justify-between gap-2">
                  <span className="font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-neutral-900">
                    Mã nạp {topup.description}
                  </span>
                  <span className={
                    topupStatus === "PAID"
                      ? "rounded-full bg-success-50 px-3 py-1 font-['Be_Vietnam_Pro'] text-[12px] font-[700] leading-[16px] text-success-700"
                      : activePending
                        ? "rounded-full bg-warning-50 px-3 py-1 font-['Be_Vietnam_Pro'] text-[12px] font-[700] leading-[16px] text-warning-700"
                        : "rounded-full bg-neutral-100 px-3 py-1 font-['Be_Vietnam_Pro'] text-[12px] font-[700] leading-[16px] text-neutral-600"
                  }>
                    {topupStatusLabel(topup.status)}
                  </span>
                </div>

                {topupStatus === "PENDING" && (
                  <div className="flex w-full items-start gap-5 mobile:flex-col">
                    <div className="flex h-40 w-40 flex-none items-center justify-center overflow-hidden rounded-xl border border-solid border-neutral-200 bg-white p-2 mobile:w-full">
                      {hasQr ? (
                        <PaymentQr
                          value={topup.qrCode}
                          alt="Mã QR nạp tiền do PayOS cung cấp"
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <span className="text-center font-['Be_Vietnam_Pro'] text-[12px] font-[500] leading-[16px] text-neutral-500">
                          Chưa có mã QR từ PayOS
                        </span>
                      )}
                    </div>
                    <dl className="flex min-w-[0px] flex-1 flex-col gap-2.5">
                      <div className="flex w-full items-center justify-between gap-3">
                        <dt className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[16px] text-neutral-600">Mã đơn</dt>
                        <dd className="font-['Be_Vietnam_Pro'] text-[13px] font-[700] leading-[18px] text-neutral-900">{topup.description}</dd>
                      </div>
                      <div className="flex w-full items-center justify-between gap-3">
                        <dt className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[16px] text-neutral-600">Số tiền nạp</dt>
                        <dd className="font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-brand-700">{formatVnd(topup.amount)}</dd>
                      </div>
                      <div className="flex w-full items-center justify-between gap-3">
                        <dt className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[16px] text-neutral-600">Nội dung CK</dt>
                        <dd className="flex items-center gap-2">
                          <span className="rounded-md bg-brand-50 px-2 py-0.5 font-['Be_Vietnam_Pro'] text-[12px] font-[700] leading-[16px] text-brand-800">
                            {topup.description}
                          </span>
                          <button
                            type="button"
                            onClick={handleCopyDescription}
                            className="cursor-pointer font-['Be_Vietnam_Pro'] text-[12px] font-[600] leading-[16px] text-brand-600 underline focus-visible:outline-2 focus-visible:outline-brand-600"
                          >
                            {copied ? "Đã chép" : "Sao chép"}
                          </button>
                        </dd>
                      </div>
                      <div className="flex w-full items-center justify-between gap-3">
                        <dt className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[16px] text-neutral-600">Hết hạn</dt>
                        <dd className="font-['Be_Vietnam_Pro'] text-[13px] font-[600] leading-[18px] text-neutral-900">{formatVietnamDateTime(topup.expiresAt)}</dd>
                      </div>
                      <div className="flex w-full items-center justify-between gap-3">
                        <dt className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[16px] text-neutral-600">Còn lại</dt>
                        <dd className={
                          activePending
                            ? "font-['Be_Vietnam_Pro'] text-[12px] font-[500] leading-[16px] text-warning-700"
                            : "font-['Be_Vietnam_Pro'] text-[12px] font-[600] leading-[16px] text-error-700"
                        }>
                          {activePending ? `${formatRemaining(topupExpiresAt - now)} phút` : "Mã QR đã hết hạn"}
                        </dd>
                      </div>
                    </dl>
                  </div>
                )}

                {topupStatus === "PAID" && (
                  <p className="w-full rounded-xl border border-solid border-success-200 bg-success-50 px-4 py-3 font-['Be_Vietnam_Pro'] text-[13px] font-[500] leading-[18px] text-success-800">
                    PayOS đã xác nhận thanh toán{topup.paidAt ? ` lúc ${formatVietnamDateTime(topup.paidAt)}` : ""}. Số tiền {formatVnd(topup.amount)} đã được cộng vào ví.
                  </p>
                )}

                {topupStatus !== "PENDING" && topupStatus !== "PAID" && (
                  <p className="w-full rounded-xl border border-solid border-neutral-200 bg-white px-4 py-3 font-['Be_Vietnam_Pro'] text-[13px] font-[500] leading-[18px] text-neutral-600">
                    Giao dịch {formatVnd(topup.amount)} đang ở trạng thái {topupStatusLabel(topup.status)}. Hãy tạo mã nạp mới nếu bạn muốn tiếp tục nạp tiền.
                  </p>
                )}

                {topupStatus === "PENDING" && (
                  <div className="flex w-full flex-col gap-2.5">
                    {activePending && checkoutUrl && (
                      <a
                        href={checkoutUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex h-11 w-full items-center justify-center rounded-xl bg-brand-600 font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-white hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-brand-600"
                      >
                        Mở trang thanh toán PayOS
                      </a>
                    )}
                    {activePending && topup.checkoutUrl && !checkoutUrl && (
                      <p role="alert" className="text-[12px] font-[500] leading-[16px] text-error-700">
                        Liên kết thanh toán không an toàn; không thể mở.
                      </p>
                    )}
                    {activePending && !checkoutUrl && (
                      <button
                        type="button"
                        onClick={handleRetryLink}
                        disabled={topupBusy}
                        className="flex h-11 w-full cursor-pointer items-center justify-center rounded-xl border border-solid border-brand-600 bg-white font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-brand-700 hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-brand-600"
                      >
                        {topupBusy ? "Đang tạo lại liên kết…" : "Tạo lại liên kết PayOS"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleCheckTopup}
                      disabled={checking}
                      className="flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl border border-solid border-brand-600 bg-white px-4 py-2 font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-brand-700 hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-brand-600"
                    >
                      {checking ? "Đang kiểm tra PayOS…" : "Tôi đã chuyển khoản · Kiểm tra PayOS ngay"}
                    </button>
                    <p className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[16px] text-neutral-500">
                      Trạng thái được cập nhật tự động mỗi 5 giây khi mã còn hiệu lực. Thao tác kiểm tra không tự xác nhận thanh toán.
                    </p>
                  </div>
                )}
              </div>
            )}
          </section>

          <section
            className="col-span-5 flex flex-col items-start gap-4 rounded-2xl border border-solid border-neutral-border bg-white px-6 py-6 mobile:col-span-1 mobile:px-4 mobile:py-4"
            data-layer-name="PayOS History Card"
          >
            <div className="flex w-full items-center justify-between gap-3">
              <h2 className="font-['Be_Vietnam_Pro'] text-[18px] font-[700] leading-[26px] text-neutral-900">
                Lịch sử giao dịch
              </h2>
              <span className="font-['Be_Vietnam_Pro'] text-[12px] font-[600] leading-[16px] text-neutral-500">
                {filteredTransactions.length} giao dịch
              </span>
            </div>
            <div className="flex w-full flex-wrap items-center gap-1.5">
              {FILTERS.map((item) => {
                const active = filter === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFilter(item.key)}
                    className={active
                      ? "cursor-pointer rounded-full bg-brand-600 px-3 py-1 font-['Be_Vietnam_Pro'] text-[12px] font-[600] leading-[16px] text-white focus-visible:outline-2 focus-visible:outline-brand-600"
                      : "cursor-pointer rounded-full bg-neutral-100 px-3 py-1 font-['Be_Vietnam_Pro'] text-[12px] font-[600] leading-[16px] text-neutral-700 hover:bg-neutral-200 focus-visible:outline-2 focus-visible:outline-brand-600"}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {loading && !summary && (
              <p role="status" className="py-4 font-['Be_Vietnam_Pro'] text-[13px] text-neutral-500">
                Đang tải lịch sử giao dịch…
              </p>
            )}

            {summary && filteredTransactions.length === 0 && (
              <p className="w-full py-4 font-['Be_Vietnam_Pro'] text-[13px] leading-[18px] text-neutral-500">
                {transactions.length === 0
                  ? "Ví chưa có giao dịch nào. Giao dịch nạp tiền đã xác nhận và hoàn tiền sẽ xuất hiện tại đây."
                  : "Không có giao dịch phù hợp với bộ lọc đã chọn."}
              </p>
            )}

            {filteredTransactions.length > 0 && (
              <div className="flex w-full flex-col items-start">
                {filteredTransactions.map((transaction) => {
                  const credit = transaction.direction === "CREDIT";
                  const completed = transaction.status.toUpperCase() === "COMPLETED";
                  return (
                    <div
                      key={transaction.id}
                      className="flex w-full items-center justify-between gap-3 border-b border-solid border-neutral-100 py-3 last:border-b-0"
                    >
                      <div className="flex min-w-[0px] flex-col items-start gap-0.5">
                        <span className="font-['Be_Vietnam_Pro'] text-[13px] font-[700] leading-[18px] text-neutral-900">
                          {transactionTitle(transaction)}
                        </span>
                        <span className="break-all font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[16px] text-neutral-500">
                          {transaction.description ? `${transaction.description} · ` : ""}
                          {formatVietnamDateTime(transaction.createdAt)}
                        </span>
                      </div>
                      <div className="flex flex-none flex-col items-end gap-0.5">
                        <span className={
                          credit
                            ? "font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-success-700"
                            : "font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-neutral-900"
                        }>
                          {credit ? "+" : "-"}{formatVnd(transaction.amount)}
                        </span>
                        <span className={
                          completed
                            ? "font-['Be_Vietnam_Pro'] text-[11px] font-[600] leading-[14px] text-success-700"
                            : "font-['Be_Vietnam_Pro'] text-[11px] font-[600] leading-[14px] text-neutral-500"
                        }>
                          {transactionStatusLabel(transaction.status)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default PlayerMyTransactions;
