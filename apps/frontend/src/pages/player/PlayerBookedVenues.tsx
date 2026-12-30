"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";
import {
  bookingPaymentMethodLabel,
  bookingPaymentStatusLabel,
  bookingStatusLabel,
  bookingTypeLabel,
  cancelPlayerDirectBooking,
  formatBookingCode,
  formatVietnamDateTime,
  formatVietnamTime,
} from "@/lib/matches-api";
import { getPlayerBookings, type PlayerBooking } from "@/lib/player-api";
import { moneyVnd, PlayerEmpty, PlayerError, PlayerLoading } from "./PlayerStates";

type Tab = "upcoming" | "history";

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

function isActiveStatus(status: string): boolean {
  return ["PENDING_APPROVAL", "APPROVED", "CONFIRMED"].includes(status.toUpperCase());
}

function PlayerBookedVenues() {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<PlayerBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("upcoming");
  const [revision, setRevision] = useState(0);
  const [now, setNow] = useState(0);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState("");
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    getPlayerBookings(null, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setBookings(result);
          setNow(Date.now());
          setError("");
        }
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Không thể tải danh sách sân đã đặt.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [revision]);

  const retry = useCallback(() => { setLoading(true); setError(""); setRevision((value) => value + 1); }, []);

  const { upcoming, history } = useMemo(() => {
    const up: PlayerBooking[] = [];
    const past: PlayerBooking[] = [];
    for (const item of bookings) {
      const startsAt = new Date(item.startsAt).getTime();
      if (isActiveStatus(item.status) && startsAt >= now) up.push(item);
      else past.push(item);
    }
    up.sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
    past.sort((a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime());
    return { upcoming: up, history: past };
  }, [bookings, now]);

  const visible = tab === "upcoming" ? upcoming : history;

  return (
    <div className="flex min-h-full w-full flex-col items-start gap-2 bg-neutral-50">
      <AppHeader mode="player" />
      <main className="mx-auto flex w-full max-w-[1120px] flex-col items-start gap-6 px-8 py-8 mobile:px-4 mobile:py-5">
        <div className="flex w-full items-start justify-between gap-4 mobile:flex-col">
          <div className="flex flex-col items-start gap-1.5">
            <span className="cursor-pointer text-caption font-caption text-subtext-color" onClick={() => navigate("/nguoi-choi/tong-quan")}>
              Người chơi / Sân đã đặt
            </span>
            <h1 className="text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2">
              Sân đã đặt &amp; chuẩn bị đá
            </h1>
            <p className="text-body font-body text-subtext-color">
              Theo dõi các sân bạn đã đặt, khung giờ sắp đá, thanh toán và lịch sử đặt sân.
            </p>
          </div>
          <Button variant="primary" onClick={() => navigate("/chi-tiet-san")}>Đặt sân mới</Button>
        </div>

        {loading && <PlayerLoading />}
        {!loading && error && <PlayerError message={error} onRetry={retry} />}
        {!loading && !error && (
          <>
            <div className="flex w-full flex-wrap items-center gap-2">
              {([
                ["upcoming", "Sắp đá", upcoming.length],
                ["history", "Lịch sử", history.length],
              ] as [Tab, string, number][]).map(([key, label, count]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={`flex cursor-pointer items-center rounded-full px-3.5 py-1.5 ${tab === key ? "bg-brand-600" : "border border-solid border-neutral-border bg-white hover:bg-neutral-50"}`}
                >
                  <span className={`text-caption-bold font-caption-bold ${tab === key ? "text-white" : "text-default-font"}`}>
                    {label} · {count}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex w-full flex-col items-start gap-3">
              {actionNotice && (
                <div role="status" className="w-full rounded-xl border border-success-300 bg-success-50 px-4 py-3 text-body text-success-900">
                  {actionNotice}
                </div>
              )}
              {actionError && (
                <div role="alert" className="w-full rounded-xl border border-error-300 bg-error-50 px-4 py-3 text-body text-error-800">
                  {actionError}
                </div>
              )}
              {visible.length === 0 && (
                <PlayerEmpty>
                  {tab === "upcoming"
                    ? "Bạn chưa có lượt đặt sân nào sắp đá. "
                    : "Bạn chưa có lịch sử đặt sân. "}
                  <span className="cursor-pointer font-semibold text-brand-700" onClick={() => navigate("/chi-tiet-san")}>
                    Xem các sân đối tác
                  </span>
                </PlayerEmpty>
              )}
              {visible.map((booking) => {
                const status = booking.status.toUpperCase();
                const active = isActiveStatus(status);
                return (
                  <div
                    key={booking.id}
                    className="flex w-full items-center justify-between gap-4 rounded-2xl border border-solid border-neutral-border bg-white px-5 py-4 shadow-sm mobile:flex-col mobile:items-start"
                  >
                    <div className="flex min-w-0 items-start gap-4">
                      <div className={`flex w-16 flex-none flex-col items-center rounded-md py-2 ${active ? "bg-brand-50" : "bg-neutral-100"}`}>
                        <span className={`text-caption-bold font-caption-bold ${active ? "text-brand-700" : "text-subtext-color"}`}>
                          {formatVietnamTime(booking.startsAt)}
                        </span>
                        <span className={`text-caption font-caption ${active ? "text-brand-700" : "text-subtext-color"}`}>
                          {new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(booking.startsAt))}
                        </span>
                      </div>
                      <div className="flex min-w-0 flex-col items-start gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={statusBadge(booking.status)}>{bookingStatusLabel(booking.status)}</Badge>
                          {booking.paymentStatus === "COLLECTED" && <Badge variant="success">Đã thanh toán</Badge>}
                          <Badge variant="neutral">{bookingTypeLabel(booking.bookingType)}</Badge>
                        </div>
                        <span className="text-heading-3 font-heading-3 text-default-font">
                          {booking.sportName} · {booking.venueName}
                        </span>
                        <span className="text-caption font-caption text-subtext-color">
                          {formatVietnamDateTime(booking.startsAt)} · {formatVietnamTime(booking.startsAt)} – {formatVietnamTime(booking.endsAt)}
                        </span>
                        <span className="text-caption font-caption text-subtext-color">
                          {booking.courtName} · {booking.areaName}, {booking.city}
                        </span>
                        <span className="text-caption font-caption text-subtext-color">
                          Mã đặt sân: <strong title={booking.id} className="text-default-font">{formatBookingCode(booking.id)}</strong> · Giá thuê {moneyVnd(booking.totalPrice)} · {bookingPaymentMethodLabel(booking.paymentMethod)} · {bookingPaymentStatusLabel(booking.paymentStatus)}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-none items-center gap-2 mobile:w-full mobile:flex-col mobile:items-stretch">
                      <Button
                        variant="secondary"
                        onClick={() => navigate(`/nguoi-choi/trang-thai-dat-san?bookingId=${encodeURIComponent(booking.id)}`)}
                      >
                        Xem chi tiết
                      </Button>
                      {booking.bookingType === "DIRECT" && status === "CONFIRMED" && Date.parse(booking.startsAt) > now && (
                        <Button
                          variant="secondary"
                          disabled={cancellingId === booking.id}
                          onClick={async () => {
                            const msBeforeStart = Date.parse(booking.startsAt) - Date.now();
                            const pct = msBeforeStart >= 30 * 60 * 1000 ? 100 : 80;
                            const est = Math.round((Number(booking.totalPrice) * pct) / 100);
                            const ok = window.confirm(
                              `Xác nhận hủy sân #${formatBookingCode(booking.id)} (${booking.venueName} - ${booking.courtName})?\n` +
                                (pct === 100
                                  ? `Hủy trước 30 phút: hoàn 100% (${moneyVnd(est)}) về ví SportSync.`
                                  : `Hủy trong vòng 30 phút trước giờ chơi: hoàn 80% (${moneyVnd(est)}) về ví SportSync.`),
                            );
                            if (!ok) return;
                            setCancellingId(booking.id);
                            setActionError("");
                            setActionNotice("");
                            try {
                              const res = await cancelPlayerDirectBooking(booking.id);
                              window.dispatchEvent(new Event("wallet:updated"));
                              setActionNotice(
                                res.refundAmount > 0
                                  ? `Đã hủy sân #${formatBookingCode(booking.id)} và hoàn ${res.refundPercent}% (${moneyVnd(res.refundAmount)}) về ví SportSync.`
                                  : `Đã hủy sân #${formatBookingCode(booking.id)}.`,
                              );
                              setRevision((value) => value + 1);
                            } catch (cause) {
                              setActionError(cause instanceof Error ? cause.message : "Không thể hủy sân.");
                            } finally {
                              setCancellingId(null);
                            }
                          }}
                        >
                          {cancellingId === booking.id ? "Đang hủy..." : "Hủy sân"}
                        </Button>
                      )}
                      {active && (
                        <Button
                          variant="primary"
                          onClick={() => navigate(`/chi-tiet-san?id=${encodeURIComponent(booking.venueId)}&date=${booking.startsAt.slice(0, 10)}`)}
                        >
                          Đặt tiếp sân này
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default PlayerBookedVenues;
