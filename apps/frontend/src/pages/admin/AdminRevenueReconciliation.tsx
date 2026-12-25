"use client";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AdminNotificationMenu } from "@/ui/components/AdminNotificationMenu";
import { BrandLogo } from "@/ui/components/BrandLogo";
import { Button } from "@/ui/components/Button";
import { formatVnd } from "@/lib/courts-api";
import { formatVietnamDateTime } from "@/lib/matches-api";
import {
  formatServiceFeeRate,
  getAdminRevenueStatements,
  isResolutionRelevant,
  periodRangeLabel,
  resolveAdminRevenueStatement,
  statementResolutionLabel,
  statementStatusLabel,
  type AdminRevenueStatement,
  type StatementStatus,
} from "@/lib/revenue-api";

type StatusFilter = "ALL" | StatementStatus;

const NAV_ITEMS = [
  { label: "Tổng quan", path: "/quan-tri/tong-quan" },
  { label: "Người chơi", path: "/quan-tri/nguoi-choi" },
  { label: "Đội", path: "/quan-tri/doi" },
  { label: "Giao dịch & hoàn tiền", path: "/quan-tri/giao-dich-hoan-tien" },
  { label: "Sân đối tác", path: "/quan-tri/san-doi-tac" },
  { label: "Duyệt hồ sơ đối tác", path: "/quan-tri/duyet-doi-tac" },
];

const SAFETY_ITEMS = [
  { label: "Trust Score", path: "/quan-tri/trust-score" },
  { label: "Đánh giá", path: "/quan-tri/danh-gia" },
  { label: "Báo cáo vi phạm", path: "/quan-tri/bao-cao-vi-pham" },
];

const SYSTEM_ITEMS = [
  { label: "Thông báo", path: "/quan-tri/thong-bao" },
  { label: "Cài đặt hệ thống", path: "/quan-tri/cai-dat-he-thong" },
];

const FILTERS: Array<{ value: StatusFilter; label: string }> = [
  { value: "ALL", label: "Tất cả" },
  { value: "DISPUTED", label: "Sai lệch chờ rà soát" },
  { value: "PENDING_PARTNER_CONFIRMATION", label: "Chờ chủ sân xác nhận" },
  { value: "CONFIRMED", label: "Đã xác nhận" },
];

function statusBadgeClass(status: StatementStatus): string {
  switch (status) {
    case "DISPUTED":
      return "border-error-300 bg-error-50 text-error-800";
    case "CONFIRMED":
      return "border-success-300 bg-success-50 text-success-800";
    default:
      return "border-warning-300 bg-warning-50 text-warning-800";
  }
}

