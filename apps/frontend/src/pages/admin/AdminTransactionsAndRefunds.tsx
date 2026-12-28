import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  adminStatusLabel,
  getAdminTransactions,
  type AdminTransaction,
  type AdminTransactionSummary,
} from "@/lib/admin-api";
import { formatVietnamDateTime } from "@/lib/matches-api";
import { formatVnd } from "@/lib/courts-api";
import AdminLayout from "./AdminLayout";
import { AdminEmpty, AdminFeedback, AdminLoading, FilterButton, inputClass } from "./AdminUi";

type TypeFilter = "ALL" | "PAYMENT" | "REFUND";

const TYPE_FILTERS: Array<{ value: TypeFilter; label: string }> = [
  { value: "ALL", label: "Tất cả giao dịch" },
  { value: "PAYMENT", label: "Thanh toán" },
  { value: "REFUND", label: "Hoàn tiền" },
];

function statusClass(transaction: AdminTransaction): string {
  if (transaction.transactionType === "REFUND" && (transaction.status !== "COMPLETED" || transaction.reconciliationStatus === "REQUESTED")) {
    return "bg-error-50 text-error-700";
  }
  if (transaction.status === "PAID" || transaction.status === "COMPLETED") return "bg-success-50 text-success-800";
  if (transaction.status === "PENDING" || transaction.status === "REQUESTED") return "bg-warning-50 text-warning-800";
  return "bg-neutral-100 text-neutral-700";
}

export default function AdminTransactionsAndRefunds() {
  const navigate = useNavigate();
  const [type, setType] = useState<TypeFilter>("ALL");
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [transactions, setTransactions] = useState<AdminTransaction[]>([]);
  const [summary, setSummary] = useState<AdminTransactionSummary | null>(null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [loadedKey, setLoadedKey] = useState("");
  const requestKey = `${type}:${search}:${reloadKey}`;
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    const controller = new AbortController();
    getAdminTransactions({ type, search }, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setTransactions(result.transactions);
        setSummary(result.summary);
        setError("");
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setTransactions([]);
        setError(cause instanceof Error ? cause.message : "Không thể tải giao dịch.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoadedKey(requestKey); });
    return () => controller.abort();
  }, [type, search, reloadKey, requestKey]);

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    setError("");
    setSearch(searchText.trim());
  }

  return (
    <AdminLayout title="Giao dịch & hoàn tiền" description="Theo dõi thanh toán, hoàn tiền và các khoản cần đối soát.">
      <section className="grid w-full grid-cols-3 gap-4 mobile:grid-cols-1">
        <div className="flex flex-col gap-2 rounded-xl border border-neutral-border bg-white px-5 py-5">
          <span className="text-caption text-subtext-color">Giao dịch hôm nay</span>
          <span className="text-body-bold text-default-font">{summary ? summary.todayCount : "—"} giao dịch</span>
          <span className="text-caption text-neutral-600">Thanh toán đã nhận: {formatVnd(summary?.todayPaymentAmount ?? 0)}</span>
        </div>
        <div className="flex flex-col gap-2 rounded-xl border border-neutral-border bg-white px-5 py-5">
          <span className="text-caption text-subtext-color">Hoàn tiền cần đối soát</span>
          <span className="text-body-bold text-default-font">{formatVnd(summary?.pendingRefundAmount ?? 0)} · {summary?.pendingRefundCount ?? 0} giao dịch</span>
        </div>
        <div className="flex flex-col gap-2 rounded-xl border border-neutral-border bg-white px-5 py-5">
          <span className="text-caption text-subtext-color">Đang đối soát</span>
          <span className="text-body-bold text-default-font">{summary?.reconcilingCount ?? 0} giao dịch</span>
        </div>
      </section>

      <form className="flex w-full flex-wrap gap-3" onSubmit={submitSearch}>
        <input
          className={`${inputClass} min-w-[240px] grow`}
          type="search"
          placeholder="Tìm theo tên, email, sân, mã giao dịch hoặc mã đơn"
          value={searchText}
          maxLength={100}
          onChange={(event) => setSearchText(event.target.value)}
        />
        <button type="submit" className="rounded-lg bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-700">Tìm</button>
      </form>
      <div className="flex w-full flex-wrap gap-2" role="group" aria-label="Lọc loại giao dịch">
        {TYPE_FILTERS.map((filter) => (
          <FilterButton key={filter.value} active={type === filter.value} onClick={() => { setType(filter.value); setError(""); }}>
            {filter.label}
          </FilterButton>
        ))}
      </div>

      <AdminFeedback error={error} onRetry={() => { setError(""); setReloadKey((key) => key + 1); }} />
      {loading ? (
        <AdminLoading>Đang tải giao dịch...</AdminLoading>
      ) : transactions.length === 0 ? (
        error ? null : <AdminEmpty>Không tìm thấy giao dịch phù hợp.</AdminEmpty>
      ) : (
        <div className="flex w-full flex-col gap-3">
          {transactions.map((transaction) => (
            <article key={`${transaction.transactionType}-${transaction.id}`} className="flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 bg-white px-5 py-4 shadow-sm">
              <div className="flex min-w-[240px] grow flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-body-bold text-default-font">{transaction.transactionType === "PAYMENT" ? "Thanh toán" : "Hoàn tiền"} · {formatVnd(transaction.amount)}</span>
                  <span className={`rounded-md px-2 py-0.5 text-caption-bold ${statusClass(transaction)}`}>{adminStatusLabel(transaction.status)}</span>
                  {transaction.transactionType === "REFUND" && transaction.reconciliationStatus !== "NONE" && (
                    <span className="rounded-md bg-warning-50 px-2 py-0.5 text-caption-bold text-warning-800">{adminStatusLabel(transaction.reconciliationStatus)}</span>
                  )}
                </div>
                <p className="text-caption text-neutral-700">
                  {transaction.userName || transaction.userEmail} · {transaction.userEmail} · {transaction.venueName}
                </p>
                <p className="text-caption text-neutral-600">
                  {formatVietnamDateTime(transaction.paidAt ?? transaction.createdAt)} · Mã giao dịch: {transaction.id}
                  {transaction.paymentKind ? ` · ${adminStatusLabel(transaction.paymentKind)}` : ""}
                  {transaction.orderCode !== null ? ` · Đơn ${transaction.orderCode}` : ""}
                </p>
                {transaction.reason && <p className="text-caption text-neutral-700">Lý do hoàn: {transaction.reason}</p>}
                {transaction.reconciliationNote && <p className="text-caption text-neutral-700">Ghi chú đối soát: {transaction.reconciliationNote}</p>}
              </div>
              <button
                type="button"
                className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-50"
                onClick={() => navigate(`/quan-tri/chi-tiet-hoan-tien?matchId=${encodeURIComponent(transaction.matchRoomId)}`)}
              >
                {transaction.transactionType === "REFUND" ? "Xem chi tiết hoàn tiền" : "Xem hồ sơ trận"}
              </button>
            </article>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
