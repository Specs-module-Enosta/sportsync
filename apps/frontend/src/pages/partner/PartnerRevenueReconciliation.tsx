"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Button } from "@/ui/components/Button";
import { formatVnd, getOwnerVenues, type OwnerVenue } from "@/lib/courts-api";
import { formatVietnamDateTime, validUuid } from "@/lib/matches-api";
import {
  confirmRevenueStatement,
  currentVietnamMonth,
  disputeRevenueStatement,
  formatMonthLabel,
  formatServiceFeeRate,
  getRevenueOverview,
  isResolutionRelevant,
  periodRangeLabel,
  statementResolutionLabel,
  statementStatusLabel,
  type ReconciliationStatement,
  type RevenueOverview,
} from "@/lib/revenue-api";

type FormMode = "confirm" | "dispute" | null;

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

function PartnerRevenueSettlement() {
  const navigate = useNavigate();
  const [venues, setVenues] = useState<OwnerVenue[]>([]);
  const [venuesError, setVenuesError] = useState("");
  const [venuesReloadKey, setVenuesReloadKey] = useState(0);
  const [venuesLoadedKey, setVenuesLoadedKey] = useState(-1);
  const [selectedVenueId, setSelectedVenueId] = useState("");
  const [month, setMonth] = useState<string>(() => currentVietnamMonth());
  const [overview, setOverview] = useState<RevenueOverview | null>(null);
  const [selectedPeriodKey, setSelectedPeriodKey] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [loadedQueryKey, setLoadedQueryKey] = useState("");
  const [formMode, setFormMode] = useState<FormMode>(null);
  const [confirmNote, setConfirmNote] = useState("");
  const [disputeReason, setDisputeReason] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const effectiveVenueId = venues.some((venue) => venue.id === selectedVenueId)
    ? selectedVenueId
    : venues[0]?.id ?? "";
  const venuesLoaded = venuesLoadedKey === venuesReloadKey;
  const queryKey = `${effectiveVenueId}:${month}:${reloadKey}`;
  const loading = !!effectiveVenueId && MONTH_PATTERN.test(month) && loadedQueryKey !== queryKey;

  useEffect(() => {
    const controller = new AbortController();
    getOwnerVenues(controller.signal)
      .then((list) => {
        if (controller.signal.aborted) return;
        const safe = (Array.isArray(list) ? list : []).filter((venue) => validUuid(venue?.id));
        setVenues(safe);
        setVenuesError("");
        setSelectedVenueId((current) =>
          safe.some((venue) => venue.id === current) ? current : safe[0]?.id ?? "");
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setVenuesError(err instanceof Error ? err.message : "Không thể tải danh sách cụm sân.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setVenuesLoadedKey(venuesReloadKey);
      });
    return () => controller.abort();
  }, [venuesReloadKey]);

  useEffect(() => {
    if (!effectiveVenueId || !MONTH_PATTERN.test(month)) return;
    const controller = new AbortController();
    getRevenueOverview(effectiveVenueId, month, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setOverview(data);
        setError("");
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setOverview(null);
        setError(err instanceof Error ? err.message : "Không thể tải bảng kê đối soát.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadedQueryKey(queryKey);
      });
    return () => controller.abort();
  }, [effectiveVenueId, month, reloadKey, queryKey]);

  function resetForms() {
    setFormMode(null);
    setConfirmNote("");
    setDisputeReason("");
    setFormError("");
  }

  function handleVenueChange(venueId: string) {
    setSelectedVenueId(venueId);
    setSelectedPeriodKey("");
    setNotice("");
    setError("");
    setOverview(null);
    resetForms();
  }

  function handleMonthChange(value: string) {
    if (!MONTH_PATTERN.test(value)) return;
    setMonth(value);
    setSelectedPeriodKey("");
    setNotice("");
    setError("");
    resetForms();
  }

  function selectPeriod(periodKey: string) {
    setSelectedPeriodKey(periodKey);
    resetForms();
  }

  function jumpToStatement(statement: ReconciliationStatement) {
    setMonth(statement.periodKey.slice(0, 7));
    setSelectedPeriodKey(statement.periodKey);
    setNotice("");
    setError("");
    resetForms();
  }

  function applyStatementUpdate(updated: ReconciliationStatement) {
    setOverview((previous) => {
      if (!previous) return previous;
      return {
        ...previous,
        periods: previous.periods.map((period) =>
          period.periodKey === updated.periodKey ? { ...period, statement: updated } : period,
        ),
        history: previous.history.some((item) => item.id === updated.id)
          ? previous.history.map((item) => (item.id === updated.id ? updated : item))
          : [updated, ...previous.history]
              .sort((a, b) => Date.parse(b.periodStart) - Date.parse(a.periodStart))
              .slice(0, 24),
      };
    });
  }

  const activePeriod = overview
    ? overview.periods.find((period) => period.periodKey === selectedPeriodKey) ??
      overview.periods[0] ??
      null
    : null;
  const statement = activePeriod?.statement ?? null;

  async function handleConfirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!statement || submitting) return;
    setSubmitting(true);
    setFormError("");
    setNotice("");
    try {
      const updated = await confirmRevenueStatement(statement.id, confirmNote);
      applyStatementUpdate(updated);
      resetForms();
      setNotice(
        `Đã xác nhận bảng kê ${updated.code}. Xác nhận không có nghĩa đã nhận tiền; hệ thống chưa ghi nhận thanh toán kỳ.`,
      );
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "Không thể xác nhận bảng kê.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDispute(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!statement || submitting) return;
    const trimmed = disputeReason.trim();
    if (!trimmed) {
      setFormError("Vui lòng nhập lý do sai lệch trước khi gửi.");
      return;
    }
    if (trimmed.length > 500) {
      setFormError("Lý do sai lệch tối đa 500 ký tự.");
      return;
    }
    setSubmitting(true);
    setFormError("");
    setNotice("");
    try {
      const updated = await disputeRevenueStatement(statement.id, trimmed);
      applyStatementUpdate(updated);
      resetForms();
      setNotice(
        `Đã gửi báo sai lệch bảng kê ${updated.code}. Bộ phận vận hành sẽ rà soát trước khi cập nhật kết quả.`,
      );
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "Không thể gửi báo sai lệch.");
    } finally {
      setSubmitting(false);
    }
  }

  const statusTone =
    statement?.status === "CONFIRMED"
      ? "text-success-800"
      : statement?.status === "DISPUTED"
        ? "text-error-800"
        : "text-warning-800";

  return (
    <div className="flex h-full min-h-screen w-full flex-col items-start bg-[#f2f7fd]">
      <AppHeader mode="partner" />
      <div className="flex w-full flex-wrap items-center justify-end gap-3 bg-white px-8 py-3 mobile:justify-start mobile:px-4">
        <div className="flex h-10 items-center justify-between gap-3 rounded-lg border border-solid border-neutral-border bg-white px-4">
          <label htmlFor="revenue-venue" className="sr-only">
            Cụm sân
          </label>
          <select
            id="revenue-venue"
            className="max-w-[220px] bg-transparent text-body-bold font-body-bold text-default-font outline-none disabled:opacity-50"
            value={effectiveVenueId}
            disabled={!venues.length}
            onChange={(event) => handleVenueChange(event.target.value)}
          >
            {venues.length === 0 && <option value="">Chưa có cụm sân</option>}
            {venues.map((venue) => (
              <option key={venue.id} value={venue.id}>
                {venue.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex h-10 items-center gap-2 rounded-lg border border-[#dce6f2] bg-white px-3 text-body font-body text-[#5b6b82]">
          <label htmlFor="revenue-month" className="whitespace-nowrap">
            {formatMonthLabel(month)}
          </label>
          <input
            id="revenue-month"
            className="bg-transparent text-body font-body text-default-font outline-none"
            type="month"
            min="2000-01"
            max="2099-12"
            value={month}
            onChange={(event) => handleMonthChange(event.target.value)}
          />
        </div>
        <button
          type="button"
          className="rounded-md bg-[#1f5eff] px-4 py-2.5 text-body-bold font-body-bold text-white"
          onClick={() => navigate("/doi-tac/dat-san-ho-khach")}
        >
          + Đặt sân hộ khách
        </button>
      </div>

      <main className="mx-auto flex w-full max-w-[1280px] flex-col items-start gap-5 px-8 py-7 mobile:px-4 mobile:py-5">
        <div className="w-full">
          <h1 className="w-full text-heading-2 font-heading-2 text-default-font">
            Doanh thu &amp; đối soát
          </h1>
          <p className="mt-1 w-full text-body font-body text-neutral-600">
            {overview
              ? `${overview.venue.name} · ${overview.venue.areaName}, ${overview.venue.city} · ${formatMonthLabel(overview.month)}`
              : "Chọn cụm sân và tháng để xem bảng kê đối soát theo từng nửa tháng."}
          </p>
        </div>

        <p className="w-full rounded-lg border border-[#dce6f2] bg-white px-4 py-3 text-caption font-caption text-neutral-700">
          Chỉ lượt đặt đội ở trạng thái đã xác nhận (CONFIRMED) mới được tính doanh thu; không
          gồm đặt hộ khách, tiền cọc, lượt chờ duyệt hoặc đã hủy. Mỗi cụm sân có bảng kê riêng
          cho từng nửa tháng sau khi kỳ kết thúc; phí dịch vụ 5% được chốt cùng bảng kê. Xác nhận
          bảng kê không ghi nhận tiền đã thanh toán.
        </p>

        {venuesError && (
          <div
            role="alert"
            className="flex w-full flex-wrap items-center justify-between gap-3 rounded-lg border border-error-300 bg-error-50 px-4 py-3 text-body-bold text-error-800"
          >
            <span>{venuesError}</span>
            <Button
              variant="secondary"
              onClick={() => { setVenuesError(""); setVenuesReloadKey((key) => key + 1); }}
            >
              Thử lại
            </Button>
          </div>
        )}

        {!venuesLoaded && !venuesError ? (
          <p role="status" className="w-full rounded-lg border border-neutral-border bg-white p-6 text-body text-neutral-600">
            Đang tải danh sách cụm sân...
          </p>
        ) : venuesLoaded && venues.length === 0 && !venuesError ? (
          <section className="flex w-full flex-col items-start gap-3 rounded-lg border border-neutral-border bg-white p-6">
            <h2 className="text-heading-3 font-heading-3 text-default-font">Chưa có cụm sân</h2>
            <p className="text-body font-body text-neutral-600">
              Tài khoản đối tác cần có cụm sân đã đăng ký để xem bảng kê doanh thu.
            </p>
            <Button onClick={() => navigate("/doi-tac/thong-tin-cum-san")}>Đăng ký cụm sân</Button>
          </section>
        ) : venues.length > 0 ? (
          <>
            {error && (
              <div
                role="alert"
                className="flex w-full flex-wrap items-center justify-between gap-3 rounded-lg border border-error-300 bg-error-50 px-4 py-3 text-body-bold text-error-800"
              >
                <span>{error}</span>
                <Button variant="secondary" onClick={() => { setError(""); setReloadKey((key) => key + 1); }}>
                  Thử lại
                </Button>
              </div>
            )}

            {notice && (
              <div
                role="status"
                className="flex w-full flex-wrap items-center justify-between gap-3 rounded-lg border border-success-300 bg-success-50 px-4 py-3 text-body-bold text-success-800"
              >
                <span>{notice}</span>
                <Button variant="secondary" size="small" onClick={() => setNotice("")}>
                  Đóng
                </Button>
              </div>
            )}

            {loading ? (
              <p role="status" className="w-full rounded-lg border border-neutral-border bg-white p-6 text-body text-neutral-600">
                Đang tải bảng kê đối soát...
              </p>
            ) : overview && activePeriod ? (
              <>
                <div role="tablist" aria-label="Kỳ đối soát" className="flex w-full flex-wrap gap-2">
                  {overview.periods.map((period) => {
                    const active = period.periodKey === activePeriod.periodKey;
                    return (
                      <button
                        key={period.periodKey}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        className={
                          active
                            ? "rounded-lg border border-brand-600 bg-brand-600 px-4 py-2 text-body-bold font-body-bold text-white"
                            : "rounded-lg border border-neutral-border bg-white px-4 py-2 text-body font-body text-default-font hover:bg-neutral-50"
                        }
                        onClick={() => selectPeriod(period.periodKey)}
                      >
                        Kỳ {periodRangeLabel(period.periodKey)}
                        {period.ended ? "" : " · chưa kết thúc"}
                      </button>
                    );
                  })}
                </div>

                {!activePeriod.ended ? (
                  <section className="flex w-full flex-col items-start gap-2 rounded-lg border border-solid border-neutral-border bg-white px-6 py-6 mobile:px-4 mobile:py-4">
                    <h2 className="w-full text-heading-3 font-heading-3 text-default-font">
                      Kỳ {periodRangeLabel(activePeriod.periodKey)} chưa kết thúc
                    </h2>
                    <p className="w-full text-body font-body text-neutral-600">
                      Bảng kê chỉ được lập sau khi kỳ kết thúc (từ{" "}
                      {formatVietnamDateTime(activePeriod.periodEnd)}). Lượt đặt trong kỳ đang
                      diễn ra chưa được chốt doanh thu.
                    </p>
                  </section>
                ) : !statement ? (
                  <section className="flex w-full flex-col items-start gap-2 rounded-lg border border-solid border-neutral-border bg-white px-6 py-6 mobile:px-4 mobile:py-4">
                    <h2 className="w-full text-heading-3 font-heading-3 text-default-font">
                      Kỳ {periodRangeLabel(activePeriod.periodKey)} chưa có bảng kê
                    </h2>
                    <p className="w-full text-body font-body text-neutral-600">
                      Không có lượt đặt đội nào ở trạng thái CONFIRMED trong kỳ này, nên hệ thống
                      không lập bảng kê doanh thu.
                    </p>
                  </section>
                ) : (
                  <section
                    className="grid w-full grid-cols-2 items-start gap-6 mobile:grid-cols-1 mobile:gap-4"
                    data-layer-name="Workspace"
                  >
                    <div className="col-span-2 flex w-full flex-col items-start gap-5 rounded-lg border border-solid border-neutral-border bg-white px-6 py-6 mobile:col-span-1 mobile:px-4 mobile:py-4">
                      <h2 className="w-full text-heading-3 font-heading-3 text-default-font">
                        Kỳ {periodRangeLabel(statement.periodKey)}
                      </h2>
                      <div className="grid w-full grid-cols-3 items-stretch gap-4 mobile:grid-cols-1 mobile:items-stretch">
                        <div className="flex flex-col items-start gap-1">
                          <span className="w-full text-caption font-caption text-neutral-600">
                            Tiền sân đã hoàn thành
                          </span>
                          <span className="w-full text-heading-2 font-heading-2 text-default-font">
                            {formatVnd(statement.courtRevenue)}
                          </span>
                        </div>
                        <div className="flex flex-col items-start gap-1">
                          <span className="w-full text-caption font-caption text-neutral-600">
                            Phí dịch vụ ({formatServiceFeeRate(statement.serviceFeeRateBps)})
                          </span>
                          <span className="w-full text-heading-2 font-heading-2 text-default-font">
                            {formatVnd(statement.serviceFee)}
                          </span>
                        </div>
                        <div className="flex flex-col items-start gap-1">
                          <span className="w-full text-caption font-caption text-neutral-600">
                            Giá trị đối soát
                          </span>
                          <span className="w-full text-heading-2 font-heading-2 text-default-font">
                            {formatVnd(statement.reconciliationAmount)}
                          </span>
                        </div>
                      </div>
                      <p className="w-full text-caption font-caption text-neutral-600">
                        Bảng kê {statement.code} · {statement.bookingCount} lượt đặt đội đã xác nhận
                        · Tỷ lệ phí {formatServiceFeeRate(statement.serviceFeeRateBps)} được chốt khi
                        lập bảng kê.
                      </p>
                      <p className="w-full text-caption font-caption text-neutral-600">
                        Tiền cọc của lượt đặt chưa hoàn thành không được tính là doanh thu đã ghi
                        nhận.
                      </p>
                    </div>

                    <section className="flex min-w-0 w-full flex-col items-start gap-4 rounded-lg border border-solid border-neutral-border bg-white px-6 py-6 mobile:px-4 mobile:py-4">
                      <h2 className="w-full text-heading-3 font-heading-3 text-default-font">
                        Bảng kê {statement.code}
                      </h2>
                      <p className="w-full text-body font-body text-default-font">
                        {statement.bookingCount} lượt đặt đội đã hoàn thành · Kỳ{" "}
                        {periodRangeLabel(statement.periodKey)}
                      </p>
                      <span className={`w-full text-body-bold font-body-bold ${statusTone}`}>
                        {statementStatusLabel(statement.status)}
                      </span>

                      {statement.status === "PENDING_PARTNER_CONFIRMATION" && (
                        <>
                          {statement.resolution === "RETURNED" && (
                            <div className="flex w-full flex-col gap-1 rounded-md border border-warning-300 bg-warning-50 px-3 py-2">
                              <span className="text-caption-bold font-caption-bold text-warning-800">
                                {statementResolutionLabel(statement.resolution)}
                                {statement.resolvedAt
                                  ? ` · ${formatVietnamDateTime(statement.resolvedAt)}`
                                  : ""}
                              </span>
                              {statement.resolutionNote && (
                                <span className="break-words text-caption font-caption text-neutral-700">
                                  Ghi chú vận hành: {statement.resolutionNote}
                                </span>
                              )}
                            </div>
                          )}

                          {statement.disputeReason && (
                            <p className="w-full break-words text-caption font-caption text-neutral-700">
                              Lý do sai lệch đã gửi trước đó: {statement.disputeReason}
                            </p>
                          )}

                          <p className="w-full text-caption font-caption text-neutral-600">
                            Kiểm tra số liệu trước khi xác nhận hoặc báo sai lệch. Xác nhận không có
                            nghĩa đã nhận tiền; hệ thống chưa ghi nhận thanh toán kỳ này.
                          </p>

                          <div className="flex w-full flex-wrap gap-3 items-stretch">
                            <Button
                              disabled={submitting}
                              onClick={() => {
                                setFormMode(formMode === "confirm" ? null : "confirm");
                                setFormError("");
                              }}
                            >
                              Xác nhận bảng kê
                            </Button>
                            <Button
                              variant="secondary"
                              disabled={submitting}
                              onClick={() => {
                                setFormMode(formMode === "dispute" ? null : "dispute");
                                setFormError("");
                              }}
                            >
                              Báo sai lệch
                            </Button>
                          </div>

                          {formMode === "confirm" && (
                            <form
                              className="flex w-full flex-col items-start gap-3 rounded-lg border border-solid border-neutral-border bg-neutral-50 px-4 py-4"
                              onSubmit={handleConfirm}
                            >
                              <h3 className="w-full text-heading-3 font-heading-3 text-default-font">
                                Xác nhận đối soát
                              </h3>
                              <p className="w-full text-caption font-caption text-neutral-700">
                                Bảng kê {statement.code} · Giá trị{" "}
                                {formatVnd(statement.reconciliationAmount)}. Xác nhận không có nghĩa
                                đã nhận tiền.
                              </p>
                              <label className="flex w-full flex-col gap-1 text-caption-bold font-caption-bold text-neutral-700">
                                Ghi chú (không bắt buộc)
                                <input
                                  className="w-full rounded-md border border-solid border-neutral-300 bg-white px-3 py-2 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
                                  placeholder="Ghi chú xử lý"
                                  type="text"
                                  maxLength={500}
                                  value={confirmNote}
                                  onChange={(event) => setConfirmNote(event.target.value)}
                                />
                              </label>
                              {formError && (
                                <p role="alert" className="w-full text-caption font-caption text-error-800">
                                  {formError}
                                </p>
                              )}
                              <div className="flex w-full flex-wrap gap-2">
                                <Button type="submit" disabled={submitting}>
                                  {submitting ? "Đang xử lý..." : "Xác nhận xử lý"}
                                </Button>
                                <Button
                                  type="button"
                                  variant="secondary"
                                  disabled={submitting}
                                  onClick={resetForms}
                                >
                                  Hủy
                                </Button>
                              </div>
                            </form>
                          )}

                          {formMode === "dispute" && (
                            <form
                              className="flex w-full flex-col items-start gap-3 rounded-lg border border-solid border-neutral-border bg-neutral-50 px-4 py-4"
                              onSubmit={handleDispute}
                            >
                              <h3 className="w-full text-heading-3 font-heading-3 text-default-font">
                                Gửi yêu cầu rà soát bảng kê
                              </h3>
                              <p className="w-full text-caption font-caption text-neutral-700">
                                {statement.code} · {formatVnd(statement.reconciliationAmount)}. Cần
                                mô tả khoản chênh lệch; bảng kê sẽ chuyển sang trạng thái chờ vận
                                hành rà soát.
                              </p>
                              <label className="flex w-full flex-col gap-1 text-caption-bold font-caption-bold text-neutral-700">
                                Lý do sai lệch (bắt buộc)
                                <textarea
                                  className="min-h-[84px] w-full rounded-md border border-solid border-neutral-300 bg-white px-3 py-2 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
                                  placeholder="Mô tả khoản chênh lệch"
                                  maxLength={500}
                                  value={disputeReason}
                                  onChange={(event) => setDisputeReason(event.target.value)}
                                />
                              </label>
                              <span className="text-caption font-caption text-neutral-500">
                                {disputeReason.trim().length}/500 ký tự
                              </span>
                              {formError && (
                                <p role="alert" className="w-full text-caption font-caption text-error-800">
                                  {formError}
                                </p>
                              )}
                              <div className="flex w-full flex-wrap gap-2">
                                <Button type="submit" disabled={submitting}>
                                  {submitting ? "Đang gửi..." : "Gửi báo sai lệch"}
                                </Button>
                                <Button
                                  type="button"
                                  variant="secondary"
                                  disabled={submitting}
                                  onClick={resetForms}
                                >
                                  Hủy
                                </Button>
                              </div>
                            </form>
                          )}
                        </>
                      )}

                      {statement.status === "DISPUTED" && (
                        <>
                          {statement.disputeReason && (
                            <p className="w-full break-words rounded-md border border-error-200 bg-error-50 px-3 py-2 text-caption font-caption text-neutral-800">
                              Lý do sai lệch: {statement.disputeReason}
                            </p>
                          )}
                          {statement.disputedAt && (
                            <p className="w-full text-caption font-caption text-neutral-600">
                              Gửi lúc {formatVietnamDateTime(statement.disputedAt)}
                            </p>
                          )}
                          <p className="w-full text-body font-body text-neutral-700">
                            Bảng kê chưa được xác nhận. Bộ phận vận hành sẽ rà soát và xác nhận lại
                            hoặc trả về để chủ sân kiểm tra lại; số tiền đã chốt không bị tự động
                            thay đổi.
                          </p>
                        </>
                      )}

                      {statement.status === "CONFIRMED" && (
                        <>
                          {statement.partnerNote && (
                            <p className="w-full break-words text-body font-body text-neutral-700">
                              Ghi chú xác nhận: {statement.partnerNote}
                            </p>
                          )}
                          {statement.resolution === "CONFIRMED" ? (
                            <>
                              {statement.disputedAt && (
                                <p className="w-full text-caption font-caption text-neutral-600">
                                  Chủ sân báo sai lệch lúc {formatVietnamDateTime(statement.disputedAt)}
                                </p>
                              )}
                              <div className="flex w-full flex-col gap-1 rounded-md border border-success-300 bg-success-50 px-3 py-2">
                                <span className="text-caption-bold font-caption-bold text-success-800">
                                  {statementResolutionLabel(statement.resolution)}
                                  {statement.resolvedAt
                                    ? ` · ${formatVietnamDateTime(statement.resolvedAt)}`
                                    : ""}
                                </span>
                                {statement.resolutionNote && (
                                  <span className="break-words text-caption font-caption text-neutral-700">
                                    Ghi chú vận hành: {statement.resolutionNote}
                                  </span>
                                )}
                              </div>
                            </>
                          ) : (
                            statement.partnerActionAt && (
                              <p className="w-full text-caption font-caption text-neutral-600">
                                Chủ sân xác nhận lúc {formatVietnamDateTime(statement.partnerActionAt)}
                              </p>
                            )
                          )}
                          <p className="w-full text-caption font-caption text-neutral-600">
                            Chưa ghi nhận tiền đã về. Xác nhận bảng kê không đồng nghĩa thanh toán
                            đã hoàn tất.
                          </p>
                        </>
                      )}
                    </section>
                  </section>
                )}

                <section className="flex min-w-0 w-full flex-col items-start gap-4 rounded-lg border border-solid border-neutral-border bg-white px-6 py-6 mobile:px-4 mobile:py-4">
                  <h2 className="w-full text-heading-3 font-heading-3 text-default-font">
                    Lịch sử kỳ đối soát
                  </h2>
                  {overview.history.length === 0 ? (
                    <p className="w-full text-body font-body text-neutral-600">
                      Chưa có bảng kê nào được lập cho cụm sân này.
                    </p>
                  ) : (
                    <ul className="flex w-full flex-col divide-y divide-neutral-100">
                      {overview.history.map((item) => (
                        <li key={item.id} className="flex w-full flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                          <div className="flex min-w-0 flex-col gap-1">
                            <span className="text-body-bold font-body-bold text-default-font">
                              Kỳ {periodRangeLabel(item.periodKey)} · {item.code}
                            </span>
                            <span className="text-caption font-caption text-neutral-600">
                              {item.bookingCount} lượt đặt · Giá trị đối soát{" "}
                              {formatVnd(item.reconciliationAmount)} · {statementStatusLabel(item.status)}
                            </span>
                            {item.disputeReason && item.status !== "CONFIRMED" && (
                              <span className="break-words text-caption font-caption text-neutral-600">
                                Lý do sai lệch: {item.disputeReason}
                              </span>
                            )}
                            {isResolutionRelevant(item) && item.resolutionNote && (
                              <span className="break-words text-caption font-caption text-neutral-600">
                                {statementResolutionLabel(item.resolution)}: {item.resolutionNote}
                              </span>
                            )}
                            <span className="text-caption font-caption text-neutral-500">
                              {item.resolvedAt
                                ? `Vận hành xử lý ${formatVietnamDateTime(item.resolvedAt)}`
                                : item.partnerActionAt
                                  ? `Chủ sân xử lý ${formatVietnamDateTime(item.partnerActionAt)}`
                                  : `Lập bảng kê ${formatVietnamDateTime(item.createdAt)}`}
                            </span>
                          </div>
                          <Button variant="secondary" size="small" onClick={() => jumpToStatement(item)}>
                            Xem kỳ
                          </Button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </>
            ) : null}
          </>
        ) : null}
      </main>
    </div>
  );
}

export default PartnerRevenueSettlement;
