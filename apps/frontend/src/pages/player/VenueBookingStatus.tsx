"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";
import { formatVietnamDateTime, formatVietnamTime, validUuid } from "@/lib/matches-api";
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
  const [selectedId, setSelectedId] = useState<string | null>(queryBookingId);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getPlayerBookings(null, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setBookings(result);
        setSelectedId((current) => {
          if (current && result.some((item) => item.id === current)) return current;
          return result[0]?.id ?? null;
        });
        setError("");
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Không thể tải trạng thái đặt sân.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [revision]);

  const retry = useCallback(() => { setLoading(true); setError(""); setRevision((value) => value + 1); }, []);

  const booking = useMemo(() => bookings.find((item) => item.id === selectedId) ?? null, [bookings, selectedId]);
  const status = (booking?.status ?? "").toUpperCase();
  const pending = status === "PENDING_APPROVAL";
  const confirmed = status === "APPROVED" || status === "CONFIRMED";
  const rejected = ["REJECTED", "CANCELLED", "EXPIRED"].includes(status);

  let headline = "Yêu cầu đặt sân";
  let description = "";
  if (booking) {
    if (pending) {
      headline = "Đang chờ sân xác nhận";
      description = `Yêu cầu đã được gửi tới ${booking.venueName} (${booking.areaName}, ${booking.city}). Khung giờ chỉ được giữ cho bạn khi sân xác nhận.`;
    } else if (confirmed) {
      headline = "Sân đã xác nhận";
      description = `Khung giờ đã được giữ cho bạn tại ${booking.venueName} (${booking.areaName}, ${booking.city}).`;
    } else if (rejected) {
      headline = status === "REJECTED" ? "Sân từ chối yêu cầu" : "Yêu cầu đã hủy";
      description = `Yêu cầu đặt sân tại ${booking.venueName} không còn hiệu lực. Bạn chưa bị trừ tiền qua hệ thống.`;
    }
  }

  return (
    <div className="flex min-h-full w-full flex-col items-start bg-neutral-50">
      <AppHeader mode="player" />
      <div className="flex w-full flex-col items-center gap-6 px-12 py-10 mobile:px-4 mobile:py-6">
        <div className="flex w-full max-w-[768px] flex-col items-start gap-2">
          <span className="text-caption font-caption text-subtext-color">
            Sân đối tác / {booking?.venueName ?? "Đặt sân"} / Trạng thái yêu cầu
          </span>
          <span className="text-heading-1 font-heading-1 text-default-font">Yêu cầu đặt sân</span>
        </div>

        {loading && <div className="w-full max-w-[768px]"><PlayerLoading /></div>}
        {!loading && error && <div className="w-full max-w-[768px]"><PlayerError message={error} onRetry={retry} /></div>}
        {!loading && !error && bookings.length === 0 && (
          <div className="w-full max-w-[768px]">
            <PlayerEmpty>
              Bạn chưa có yêu cầu đặt sân nào.{" "}
              <span className="cursor-pointer font-semibold text-brand-700" onClick={() => navigate("/chi-tiet-san")}>Xem các sân đối tác</span>
            </PlayerEmpty>
          </div>
        )}

        {!loading && !error && bookings.length > 1 && (
          <div className="flex w-full max-w-[768px] flex-wrap items-center gap-2">
            <span className="text-caption font-caption text-subtext-color">Chọn yêu cầu:</span>
            {bookings.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`rounded-full px-3 py-1 text-caption ${selectedId === item.id ? "bg-brand-600 font-caption-bold text-white" : "border border-solid border-neutral-border bg-white text-default-font"}`}
              >
                {item.venueName} · {formatVietnamDateTime(item.startsAt)}
              </button>
            ))}
          </div>
        )}

        {booking && (
          <div className="flex w-full max-w-[768px] flex-col items-start gap-6 rounded-xl border border-solid border-neutral-border bg-default-background px-8 py-8 shadow-md mobile:px-4 mobile:py-6">
            <div className="flex w-full items-start justify-between gap-4 mobile:flex-col">
              <div className="flex flex-col items-start gap-2">
                <Badge variant={statusBadge(booking.status)}>{bookingStatusLabel(booking.status)}</Badge>
                <span className="text-heading-2 font-heading-2 text-default-font">{headline}</span>
                <span className="text-body font-body text-subtext-color">{description}</span>
              </div>
              <div className="flex flex-none flex-col items-end gap-0.5 mobile:items-start">
                <span className="text-caption font-caption text-subtext-color">Mã yêu cầu</span>
                <span className="break-all text-body-bold font-body-bold text-default-font">{booking.id.slice(0, 8).toUpperCase()}</span>
              </div>
            </div>

            <div className="flex w-full items-start gap-2 mobile:flex-col mobile:gap-3">
              <div className="flex grow shrink-0 basis-0 items-center gap-2">
                <div className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-success-600">
                  <svg className="text-caption font-caption text-white" width="1em" height="1em" viewBox="0 0 24 24">
                    <path d="M9.5 16.2 5.3 12l-1.4 1.4L9.5 19l11-11-1.4-1.4z" fill="currentColor" fillOpacity="1" />
                  </svg>
                </div>
                <div className="flex flex-col items-start">
                  <span className="text-caption-bold font-caption-bold text-default-font">Đã gửi yêu cầu</span>
                  <span className="text-caption font-caption text-subtext-color">{formatVietnamTime(booking.createdAt)}</span>
                </div>
              </div>
              <div className="flex grow shrink-0 basis-0 items-center gap-2">
                <div className={`flex h-7 w-7 flex-none items-center justify-center rounded-full border-2 border-solid ${confirmed ? "border-success-600 bg-success-50" : rejected ? "border-error-500 bg-error-50" : "border-warning-500 bg-warning-50"}`}>
                  <div className={`flex h-2.5 w-2.5 flex-none items-start rounded-full ${confirmed ? "bg-success-600" : rejected ? "bg-error-500" : "bg-warning-500"}`} />
                </div>
                <div className="flex flex-col items-start">
                  <span className="text-caption-bold font-caption-bold text-default-font">Sân đang xác nhận</span>
                  <span className="text-caption font-caption text-subtext-color">{pending ? "Đang chờ phản hồi" : "Đã có phản hồi"}</span>
                </div>
              </div>
              <div className="flex grow shrink-0 basis-0 items-center gap-2">
                <div className={`flex h-7 w-7 flex-none items-center justify-center rounded-full border border-solid ${confirmed ? "border-success-600 bg-success-600" : rejected ? "border-error-500 bg-error-500" : "border-neutral-300 bg-default-background"}`}>
                  <span className={`text-caption-bold font-caption-bold ${confirmed || rejected ? "text-white" : "text-subtext-color"}`}>3</span>
                </div>
                <div className="flex flex-col items-start">
                  <span className={`text-caption-bold font-caption-bold ${confirmed || rejected ? "text-default-font" : "text-subtext-color"}`}>Đã xác nhận / Bị từ chối</span>
                  <span className="text-caption font-caption text-subtext-color">{confirmed ? bookingStatusLabel(booking.status) : rejected ? bookingStatusLabel(booking.status) : "Kết quả từ sân"}</span>
                </div>
              </div>
            </div>

            <div className="flex w-full flex-col items-start gap-3 rounded-lg bg-neutral-50 px-5 py-4">
              <div className="flex w-full items-center justify-between gap-4">
                <span className="whitespace-nowrap text-body font-body text-subtext-color">Sân</span>
                <span className="text-right text-body-bold font-body-bold text-default-font">
                  {booking.venueName} · {booking.courtName}
                </span>
              </div>
              <div className="flex w-full items-center justify-between gap-4">
                <span className="whitespace-nowrap text-body font-body text-subtext-color">Thời gian</span>
                <span className="text-right text-body-bold font-body-bold text-default-font">
                  {formatVietnamDateTime(booking.startsAt)} · {formatVietnamTime(booking.startsAt)} – {formatVietnamTime(booking.endsAt)}
                </span>
              </div>
              <div className="flex w-full items-center justify-between gap-4">
                <span className="whitespace-nowrap text-body font-body text-subtext-color">Giá thuê</span>
                <span className="text-body-bold font-body-bold text-default-font">{moneyVnd(booking.totalPrice)}</span>
              </div>
              <div className="flex w-full items-center justify-between gap-4">
                <span className="whitespace-nowrap text-body font-body text-subtext-color">Loại đặt</span>
                <span className="text-body-bold font-body-bold text-default-font">{bookingTypeLabel(booking.bookingType)}</span>
              </div>
              <div className="flex w-full items-center justify-between gap-4">
                <span className="whitespace-nowrap text-body font-body text-subtext-color">Thanh toán</span>
                <span className="text-body-bold font-body-bold text-default-font">
                  {bookingPaymentMethodLabel(booking.paymentMethod)} · {bookingPaymentStatusLabel(booking.paymentStatus)}
                </span>
              </div>
              <div className="flex w-full items-center justify-between gap-4">
                <span className="whitespace-nowrap text-body font-body text-subtext-color">Tiền cọc</span>
                <span className="text-body-bold font-body-bold text-default-font">{moneyVnd(booking.depositAmount)}</span>
              </div>
            </div>

            <div className="flex w-full items-start gap-3 rounded-lg border border-solid border-neutral-border px-4 py-3">
              <svg className="text-body font-body text-brand-600" width="1em" height="1em" viewBox="0 0 24 24">
                <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20m1 15h-2v-6h2zm0-8h-2V7h2z" fill="currentColor" fillOpacity="1" />
              </svg>
              <span className="grow shrink-0 basis-0 text-caption font-caption text-subtext-color">
                {booking.paymentStatus === "COLLECTED"
                  ? "Sân đối tác đã ghi nhận thanh toán cho yêu cầu này."
                  : "Chưa có khoản thanh toán nào được phối hợp qua hệ thống. Việc thanh toán tiền sân thực hiện theo quy định của sân đối tác sau khi sân xác nhận."}
              </span>
            </div>

            {booking.matchId && (
              <Button variant="primary" className="w-full" onClick={() => navigate(`/nguoi-choi/chi-tiet-doi-cua-toi?matchId=${booking.matchId}`)}>
                Xem đội đã tạo từ lượt đặt này
              </Button>
            )}

            <div className="flex w-full items-center gap-3 mobile:flex-col mobile:items-stretch">
              <Button variant="secondary" onClick={() => navigate("/nguoi-choi/san-da-dat")}>Sân đã đặt &amp; chuẩn bị đá</Button>
              <Button variant="secondary" onClick={() => navigate("/chi-tiet-san")}>Về trang chi tiết sân</Button>
              {rejected && (
                <Button variant="primary" onClick={() => navigate("/dat-san-chon-khung-gio")}>Chọn khung giờ khác</Button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default BookingStatus;
