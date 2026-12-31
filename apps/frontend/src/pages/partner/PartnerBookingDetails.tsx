import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { formatVnd } from "@/lib/courts-api";
import {
  bookingPaymentMethodLabel,
  bookingPaymentStatusLabel,
  bookingStatusLabel,
  bookingTypeLabel,
  cancelOwnerBooking,
  collectBookingPayment,
  decideBooking,
  formatBookingCode,
  formatVietnamDateTime,
  formatVietnamTime,
  getBooking,
  getBookings,
  validUuid,
  type Booking,
  type BookingDetail,
  type BookingManualEvent,
  type GuestPaymentMethod,
} from "@/lib/matches-api";

function formatBookingTime(booking: Booking): string {
  const start = formatVietnamDateTime(booking.startsAt);
  if (!booking.endsAt || !Number.isFinite(Date.parse(booking.endsAt))) return start;
  return `${start} – ${formatVietnamTime(booking.endsAt)}`;
}

function manualEventLabel(action: string, paymentMethod?: string | null): string {
  switch (action) {
    case "PAYMENT_COLLECTED":
      return "Ghi nhận đã thu tiền (thủ công)";
    case "REFUND_RECORDED":
      return paymentMethod === "WALLET"
        ? "Hoàn tiền tự động vào ví SportSync"
        : "Ghi nhận hoàn tiền (thủ công, do chủ sân tự khai)";
    case "CANCELLED":
      return "Hủy lượt đặt";
    default:
      return action;
  }
}

function ManualEventList({ events }: { events: BookingManualEvent[] }) {
  if (events.length === 0) {
    return (
      <p role="status" className="text-body text-neutral-600">
        Chưa có thao tác thu tiền, hoàn tiền hoặc hủy thủ công nào được ghi nhận.
      </p>
    );
  }
  return (
    <ol className="flex flex-col gap-2">
      {events.map((event) => (
        <li key={event.id} className="rounded-lg border border-neutral-border bg-neutral-50 p-3 text-body">
          <p className="font-semibold text-default-font">{manualEventLabel(event.action, event.paymentMethod)}</p>
          <p className="text-caption text-neutral-700">
            Thời điểm hệ thống ghi nhận: {formatVietnamDateTime(event.createdAt)}
          </p>
          <p className="break-all text-caption text-neutral-700">
            Người thao tác (mã tài khoản): {event.actorUserId}
          </p>
          {event.paymentMethod && (
            <p className="text-caption text-neutral-700">
              Phương thức: {bookingPaymentMethodLabel(event.paymentMethod)}
            </p>
          )}
          {event.amount && (
            <p className="text-caption text-neutral-700">
              Số tiền: {formatVnd(event.amount)}
            </p>
          )}
          {event.reference && (
            <p className="break-all text-caption text-neutral-700">
              Mã / chứng từ: {event.reference}
            </p>
          )}
          {event.note && (
            <p className="break-words text-caption text-neutral-700">Ghi chú: {event.note}</p>
          )}
        </li>
      ))}
    </ol>
  );
}

