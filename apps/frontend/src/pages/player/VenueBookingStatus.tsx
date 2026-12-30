"use client";

import { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";
import { cancelPlayerDirectBooking, formatBookingCode, formatVietnamDateTime, formatVietnamTime, validUuid } from "@/lib/matches-api";
import { bookingPaymentMethodLabel, bookingPaymentStatusLabel, bookingStatusLabel, bookingTypeLabel } from "@/lib/matches-api";
import { getPlayerBookings, type PlayerBooking } from "@/lib/player-api";
import { moneyVnd, PlayerEmpty, PlayerError, PlayerLoading } from "./PlayerStates";

function statusBadge(status: string): "success" | "warning" | "error" | "neutral" {
  switch (status.toUpperCase()) {
    case "APPROVED":
    case "CONFIRMED": return "success";
    case "PENDING_APPROVAL": return "warning";
    case "REJECTED":
    case "CANCELLED":
    case "EXPIRED": return "error";
    default: return "neutral";
  }
}

function BookingStatus() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryBookingId = validUuid(searchParams.get("bookingId")) ? searchParams.get("bookingId") : null;
  const [bookings, setBookings] = useState<PlayerBooking[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [cancelNotice, setCancelNotice] = useState("");
  const [cancelError, setCancelError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    getPlayerBookings(queryBookingId, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setBookings(result);
        setNow(Date.now());
        setError("");
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Không thể tải trạng thái đặt sân.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [revision, queryBookingId]);

  const retry = useCallback(() => { setLoading(true); setError(""); setRevision((value) => value + 1); }, []);

  const booking = bookings.find((item) => item.id === (queryBookingId ?? selectedId)) ?? (!queryBookingId ? bookings[0] : null);
  const status = (booking?.status ?? "").toUpperCase();
  const pending = status === "PENDING_APPROVAL";
  const confirmed = status === "APPROVED" || status === "CONFIRMED";
  const rejected = ["REJECTED", "CANCELLED", "EXPIRED"].includes(status);
  const direct = booking?.bookingType === "DIRECT";
  const venueUrl = booking ? `/chi-tiet-san?id=${encodeURIComponent(booking.venueId)}` : "/san-doi-tac";

  const headline = pending
    ? "Đang chờ sân duyệt lượt đặt"
    : status === "REJECTED"
      ? "Sân đã từ chối lượt đặt"
      : status === "CANCELLED" || status === "EXPIRED"
        ? "Lượt đặt không còn hiệu lực"
        : direct && confirmed
          ? "Đặt sân thành công"
          : confirmed
            ? "Sân đã xác nhận lượt đặt"
            : "Chi tiết lượt đặt sân";
  const description = pending
    ? "Sân đối tác chưa duyệt yêu cầu. Theo dõi phản hồi tại đây hoặc trong thông báo."
    : rejected
      ? "Khung giờ này không còn được giữ. Xem lịch sử giao dịch để kiểm tra các khoản thanh toán hoặc hoàn tiền (nếu có)."
      : direct && confirmed
        ? "Khung giờ đã được xác nhận ngay và thanh toán bằng ví SportSync."
        : confirmed
          ? "Sân đã duyệt khung giờ cho đội. Theo dõi tình trạng đội và thanh toán trong mục Đội của tôi."
          : "Theo dõi thông tin lượt đặt và trạng thái thanh toán.";

  return (
    <div className="flex min-h-full w-full flex-col items-start bg-neutral-50">
      <AppHeader mode="player" />
      <main className="mx-auto flex w-full max-w-[1120px] flex-col items-start gap-6 px-8 py-8 mobile:px-4 mobile:py-5">
        <div className="flex w-full flex-col items-start gap-2">
          <span className="text-caption font-caption text-subtext-color">
            Sân đã đặt / {booking?.venueName ?? "Chi tiết lượt đặt"}
          </span>
          <h1 className="text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2">Chi tiết lượt đặt sân</h1>
          <p className="text-body font-body text-subtext-color">Kiểm tra khung giờ, thanh toán và trạng thái đặt sân của bạn.</p>
        </div>

        {loading && <div className="w-full"><PlayerLoading /></div>}
        {!loading && error && <div className="w-full"><PlayerError message={error} onRetry={retry} /></div>}
        {!loading && !error && bookings.length === 0 && (
          <div className="w-full">
            <PlayerEmpty>
              {queryBookingId ? "Không tìm thấy lượt đặt sân này trong tài khoản của bạn. " : "Bạn chưa có lượt đặt sân nào. "}
              <button type="button" className="font-semibold text-brand-700" onClick={() => navigate(queryBookingId ? "/nguoi-choi/san-da-dat" : "/san-doi-tac")}>
                {queryBookingId ? "Xem sân đã đặt" : "Xem các sân đối tác"}
              </button>
            </PlayerEmpty>
          </div>
        )}

        {!loading && !error && !queryBookingId && bookings.length > 1 && (
          <div className="flex w-full max-w-[768px] flex-col gap-2">
            <label htmlFor="booking-select" className="text-caption-bold font-caption-bold text-default-font">Chọn lượt đặt sân</label>
            <select
              id="booking-select"
              value={booking?.id ?? ""}
              onChange={(event) => {
                setSelectedId(event.target.value);
                setCancelOpen(false);
                setCancelError("");
                setCancelNotice("");
                setCancelReason("");
              }}
              className="w-full rounded-lg border border-neutral-border bg-white px-4 py-3 text-body text-default-font focus-visible:outline-2 focus-visible:outline-brand-600"
            >
              {bookings.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.venueName} · {formatVietnamDateTime(item.startsAt)} · {bookingStatusLabel(item.status)}
                </option>
              ))}
            </select>
          </div>
        )}

        {!loading && !error && booking && (
          <div className="flex w-full max-w-[768px] flex-col items-start gap-6 rounded-2xl border border-solid border-neutral-border bg-white px-8 py-8 shadow-sm mobile:px-4 mobile:py-6">
            <div className="flex w-full items-start justify-between gap-4 mobile:flex-col">
              <div className="flex flex-col items-start gap-2">
                <div className="flex flex-wrap gap-2">
                  <Badge variant={statusBadge(booking.status)}>{bookingStatusLabel(booking.status)}</Badge>
                  <Badge variant="neutral">{bookingTypeLabel(booking.bookingType)}</Badge>
                </div>
                <span className="text-heading-2 font-heading-2 text-default-font">{headline}</span>
                <span className="text-body font-body text-subtext-color">{description}</span>
              </div>
              <div className="flex flex-none flex-col items-end gap-0.5 mobile:items-start">
                <span className="text-caption font-caption text-subtext-color">Mã đặt sân</span>
                <span title={booking.id} className="text-body-bold font-body-bold text-default-font">{formatBookingCode(booking.id)}</span>
              </div>
            </div>

            <div className="flex w-full flex-wrap gap-3">
              <div className="flex min-w-[220px] flex-1 items-center gap-3 rounded-xl bg-neutral-50 px-4 py-3">
                <div className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-success-600">
                  <svg className="text-caption font-caption text-white" width="1em" height="1em" viewBox="0 0 24 24">
                    <path d="M9.5 16.2 5.3 12l-1.4 1.4L9.5 19l11-11-1.4-1.4z" fill="currentColor" fillOpacity="1" />
                  </svg>
                </div>
                <div className="flex flex-col items-start">
                  <span className="text-caption-bold font-caption-bold text-default-font">{direct ? "Đã đặt sân" : "Đã gửi yêu cầu"}</span>
                  <span className="text-caption font-caption text-subtext-color">{formatVietnamDateTime(booking.createdAt)}</span>
                </div>
              </div>
              <div className="flex min-w-[220px] flex-1 items-center gap-3 rounded-xl bg-neutral-50 px-4 py-3">
                <div className={`flex h-8 w-8 flex-none items-center justify-center rounded-full ${pending ? "bg-warning-500" : rejected ? "bg-error-500" : confirmed ? "bg-success-600" : "bg-neutral-400"}`}>
                  <span className="text-caption-bold font-caption-bold text-white">{pending ? "…" : rejected ? "×" : confirmed ? "✓" : "?"}</span>
                </div>
                <div className="flex flex-col items-start">
                  <span className="text-caption-bold font-caption-bold text-default-font">
                    {pending ? "Đang chờ sân duyệt" : rejected ? bookingStatusLabel(booking.status) : confirmed ? "Đã xác nhận sân" : "Đang xử lý"}
                  </span>
                  <span className="text-caption font-caption text-subtext-color">
                    {direct && confirmed ? "Xác nhận ngay sau thanh toán" : pending ? "Chưa có phản hồi từ sân" : booking.venueName}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex w-full flex-col items-start gap-3 rounded-xl border border-neutral-border px-5 py-4">
              <h2 className="text-heading-3 font-heading-3 text-default-font">Thông tin sân</h2>
              <div className="flex w-full items-center justify-between gap-4">
                <span className="whitespace-nowrap text-body font-body text-subtext-color">Sân</span>
                <span className="text-right text-body-bold font-body-bold text-default-font">
                  {booking.venueName} · {booking.courtName}
                </span>
              </div>
              <div className="flex w-full items-center justify-between gap-4">
                <span className="whitespace-nowrap text-body font-body text-subtext-color">Địa điểm</span>
                <span className="text-right text-body-bold font-body-bold text-default-font">{booking.areaName}, {booking.city}</span>
              </div>
              <div className="flex w-full items-center justify-between gap-4">
                <span className="whitespace-nowrap text-body font-body text-subtext-color">Môn thể thao</span>
                <span className="text-right text-body-bold font-body-bold text-default-font">{booking.sportName}</span>
              </div>
              <div className="flex w-full items-center justify-between gap-4">
                <span className="whitespace-nowrap text-body font-body text-subtext-color">Khung giờ</span>
                <span className="text-right text-body-bold font-body-bold text-default-font">
                  {formatVietnamDateTime(booking.startsAt)} – {formatVietnamTime(booking.endsAt)}
                </span>
              </div>
            </div>
            <div className="flex w-full flex-col items-start gap-3 rounded-xl bg-neutral-50 px-5 py-4">
              <h2 className="text-heading-3 font-heading-3 text-default-font">Thanh toán</h2>
              <div className="flex w-full items-center justify-between gap-4">
                <span className="whitespace-nowrap text-body font-body text-subtext-color">Giá thuê</span>
                <span className="text-body-bold font-body-bold text-default-font">{moneyVnd(booking.totalPrice)}</span>
              </div>
              <div className="flex w-full items-center justify-between gap-4">
                <span className="whitespace-nowrap text-body font-body text-subtext-color">Thanh toán</span>
                <span className="text-right text-body-bold font-body-bold text-default-font">
                  {bookingPaymentMethodLabel(booking.paymentMethod)} · {bookingPaymentStatusLabel(booking.paymentStatus)}
                </span>
              </div>
              {Number(booking.depositAmount) > 0 && <div className="flex w-full items-center justify-between gap-4">
                <span className="whitespace-nowrap text-body font-body text-subtext-color">Tiền cọc</span>
                <span className="text-body-bold font-body-bold text-default-font">{moneyVnd(booking.depositAmount)}</span>
              </div>}
            </div>

            <div className="flex w-full items-start gap-3 rounded-xl border border-solid border-brand-200 bg-brand-50/50 px-4 py-3">
              <svg className="h-5 w-5 flex-none text-brand-600" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20m1 15h-2v-6h2zm0-8h-2V7h2z" fill="currentColor" fillOpacity="1" />
              </svg>
              <span className="text-caption font-caption text-default-font">
                {booking.paymentStatus === "COLLECTED"
                  ? rejected
                    ? "Lượt đặt đã kết thúc. Kiểm tra lịch sử giao dịch để xem tình trạng hoàn tiền nếu đã thanh toán."
                    : direct
                      ? "Tiền sân đã được thanh toán bằng ví SportSync khi đặt. Bạn có thể xem giao dịch trong ví."
                      : "Khoản thanh toán đã được ghi nhận. Xem chi tiết đội để theo dõi các khoản đóng góp."
                  : "Chưa ghi nhận thanh toán cho lượt đặt này. Xem chi tiết đội hoặc liên hệ sân đối tác để biết bước tiếp theo."}
              </span>
            </div>

            {booking.matchId && (
              <Button variant="primary" className="w-full" onClick={() => navigate(`/nguoi-choi/chi-tiet-doi-cua-toi?matchId=${booking.matchId}`)}>
                Xem chi tiết đội
              </Button>
            )}

            {cancelNotice && (
              <div role="status" className="w-full rounded-lg border border-success-300 bg-success-50 px-4 py-3 text-body text-success-900">
                {cancelNotice}
              </div>
            )}
            {cancelError && (
              <div role="alert" className="w-full rounded-lg border border-error-300 bg-error-50 px-4 py-3 text-body text-error-800">
                {cancelError}
              </div>
            )}

            {booking.bookingType === "DIRECT" && booking.status === "CONFIRMED" && Date.parse(booking.startsAt) > now && (() => {
              const msBeforeStart = Date.parse(booking.startsAt) - now;
              const refundPercent = msBeforeStart >= 30 * 60 * 1000 ? 100 : 80;
              const refundAmount = Math.round((Number(booking.totalPrice) * refundPercent) / 100);
              return cancelOpen ? (
                <div className="flex w-full flex-col gap-3 rounded-lg border border-error-200 bg-error-50/60 p-4">
                  <p className="text-body-bold font-body-bold text-error-900">
                    Xác nhận hủy sân #{formatBookingCode(booking.id)}
                  </p>
                  <p className="text-caption text-default-font">
                    {refundPercent === 100
                      ? `Hủy trước giờ chơi từ 30 phút trở lên: hệ thống hoàn 100% (${moneyVnd(refundAmount)}) vào ví SportSync.`
                      : `Hủy trong vòng 30 phút trước giờ chơi: hệ thống hoàn 80% (${moneyVnd(refundAmount)}) vào ví SportSync (phí hủy trễ 20%).`}
                  </p>
                  <input
                    type="text"
                    maxLength={255}
                    value={cancelReason}
                    onChange={(event) => setCancelReason(event.target.value)}
                    placeholder="Lý do hủy (không bắt buộc, tối thiểu 3 ký tự nếu nhập)"
                    className="w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-body text-default-font"
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      disabled={cancelling}
                      onClick={() => {
                        setCancelOpen(false);
                        setCancelError("");
                      }}
                    >
                      Quay lại
                    </Button>
                    <Button
                      variant="primary"
                      disabled={cancelling}
                      onClick={async () => {
                        setCancelling(true);
                        setCancelError("");
                        setCancelNotice("");
                        try {
                          const res = await cancelPlayerDirectBooking(booking.id, cancelReason);
                          window.dispatchEvent(new Event("wallet:updated"));
                          setCancelOpen(false);
                          setCancelReason("");
                          setCancelNotice(
                            res.refundAmount > 0
                              ? `Đã hủy sân thành công và hoàn ${res.refundPercent}% (${moneyVnd(res.refundAmount)}) về ví SportSync.`
                              : "Đã hủy sân thành công.",
                          );
                          setRevision((value) => value + 1);
                        } catch (cause) {
                          setCancelError(cause instanceof Error ? cause.message : "Không thể hủy sân.");
                        } finally {
                          setCancelling(false);
                        }
                      }}
                    >
                      {cancelling ? "Đang hủy..." : `Xác nhận hủy sân (hoàn ${refundPercent}%)`}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex w-full items-center justify-between gap-3 rounded-lg border border-neutral-border bg-neutral-50 px-4 py-3 mobile:flex-col mobile:items-start">
                  <span className="text-caption text-subtext-color">
                    {refundPercent === 100
                      ? "Hủy trước 30 phút được hoàn 100% tiền sân về ví SportSync."
                      : "Còn dưới 30 phút trước giờ chơi: hủy sân được hoàn 80% tiền sân về ví SportSync."}
                  </span>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setCancelOpen(true);
                      setCancelError("");
                      setCancelNotice("");
                    }}
                  >
                    Hủy sân
                  </Button>
                </div>
              );
            })()}

            <div className="flex w-full items-center gap-3 mobile:flex-col mobile:items-stretch">
              <Button variant="secondary" onClick={() => navigate("/nguoi-choi/san-da-dat")}>Tất cả sân đã đặt</Button>
              <Button variant={rejected ? "primary" : "secondary"} onClick={() => navigate(venueUrl)}>
                {rejected ? "Chọn khung giờ khác" : "Xem sân này"}
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default BookingStatus;