export default function AdminRevenueReconciliation() {
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [statements, setStatements] = useState<AdminRevenueStatement[]>([]);
  const [reloadKey, setReloadKey] = useState(0);
  const [loadedKey, setLoadedKey] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const requestKey = `${statusFilter}:${reloadKey}`;
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    const controller = new AbortController();
    getAdminRevenueStatements(statusFilter === "ALL" ? undefined : statusFilter, controller.signal)
      .then((list) => {
        if (controller.signal.aborted) return;
        setStatements(list);
        setError("");
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setStatements([]);
        setError(err instanceof Error ? err.message : "Không thể tải danh sách bảng kê.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadedKey(requestKey);
      });
    return () => controller.abort();
  }, [statusFilter, reloadKey, requestKey]);

  function handleFilter(next: StatusFilter) {
    setStatusFilter(next);
    setNotice("");
    setError("");
  }

  async function resolve(item: AdminRevenueStatement, action: "CONFIRM" | "RETURN") {
    if (item.status !== "DISPUTED" || busyId) return;
    const note = notes[item.id]?.trim() ?? "";
    if (action === "RETURN" && !note) {
      setError("Vui lòng nhập ghi chú khi trả bảng kê về chủ sân.");
      return;
    }
    if (note.length > 500) {
      setError("Ghi chú xử lý tối đa 500 ký tự.");
      return;
    }
    setBusyId(item.id);
    setError("");
    setNotice("");
    try {
      const updated = await resolveAdminRevenueStatement(item.id, action, note || undefined);
      setNotes((current) => ({ ...current, [item.id]: "" }));
      setNotice(
        action === "CONFIRM"
          ? `Đã xác nhận lại bảng kê ${updated.code} của ${item.venueName}. Số tiền snapshot giữ nguyên.`
          : `Đã trả bảng kê ${updated.code} của ${item.venueName} về chủ sân xác nhận lại.`,
      );
      setReloadKey((key) => key + 1);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Không thể xử lý bảng kê.");
    } finally {
      setBusyId("");
    }
  }

  const navClass = "flex min-h-[36px] w-full items-center rounded-md px-3 py-1.5 text-left text-body font-body text-default-font hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-brand-600 mobile:w-auto mobile:flex-none";

  return (
    <div className="flex h-full min-h-screen w-full items-stretch gap-2 bg-page-background mobile:flex-col">
      <aside className="flex w-64 flex-none flex-col items-start gap-6 border-r border-solid border-neutral-border bg-default-background px-4 py-5 mobile:w-full mobile:flex-none mobile:flex-row mobile:items-center mobile:gap-3 mobile:overflow-x-auto mobile:border-r-0 mobile:border-b mobile:py-3">
        <div className="flex w-full items-center px-2 mobile:hidden">
          <BrandLogo badge="Quản trị" onClick={() => navigate("/quan-tri/tong-quan")} />
        </div>
        <nav aria-label="Điều hướng quản trị" className="flex w-full flex-1 flex-col items-start gap-1 mobile:flex-none mobile:flex-row mobile:items-center mobile:overflow-x-auto mobile:whitespace-nowrap">
          <span className="w-full px-3 pb-2 text-caption-bold font-caption-bold text-subtext-color mobile:hidden">Vận hành</span>
          {NAV_ITEMS.map((item) => (
            <button key={item.path} type="button" className={navClass} onClick={() => navigate(item.path)}>{item.label}</button>
          ))}
          <span aria-current="page" className="flex min-h-[36px] w-full items-center rounded-md bg-brand-50 px-3 py-1.5 text-left text-body-bold font-body-bold text-brand-700 mobile:w-auto mobile:flex-none">Đối soát doanh thu</span>
          <span className="w-full px-3 pb-2 pt-5 text-caption-bold font-caption-bold text-subtext-color mobile:hidden">An toàn &amp; kiểm duyệt</span>
          {SAFETY_ITEMS.map((item) => (
            <button key={item.path} type="button" className={navClass} onClick={() => navigate(item.path)}>{item.label}</button>
          ))}
          <span className="w-full px-3 pb-2 pt-5 text-caption-bold font-caption-bold text-subtext-color mobile:hidden">Hệ thống</span>
          {SYSTEM_ITEMS.map((item) => (
            <button key={item.path} type="button" className={navClass} onClick={() => navigate(item.path)}>{item.label}</button>
          ))}
          <button type="button" className="mt-auto flex min-h-[40px] w-full items-center border-t border-neutral-border px-3 py-3 text-left text-body font-body text-error-700 hover:bg-error-50 focus-visible:outline-2 focus-visible:outline-error-700 mobile:mt-0 mobile:w-auto mobile:flex-none mobile:border-l mobile:border-t-0" onClick={() => navigate("/")}>Đăng xuất</button>
        </nav>
      </aside>

      <main className="flex min-w-0 grow flex-col items-start gap-5 px-8 py-7 mobile:w-full mobile:flex-none mobile:px-4">
        <div className="flex w-full justify-end">
          <AdminNotificationMenu />
        </div>
        <div>
          <h1 className="w-full text-heading-2 font-heading-2 text-default-font">Đối soát doanh thu</h1>
          <p className="w-full text-body font-body text-neutral-600">
            Bảng kê doanh thu theo từng cụm sân và nửa tháng. Vận hành chỉ xác nhận lại hoặc trả bảng kê
            sai lệch về chủ sân; không sửa số tiền đã chốt và không ghi nhận thanh toán.
          </p>
        </div>

        <p className="w-full rounded-lg border border-neutral-border bg-white px-4 py-3 text-caption font-caption text-neutral-700">
          Chỉ lượt đặt đội CONFIRMED được tính doanh thu (không gồm đặt hộ khách, tiền cọc, lượt chờ duyệt
          hoặc đã hủy). Phí dịch vụ 5% và các số tiền được snapshot khi lập kỳ; xác nhận bảng kê không
          đồng nghĩa tiền đã được thanh toán.
        </p>

        <div className="flex w-full flex-wrap gap-2" role="group" aria-label="Lọc trạng thái bảng kê">
          {FILTERS.map((filter) => (
            <Button
              key={filter.value}
              variant={statusFilter === filter.value ? "primary" : "secondary"}
              size="small"
              aria-pressed={statusFilter === filter.value}
              onClick={() => handleFilter(filter.value)}
            >
              {filter.label}
            </Button>
          ))}
        </div>

        {error && (
          <div role="alert" className="flex w-full flex-wrap items-center justify-between gap-3 rounded-lg border border-error-300 bg-error-50 p-4 text-body-bold text-error-800">
            <span>{error}</span>
            <Button variant="secondary" onClick={() => { setError(""); setReloadKey((key) => key + 1); }}>Thử lại</Button>
          </div>
        )}
        {notice && (
          <p role="status" className="w-full rounded-lg border border-success-300 bg-success-50 p-4 text-body-bold text-success-800">{notice}</p>
        )}

        {loading ? (
          <p role="status" className="w-full rounded-lg border border-neutral-border bg-white p-6 text-body text-neutral-600">Đang tải bảng kê đối soát...</p>
        ) : statements.length === 0 ? (
          error ? null : (
            <p role="status" className="w-full rounded-lg border border-neutral-border bg-white p-6 text-body text-neutral-600">
              {statusFilter === "ALL"
                ? "Chưa có bảng kê đối soát nào. Bảng kê được lập khi chủ sân xem doanh thu của kỳ đã kết thúc."
                : "Không có bảng kê nào ở trạng thái này."}
            </p>
          )
        ) : (
          statements.map((item) => (
            <article key={item.id} className="flex w-full flex-col gap-3 rounded-lg border border-neutral-border bg-white p-5">
              <div className="flex w-full flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-heading-3 font-heading-3 text-default-font">Bảng kê {item.code}</h2>
                  <span className={`rounded-md border border-solid px-2 py-0.5 text-caption-bold font-caption-bold ${statusBadgeClass(item.status)}`}>
                    {statementStatusLabel(item.status)}
                  </span>
                </div>
                <span className="text-caption font-caption text-neutral-600">
                  Kỳ {periodRangeLabel(item.periodKey)} · Theo giờ Việt Nam
                </span>
              </div>

              <div className="flex w-full flex-col gap-1">
                <p className="text-body-bold font-body-bold text-default-font">
                  {item.venueName} · {item.venueAreaName}, {item.venueCity}
                </p>
                <p className="text-caption font-caption text-neutral-600">
                  Chủ sân: {item.ownerEmail} · ID bản ghi: {item.id}
                </p>
              </div>

              <div className="grid w-full grid-cols-4 gap-4 rounded-md bg-neutral-50 px-4 py-3 mobile:grid-cols-1">
                <div className="flex flex-col gap-1">
                  <span className="text-caption font-caption text-neutral-600">Lượt đặt đội đã xác nhận</span>
                  <span className="text-body-bold font-body-bold text-default-font">{item.bookingCount}</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-caption font-caption text-neutral-600">Tiền sân đã hoàn thành</span>
                  <span className="text-body-bold font-body-bold text-default-font">{formatVnd(item.courtRevenue)}</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-caption font-caption text-neutral-600">Phí dịch vụ ({formatServiceFeeRate(item.serviceFeeRateBps)})</span>
                  <span className="text-body-bold font-body-bold text-default-font">{formatVnd(item.serviceFee)}</span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-caption font-caption text-neutral-600">Giá trị đối soát</span>
                  <span className="text-body-bold font-body-bold text-default-font">{formatVnd(item.reconciliationAmount)}</span>
                </div>
              </div>

              <p className="text-caption font-caption text-neutral-600">
                Snapshot bất biến · Tỷ lệ phí {formatServiceFeeRate(item.serviceFeeRateBps)} · Lập lúc {formatVietnamDateTime(item.createdAt)}
              </p>

              {item.partnerActionAt && (
                <p className="text-caption font-caption text-neutral-600">
                  Chủ sân xử lý lúc {formatVietnamDateTime(item.partnerActionAt)}
                </p>
              )}
              {item.partnerNote && (
                <p className="break-words text-caption font-caption text-neutral-700">
                  Ghi chú chủ sân: {item.partnerNote}
                </p>
              )}

              {item.disputeReason && (
                <div className="flex w-full flex-col gap-1 rounded-md border border-error-300 bg-error-50 px-3 py-2">
                  <span className="text-caption-bold font-caption-bold text-error-800">
                    Lý do sai lệch{item.status === "CONFIRMED" ? " trước đó" : ""}
                    {item.disputedAt ? ` · Gửi lúc ${formatVietnamDateTime(item.disputedAt)}` : ""}
                  </span>
                  <span className="break-words text-caption font-caption text-neutral-800">{item.disputeReason}</span>
                </div>
              )}

              {isResolutionRelevant(item) && item.resolution && (
                <div className="flex w-full flex-col gap-1 rounded-md border border-neutral-border bg-neutral-50 px-3 py-2">
                  <span className="text-caption-bold font-caption-bold text-default-font">
                    {statementResolutionLabel(item.resolution)}
                    {item.resolvedAt ? ` · ${formatVietnamDateTime(item.resolvedAt)}` : ""}
                  </span>
                  {item.resolutionNote && (
                    <span className="break-words text-caption font-caption text-neutral-700">
                      Ghi chú xử lý: {item.resolutionNote}
                    </span>
                  )}
                </div>
              )}

              {item.status === "DISPUTED" ? (
                <div className="flex w-full flex-col gap-3 border-t border-neutral-100 pt-3">
                  <label className="flex w-full flex-col gap-1 text-caption-bold font-caption-bold text-neutral-700">
                    Ghi chú xử lý (bắt buộc khi trả về chủ sân, tối đa 500 ký tự)
                    <textarea
                      className="min-h-[72px] w-full rounded-md border border-neutral-300 px-3 py-2 text-body font-body text-default-font outline-none"
                      maxLength={500}
                      value={notes[item.id] ?? ""}
                      disabled={busyId === item.id}
                      onChange={(event) => setNotes((current) => ({ ...current, [item.id]: event.target.value }))}
                    />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      disabled={!!busyId}
                      onClick={() => void resolve(item, "CONFIRM")}
                    >
                      {busyId === item.id ? "Đang xử lý..." : "Xác nhận lại bảng kê"}
                    </Button>
                    <Button
                      variant="secondary"
                      disabled={!!busyId}
                      onClick={() => void resolve(item, "RETURN")}
                    >
                      Trả về chủ sân xác nhận lại
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="text-caption font-caption text-neutral-600">
                  {item.status === "CONFIRMED"
                    ? "Bảng kê đã xác nhận. Xác nhận không ghi nhận tiền đã thanh toán."
                    : "Đang chờ chủ sân xác nhận. Vận hành chỉ xử lý khi chủ sân báo sai lệch."}
                </p>
              )}
            </article>
          ))
        )}
      </main>
    </div>
  );
}