export default function PartnerBookingDetail() {
  const { search } = useLocation();
  const idParam = new URLSearchParams(search).get("bookingId");
  const [selectedId, setSelectedId] = useState(validUuid(idParam) ? idParam : "");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [detail, setDetail] = useState<BookingDetail | null>(null);
  const [detailError, setDetailError] = useState("");
  const [loadedDetailKey, setLoadedDetailKey] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [revision, setRevision] = useState(0);
  const detailRequestKey = selectedId ? `${selectedId}|${revision}` : "";
  const detailLoading = Boolean(selectedId) && loadedDetailKey !== detailRequestKey;
  const activeDetail = detail?.booking.id === selectedId ? detail : null;
  const selectedBooking = activeDetail?.booking ?? bookings.find((booking) => booking.id === selectedId);
  const bookingId = selectedId || null;
  const isGuest = selectedBooking?.bookingType === "GUEST";
  const isDirect = selectedBooking?.bookingType === "DIRECT";
  const isManualBooking = isGuest || isDirect;
  const isPendingMatch =
    selectedBooking?.bookingType === "MATCH" &&
    selectedBooking.status.toUpperCase() === "PENDING_APPROVAL";
  const paymentCollected = selectedBooking?.paymentStatus === "COLLECTED";
  const walletPaid = paymentCollected && selectedBooking?.paymentMethod === "WALLET";
  const startsAtMs = selectedBooking ? Date.parse(selectedBooking.startsAt) : Number.NaN;
  const hasStarted = !Number.isFinite(startsAtMs) || startsAtMs <= nowMs;
  const canCollect =
    isManualBooking && selectedBooking?.status === "CONFIRMED" && selectedBooking.paymentStatus === "UNCOLLECTED";
  const canCancel =
    isManualBooking && selectedBooking?.status === "CONFIRMED" && !hasStarted;

  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [decision, setDecision] = useState("");
  const [collectMethod, setCollectMethod] = useState<GuestPaymentMethod>("CASH");
  const [collectNote, setCollectNote] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [refundMethod, setRefundMethod] = useState<GuestPaymentMethod>("CASH");
  const [refundReference, setRefundReference] = useState("");
  const [refundNote, setRefundNote] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    getBookings(controller.signal)
      .then((list) => {
        if (!controller.signal.aborted) {
          setBookings(list);
          setSelectedId((current) => (list.some((booking) => booking.id === current) ? current : ""));
          setListError("");
        }
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setListError(cause instanceof Error ? cause.message : "Không thể tải lượt đặt.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [revision]);

  useEffect(() => {
    if (!selectedId) return;
    const controller = new AbortController();
    getBooking(selectedId, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setDetail(result);
          setDetailError("");
          setNowMs(Date.now());
        }
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setDetailError(cause instanceof Error ? cause.message : "Không thể tải chi tiết lượt đặt.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadedDetailKey(detailRequestKey);
      });
    return () => controller.abort();
  }, [selectedId, detailRequestKey]);

  function chooseBooking(nextId: string) {
    setSelectedId(nextId);
    setDecision("");
    setError("");
    setNotice("");
    setReason("");
    setCollectNote("");
    setCancelReason("");
    setRefundReference("");
    setRefundNote("");
  }

  async function submit(value: "APPROVED" | "REJECTED") {
    if (!bookingId || busy || !isPendingMatch) return;
    if (value === "REJECTED" && (reason.trim().length < 3 || reason.trim().length > 255)) {
      setError("Lý do từ chối phải có từ 3 đến 255 ký tự.");
      return;
    }
    if (!window.confirm(value === "APPROVED" ? "Xác nhận duyệt lượt đặt này?" : "Xác nhận từ chối lượt đặt này?")) {
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await decideBooking(bookingId, value, reason.trim() || undefined);
      setDecision(result.status);
      setBookings((current) =>
        current.map((booking) =>
          booking.id === bookingId ? { ...booking, status: result.status } : booking,
        ),
      );
      setRevision((current) => current + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể xử lý lượt đặt. Hãy thử lại.");
    } finally {
      setBusy(false);
    }
  }

  async function submitCollectPayment() {
    if (!bookingId || busy || !canCollect) return;
    if (!window.confirm(
      "Xác nhận bạn đã thu tiền thực tế cho lượt đặt này? Hệ thống chỉ lưu xác nhận thủ công và không thu tiền hộ bạn.",
    )) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await collectBookingPayment(bookingId, {
        paymentMethod: collectMethod,
        ...(collectNote.trim() ? { note: collectNote.trim() } : {}),
      });
      setDetail(result);
      setCollectNote("");
      setNotice("Đã lưu xác nhận thu tiền thủ công. Hệ thống không thực hiện giao dịch chuyển tiền.");
      setRevision((current) => current + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể ghi nhận thu tiền.");
    } finally {
      setBusy(false);
    }
  }

  async function submitCancelBooking() {
    if (!bookingId || busy || !canCancel) return;
    const cleanReason = cancelReason.trim();
    if (cleanReason.length < 3 || cleanReason.length > 255) {
      setError("Lý do hủy phải có từ 3 đến 255 ký tự.");
      return;
    }
    const cleanReference = refundReference.trim();
    if (!hasStarted && paymentCollected && !walletPaid && (cleanReference.length < 3 || cleanReference.length > 120)) {
      setError("Đơn đã thu tiền cần mã / chứng từ hoàn tiền từ 3 đến 120 ký tự.");
      return;
    }
    const confirmText = hasStarted
      ? "Lượt đặt đã quá giờ chơi. Xác nhận hủy lượt đặt này mà KHÔNG hoàn tiền lại cho người chơi?"
      : walletPaid
        ? "Xác nhận hủy lượt đặt này? Hệ thống sẽ tự hoàn toàn bộ tiền vào ví SportSync của người chơi."
        : paymentCollected
          ? "Xác nhận bạn đã thực hiện hoàn tiền thủ công ngoài hệ thống và hủy lượt đặt này? Hệ thống chỉ lưu bản ghi tự khai, không chuyển tiền."
          : "Xác nhận hủy lượt đặt chưa thu tiền này?";
    if (!window.confirm(confirmText)) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await cancelOwnerBooking(bookingId, {
        reason: cleanReason,
        ...(!hasStarted && paymentCollected && !walletPaid ? {
          refund: {
            method: refundMethod,
            reference: cleanReference,
            ...(refundNote.trim() ? { note: refundNote.trim() } : {}),
          },
        } : {}),
      });
      if (!hasStarted && walletPaid) window.dispatchEvent(new Event("wallet:updated"));
      setDetail(result);
      setCancelReason("");
      setRefundReference("");
      setRefundNote("");
      setNotice(hasStarted
        ? "Đã hủy lượt đặt quá giờ chơi. Không hoàn tiền lại cho người chơi theo quy định."
        : walletPaid
          ? "Đã hủy lượt đặt và hoàn toàn bộ tiền vào ví SportSync của người chơi."
          : paymentCollected
            ? "Đã hủy lượt đặt và lưu bản ghi hoàn tiền thủ công do bạn xác nhận. Hệ thống không chuyển tiền."
            : "Đã hủy lượt đặt chưa thu tiền.");
      setRevision((current) => current + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể hủy lượt đặt.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-full w-full bg-[#f2f7fd]">
      <AppHeader mode="partner" />
      <main className="mx-auto flex w-full max-w-[960px] flex-col gap-5 px-8 py-7 mobile:px-4">
        <h1 className="text-heading-2 font-heading-2">Xử lý lượt đặt sân</h1>
        <section className="flex flex-col gap-4 rounded-lg border border-neutral-border bg-white p-6">
          <label htmlFor="booking-choice" className="font-semibold">
            Lượt đặt tại sân của bạn
          </label>
          <select
            id="booking-choice"
            value={selectedId}
            disabled={loading || !!listError}
            onChange={(event) => chooseBooking(event.target.value)}
            className="rounded-lg border border-neutral-300 p-3"
          >
            <option value="">Chọn lượt đặt</option>
            {bookings.map((booking) => (
              <option key={booking.id} value={booking.id}>
                #{formatBookingCode(booking.id)} · {booking.venueName} · {formatVietnamDateTime(booking.startsAt)} ·{" "}
                {bookingTypeLabel(booking.bookingType)} · {bookingStatusLabel(booking.status)}
                {booking.bookingType === "GUEST" && booking.guestName ? ` · ${booking.guestName}` : ""}
              </option>
            ))}
          </select>
          {loading && <p role="status">Đang tải lượt đặt…</p>}
          {listError && (
            <p role="alert" className="text-error-700">
              {listError}{" "}
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  setRevision((value) => value + 1);
                }}
                className="underline"
              >
                Thử lại
              </button>
            </p>
          )}
          {!loading && !listError && bookings.length === 0 && (
            <p role="status">Không có lượt đặt nào thuộc tài khoản chủ sân này.</p>
          )}
          {!bookingId ? (
            <p role="status">
              Chọn lượt đặt từ danh sách. Liên kết <code>?bookingId=UUID</code> chỉ chọn sẵn nếu lượt đặt
              thuộc danh sách của bạn.
            </p>
          ) : detailLoading ? (
            <p role="status">Đang tải chi tiết và lịch sử thao tác thủ công…</p>
          ) : detailError ? (
            <p role="alert" className="text-error-700">
              {detailError}{" "}
              <button type="button" onClick={() => setRevision((value) => value + 1)} className="underline">
                Thử lại
              </button>
            </p>
          ) : selectedBooking && detail ? (
            <>
              <div className="flex flex-col gap-2">
                <p>
                  Mã đặt sân: <strong title={bookingId}>{formatBookingCode(bookingId)}</strong>
                </p>
                <p>
                  Loại lượt đặt: <strong>{bookingTypeLabel(selectedBooking.bookingType)}</strong> · Trạng
                  thái: <strong>{bookingStatusLabel(selectedBooking.status)}</strong>
                </p>
                <p>
                  Cụm sân: <strong>{selectedBooking.venueName}</strong>
                  {selectedBooking.courtName ? (
                    <>
                      {" "}
                      · Sân: <strong>{selectedBooking.courtName}</strong>
                    </>
                  ) : null}
                </p>
                <p>
                  Giờ chơi: <strong>{formatBookingTime(selectedBooking)}</strong>
                </p>
                {isGuest ? (
                  <p>
                    Khách: <strong>{selectedBooking.guestName || "Chưa có"}</strong> · SĐT:{" "}
                    <strong>{selectedBooking.guestPhone || "Chưa có"}</strong>
                  </p>
                ) : (
                  <div className="rounded-lg border border-neutral-border bg-neutral-50 px-4 py-3 text-body">
                    <p className="text-caption-bold font-caption-bold text-neutral-700">
                      Thông tin người đặt sân
                    </p>
                    <p className="mt-1">
                      Họ tên:{" "}
                      <strong>{selectedBooking.bookerName || selectedBooking.bookerEmail || "Chưa cập nhật"}</strong>
                    </p>
                    <p>
                      Số điện thoại: <strong>{selectedBooking.bookerPhone || "Chưa cập nhật"}</strong>
                    </p>
                    {selectedBooking.bookerEmail && (
                      <p>
                        Email: <strong>{selectedBooking.bookerEmail}</strong>
                      </p>
                    )}
                  </div>
                )}
                {selectedBooking.bookingType === "MATCH" && (
                  <p>
                    Mã đội: <strong>{selectedBooking.matchId ?? "Chưa có"}</strong>
                  </p>
                )}
                {isManualBooking && (
                  <>
                    <p>
                      Tổng tiền sân: <strong>{formatVnd(selectedBooking.totalPrice)}</strong>
                    </p>
                    <p>
                      Thanh toán:{" "}
                      <strong>{bookingPaymentMethodLabel(selectedBooking.paymentMethod)}</strong> ·{" "}
                      <strong>{bookingPaymentStatusLabel(selectedBooking.paymentStatus)}</strong>
                    </p>
                  </>
                )}
                {selectedBooking.note && (
                  <p className="break-words">
                    Ghi chú: <strong>{selectedBooking.note}</strong>
                  </p>
                )}
              </div>

              {error && (
                <p role="alert" className="text-error-700">
                  {error}
                </p>
              )}
              {notice && (
                <p role="status" className="rounded-lg bg-brand-50 p-4 font-semibold text-neutral-800">
                  {notice}
                </p>
              )}

              {isManualBooking ? (
                <div className="flex flex-col gap-4 border-t border-neutral-border pt-4">
                  <p role="status" className="rounded-lg bg-brand-50 p-4 text-body text-neutral-700">
                    Lượt đặt trực tiếp của người chơi được thanh toán tự động bằng ví SportSync ngay khi xác
                    nhận. Chủ sân chỉ ghi nhận thủ công tiền mặt hoặc chuyển khoản cho lượt đặt chưa thu. Mọi
                    thao tác thu, hoàn và hủy đều được lưu lịch sử kèm tài khoản thao tác và thời điểm.
                  </p>

                  {selectedBooking.status === "CANCELLED" ? (
                    <p role="status">Lượt đặt này đã hủy; không thể thu tiền hoặc hủy lại.</p>
                  ) : selectedBooking.status !== "CONFIRMED" ? (
                    <p role="status">Chỉ lượt đặt đang xác nhận mới thao tác thu tiền hoặc hủy.</p>
                  ) : (
                    <>
                      {canCollect ? (
                        <section className="flex flex-col gap-3 rounded-lg border border-neutral-border p-4">
                          <h2 className="text-heading-3 font-heading-3">Ghi nhận đã thu tiền</h2>
                          <p className="text-caption text-neutral-700">
                            Chỉ dùng khi bạn đã thực sự nhận đủ {formatVnd(selectedBooking.totalPrice)}. Thao tác
                            này không tạo giao dịch PayOS hay chuyển tiền.
                          </p>
                          <label className="flex flex-col gap-1">
                            <span className="text-caption-bold">Phương thức thu</span>
                            <select
                              value={collectMethod}
                              onChange={(event) => setCollectMethod(event.target.value as GuestPaymentMethod)}
                              className="rounded-lg border border-neutral-300 bg-white p-2"
                            >
                              <option value="CASH">Tiền mặt</option>
                              <option value="BANK_TRANSFER">Chuyển khoản</option>
                            </select>
                          </label>
                          <label className="flex flex-col gap-1">
                            <span className="text-caption-bold">Ghi chú (không bắt buộc)</span>
                            <textarea
                              rows={2}
                              maxLength={500}
                              value={collectNote}
                              onChange={(event) => setCollectNote(event.target.value)}
                              className="rounded-lg border border-neutral-300 p-2"
                            />
                          </label>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={submitCollectPayment}
                            className="self-start rounded-lg bg-brand-600 px-5 py-2.5 font-semibold text-white disabled:opacity-50"
                          >
                            {busy ? "Đang lưu…" : "Xác nhận đã thu đủ tiền"}
                          </button>
                        </section>
                      ) : paymentCollected ? (
                        <p role="status">
                          {walletPaid
                            ? "Lượt đặt đã được thanh toán bằng ví SportSync."
                            : "Lượt đặt đã được ghi nhận thu tiền thủ công."}
                        </p>
                      ) : null}

                      {canCancel ? (
                        <section className="flex flex-col gap-3 rounded-lg border border-error-100 p-4">
                          <h2 className="text-heading-3 font-heading-3">
                            {hasStarted ? "Hủy lượt đặt quá giờ chơi" : "Hủy lượt đặt trước giờ bắt đầu"}
                          </h2>
                          {hasStarted && (
                            <p role="alert" className="rounded-lg border border-warning-300 bg-warning-50 p-3 text-caption text-warning-900">
                              Đã quá giờ bắt đầu chơi: khi chủ sân hủy lượt đặt này, hệ thống sẽ{" "}
                              <strong>KHÔNG hoàn tiền</strong> lại cho người chơi (người chơi mất tiền sân).
                            </p>
                          )}
                          <label className="flex flex-col gap-1">
                            <span className="text-caption-bold">Lý do hủy (bắt buộc)</span>
                            <textarea
                              rows={2}
                              maxLength={255}
                              value={cancelReason}
                              onChange={(event) => setCancelReason(event.target.value)}
                              placeholder={hasStarted ? "Ví dụ: khách không đến sân quá giờ chơi..." : "Ví dụ: sân gặp sự cố, khách báo hủy..."}
                              className="rounded-lg border border-neutral-300 p-2"
                            />
                          </label>
                          {!hasStarted && (walletPaid ? (
                            <p className="rounded-lg border border-brand-200 bg-brand-50 p-3 text-caption text-brand-800">
                              Đơn đã thanh toán bằng ví SportSync: khi hủy trước giờ chơi, hệ thống tự hoàn toàn bộ tiền vào ví
                              của người chơi, không cần nhập chứng từ hoàn tiền thủ công.
                            </p>
                          ) : paymentCollected && (
                            <div className="flex flex-col gap-3 rounded-lg border border-error-100 bg-error-50 p-3">
                              <p className="text-caption text-error-800">
                                Đơn đã ghi nhận thu tiền: bắt buộc nhập bản ghi hoàn tiền thủ công trước khi hủy.
                                Đây là xác nhận tự khai của chủ sân; hệ thống không chuyển tiền và không xác minh
                                giao dịch hoàn.
                              </p>
                              <label className="flex flex-col gap-1">
                                <span className="text-caption-bold">Phương thức hoàn tiền</span>
                                <select
                                  value={refundMethod}
                                  onChange={(event) => setRefundMethod(event.target.value as GuestPaymentMethod)}
                                  className="rounded-lg border border-neutral-300 bg-white p-2"
                                >
                                  <option value="CASH">Tiền mặt</option>
                                  <option value="BANK_TRANSFER">Chuyển khoản</option>
                                </select>
                              </label>
                              <label className="flex flex-col gap-1">
                                <span className="text-caption-bold">
                                  Mã / chứng từ hoàn tiền (bắt buộc, 3–120 ký tự)
                                </span>
                                <input
                                  type="text"
                                  maxLength={120}
                                  value={refundReference}
                                  onChange={(event) => setRefundReference(event.target.value)}
                                  placeholder="Mã giao dịch, số phiếu hoặc chứng từ"
                                  className="rounded-lg border border-neutral-300 bg-white p-2"
                                />
                              </label>
                              <label className="flex flex-col gap-1">
                                <span className="text-caption-bold">Ghi chú hoàn tiền (không bắt buộc)</span>
                                <textarea
                                  rows={2}
                                  maxLength={500}
                                  value={refundNote}
                                  onChange={(event) => setRefundNote(event.target.value)}
                                  className="rounded-lg border border-neutral-300 bg-white p-2"
                                />
                              </label>
                              <p className="text-caption text-neutral-700">
                                Số tiền hoàn được hệ thống ghi bằng toàn bộ giá trị đơn:{" "}
                                <strong>{formatVnd(selectedBooking.totalPrice)}</strong>.
                              </p>
                            </div>
                          ))}
                          <button
                            type="button"
                            disabled={busy}
                            onClick={submitCancelBooking}
                            className="self-start rounded-lg border border-error-100 px-5 py-2.5 font-semibold text-error-700 disabled:opacity-50"
                          >
                            {busy
                              ? "Đang xử lý…"
                              : hasStarted
                                ? "Hủy lượt đặt (quá giờ — không hoàn tiền)"
                                : walletPaid
                                  ? "Hủy lượt đặt và hoàn tiền vào ví"
                                  : paymentCollected
                                    ? "Lưu hoàn tiền thủ công và hủy lượt đặt"
                                    : "Hủy lượt đặt"}
                          </button>
                        </section>
                      ) : hasStarted && selectedBooking.status === "CONFIRMED" ? (
                        <p role="status">Sân đã bắt đầu; không thể hủy lượt đặt.</p>
                      ) : null}
                    </>
                  )}

                  <section className="flex flex-col gap-2 border-t border-neutral-border pt-4">
                    <h2 className="text-heading-3 font-heading-3">Lịch sử thao tác thủ công</h2>
                    <ManualEventList events={detail.events} />
                  </section>
                </div>
              ) : decision ? (
                <p role="status" className="rounded-lg bg-brand-50 p-4 font-semibold">
                  Máy chủ đã ghi nhận: {decision === "APPROVED" ? "Đã duyệt" : "Đã từ chối"}. Trạng thái hoàn
                  tiền (nếu có) được xử lý riêng.
                </p>
              ) : isPendingMatch ? (
                <>
                  <p>
                    Chỉ chủ sân được phép xử lý lượt đặt đội thuộc sân của mình. Máy chủ kiểm tra quyền, trạng
                    thái và hạn xử lý; trang này không xác nhận việc khách đã thanh toán.
                  </p>
                  <label htmlFor="decision-reason" className="font-semibold">
                    Lý do / ghi chú (bắt buộc khi từ chối)
                  </label>
                  <textarea
                    id="decision-reason"
                    rows={3}
                    maxLength={255}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    className="rounded-lg border border-neutral-300 p-3 focus-visible:outline-2 focus-visible:outline-brand-600"
                  />
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => submit("APPROVED")}
                      className="rounded-lg bg-brand-600 px-5 py-3 font-semibold text-white disabled:opacity-50"
                    >
                      Duyệt lượt đặt
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => submit("REJECTED")}
                      className="rounded-lg border border-error-100 px-5 py-3 font-semibold text-error-700 disabled:opacity-50"
                    >
                      Từ chối lượt đặt
                    </button>
                  </div>
                </>
              ) : (
                <p role="status">
                  Lượt đặt đội này không ở trạng thái chờ duyệt; không thể duyệt hoặc từ chối từ trang này.
                </p>
              )}
            </>
          ) : null}
        </section>
        <Link to="/doi-tac/quan-ly-luot-dat" className="text-brand-700 underline">
          Quay lại danh sách
        </Link>
      </main>
    </div>
  );
}
