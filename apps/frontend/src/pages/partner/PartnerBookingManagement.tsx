"use client";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Button } from "@/ui/components/Button";
import { formatVnd, getOwnerVenues } from "@/lib/courts-api";
import {
  bookingPaymentMethodLabel,
  bookingPaymentStatusLabel,
  bookingStatusLabel,
  bookingTypeLabel,
  decideBooking,
  formatBookingCode,
  formatVietnamDateTime,
  formatVietnamTime,
  getBookings,
  type Booking,
} from "@/lib/matches-api";

type FilterStatus = "ALL" | "PENDING_APPROVAL" | "APPROVED" | "CANCELLED";

function formatBookingTime(booking: Booking): string {
  const start = formatVietnamDateTime(booking.startsAt);
  if (!booking.endsAt || !Number.isFinite(Date.parse(booking.endsAt))) return start;
  return `${start} – ${formatVietnamTime(booking.endsAt)}`;
}

function PartnerBookingManagement() {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [hasVenues, setHasVenues] = useState(false);
  const [filter, setFilter] = useState<FilterStatus>("ALL");
  const [search, setSearch] = useState("");
  const [date, setDate] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [loadedKey, setLoadedKey] = useState(-1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const loading = loadedKey !== reloadKey;

  useEffect(() => {
    const controller = new AbortController();
    getOwnerVenues(controller.signal).then((venues) => {
      if (!controller.signal.aborted) setHasVenues(venues.length > 0);
    }).catch(() => { /* Keep venue tools hidden when venue access cannot be confirmed. */ });
    getBookings(controller.signal, date || undefined)
      .then((list) => {
        setBookings(list);
        setError("");
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Không thể tải danh sách lượt đặt.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadedKey(reloadKey);
      });
    return () => controller.abort();
  }, [reloadKey, date]);

  const pendingCount = bookings.filter(
    (booking) => booking.bookingType === "MATCH" && booking.status === "PENDING_APPROVAL",
  ).length;
  const approvedCount = bookings.filter((booking) =>
    booking.status === "APPROVED" || booking.status === "CONFIRMED",
  ).length;
  const cancelledCount = bookings.filter((booking) =>
    ["REJECTED", "CANCELLED", "EXPIRED"].includes(booking.status),
  ).length;

  const query = search.trim().toLowerCase();
  const filtered = bookings.filter((booking) => {
    if (filter === "PENDING_APPROVAL" && booking.status !== "PENDING_APPROVAL") return false;
    if (filter === "APPROVED" && booking.status !== "APPROVED" && booking.status !== "CONFIRMED") {
      return false;
    }
    if (filter === "CANCELLED" && !["REJECTED", "CANCELLED", "EXPIRED"].includes(booking.status)) {
      return false;
    }
    if (query) {
      const haystack = [
        booking.id,
        formatBookingCode(booking.id),
        booking.venueName,
        booking.courtName,
        booking.guestName,
        booking.guestPhone,
        booking.bookerName,
        booking.bookerPhone,
        booking.bookerEmail,
        booking.note,
        booking.bookingType,
        bookingTypeLabel(booking.bookingType),
        booking.status,
        bookingStatusLabel(booking.status),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    }
    return true;
  });

  async function handleDecision(booking: Booking) {
    if (booking.bookingType !== "MATCH" || booking.status !== "PENDING_APPROVAL") {
      setError("Chỉ có thể duyệt hoặc từ chối lượt đặt đội đang chờ xác nhận.");
      return;
    }
    setBusyId(booking.id);
    setError("");
    setNotice("");
    try {
      await decideBooking(booking.id, "APPROVED");
      setNotice("Đã duyệt lượt đặt sân thành công.");
      setReloadKey((key) => key + 1);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Không thể xử lý lượt đặt.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex h-full min-h-screen w-full flex-col items-start bg-[#f2f7fd]">
      <AppHeader mode="partner" hasVenues={hasVenues} />

      <main className="mx-auto flex w-full max-w-[1280px] flex-col items-start gap-5 px-8 py-7 mobile:px-4 mobile:py-5">
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-heading-2 font-heading-2 text-default-font">Quản lý lượt đặt</h1>
            <p className="text-body font-body text-neutral-600">
              Theo dõi lượt đặt đội chờ duyệt và đặt trực tiếp chưa thu tiền.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="booking-date" className="text-caption-bold text-neutral-700">
              Lọc theo ngày
            </label>
            <input
              id="booking-date"
              type="date"
              className="rounded-md border border-neutral-300 px-3 py-2 text-body text-default-font outline-none"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
            {date && (
              <Button variant="secondary" onClick={() => setDate("")}>
                Bỏ lọc ngày
              </Button>
            )}
            <Button variant="secondary" onClick={() => setReloadKey((key) => key + 1)}>
              Làm mới
            </Button>
          </div>
        </div>

        <div className="flex w-full flex-wrap gap-2">
          <Button variant={filter === "ALL" ? "primary" : "secondary"} onClick={() => setFilter("ALL")}>
            Tất cả · {bookings.length}
          </Button>
          <Button
            variant={filter === "PENDING_APPROVAL" ? "primary" : "secondary"}
            onClick={() => setFilter("PENDING_APPROVAL")}
          >
            Chờ xác nhận · {pendingCount}
          </Button>
          <Button
            variant={filter === "APPROVED" ? "primary" : "secondary"}
            onClick={() => setFilter("APPROVED")}
          >
            Đã xác nhận · {approvedCount}
          </Button>
          <Button
            variant={filter === "CANCELLED" ? "primary" : "secondary"}
            onClick={() => setFilter("CANCELLED")}
          >
            Đã hủy / từ chối · {cancelledCount}
          </Button>
        </div>

        <div className="flex w-full items-center gap-3 rounded-lg border border-solid border-neutral-border bg-white px-4 py-3">
          <label htmlFor="booking-search" className="sr-only">
            Tìm lượt đặt
          </label>
          <input
            id="booking-search"
            className="min-w-0 grow rounded-md border border-neutral-300 px-3 py-2 text-body text-default-font outline-none"
            placeholder="Tìm theo cụm sân, sân, tên/SĐT khách, mã lượt đặt hoặc trạng thái"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            type="search"
          />
        </div>

        {notice && (
          <div
            role="status"
            className="w-full rounded-lg border border-success-300 bg-success-50 px-4 py-3 text-body-bold text-success-800"
          >
            {notice}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="flex w-full items-center justify-between gap-3 rounded-lg border border-error-300 bg-error-50 px-4 py-3 text-body-bold text-error-800"
          >
            <span>{error}</span>
            <Button variant="secondary" onClick={() => setReloadKey((key) => key + 1)}>
              Thử lại
            </Button>
          </div>
        )}

        {loading ? (
          <div className="w-full rounded-lg border border-neutral-border bg-white p-6 text-body text-neutral-600">
            Đang tải danh sách lượt đặt...
          </div>
        ) : filtered.length === 0 ? (
          <div className="w-full rounded-lg border border-neutral-border bg-white p-6 text-body text-neutral-600">
            Không có lượt đặt nào phù hợp bộ lọc.
          </div>
        ) : (
          <section className="flex w-full flex-col gap-3">
            {filtered.map((booking) => {
              const isGuest = booking.bookingType === "GUEST";
              const isDirect = booking.bookingType === "DIRECT";
              const canDecide = booking.bookingType === "MATCH" && booking.status === "PENDING_APPROVAL";
              return (
                <article
                  key={booking.id}
                  className="flex w-full flex-wrap items-start justify-between gap-4 rounded-xl border border-solid border-neutral-border bg-white px-5 py-4"
                >
                  <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-body-bold font-body-bold text-default-font">
                        {booking.venueName}
                      </span>
                      <span className="rounded bg-brand-50 px-2 py-0.5 text-caption-bold text-brand-700">
                        {bookingTypeLabel(booking.bookingType)}
                      </span>
                      <span className="rounded bg-neutral-100 px-2 py-0.5 text-caption-bold text-neutral-700">
                        {bookingStatusLabel(booking.status)}
                      </span>
                    </div>
                    <p className="text-body text-neutral-700">
                      Giờ chơi: {formatBookingTime(booking)}
                    </p>
                    {booking.courtName && (
                      <p className="text-caption text-neutral-600">Sân: {booking.courtName}</p>
                    )}
                    {isGuest && (
                      <>
                        <p className="text-caption text-neutral-700">
                          Khách: <strong>{booking.guestName || "Chưa có"}</strong> · SĐT:{" "}
                          <strong>{booking.guestPhone || "Chưa có"}</strong>
                        </p>
                        <p className="text-caption text-neutral-700">
                          Tổng tiền sân: <strong>{formatVnd(booking.totalPrice)}</strong> · Ghi nhận thủ công:{" "}
                          <strong>{bookingPaymentMethodLabel(booking.paymentMethod)}</strong> ·{" "}
                          <strong>{bookingPaymentStatusLabel(booking.paymentStatus)}</strong>
                        </p>
                        {booking.note && (
                          <p className="break-words text-caption text-neutral-600">Ghi chú: {booking.note}</p>
                        )}
                      </>
                    )}
                    {isDirect && (
                      <>
                        <p className="text-caption text-neutral-700">
                          Người đặt:{" "}
                          <strong>{booking.bookerName || booking.bookerEmail || "Người chơi"}</strong>
                          {booking.bookerPhone ? (
                            <>
                              {" "}
                              · SĐT: <strong>{booking.bookerPhone}</strong>
                            </>
                          ) : null}
                          {booking.bookerEmail && booking.bookerName ? (
                            <>
                              {" "}
                              · {booking.bookerEmail}
                            </>
                          ) : null}
                        </p>
                        <p className="text-caption text-neutral-700">
                          Giá trị đặt sân: <strong>{formatVnd(booking.totalPrice)}</strong> · Thanh toán:{" "}
                          <strong>{bookingPaymentMethodLabel(booking.paymentMethod)}</strong> ·{" "}
                          <strong>{bookingPaymentStatusLabel(booking.paymentStatus)}</strong>
                        </p>
                        {booking.note && (
                          <p className="break-words text-caption text-neutral-600">Ghi chú: {booking.note}</p>
                        )}
                      </>
                    )}
                    {!isGuest && !isDirect && (booking.bookerName || booking.bookerPhone || booking.bookerEmail) && (
                      <p className="text-caption text-neutral-700">
                        Chủ đội đặt sân:{" "}
                        <strong>{booking.bookerName || booking.bookerEmail || "Người chơi"}</strong>
                        {booking.bookerPhone ? (
                          <>
                            {" "}
                            · SĐT: <strong>{booking.bookerPhone}</strong>
                          </>
                        ) : null}
                      </p>
                    )}
                    <p className="text-caption text-neutral-600">
                      Mã đặt sân: <strong title={booking.id} className="text-default-font">{formatBookingCode(booking.id)}</strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {canDecide && (
                      <>
                        <Button
                          disabled={busyId === booking.id}
                          onClick={() => handleDecision(booking)}
                        >
                          Duyệt
                        </Button>
                        <Button
                          variant="secondary"
                          disabled={busyId === booking.id}
                          onClick={() => navigate(`/doi-tac/chi-tiet-luot-dat?bookingId=${encodeURIComponent(booking.id)}`)}
                        >
                          Từ chối (nhập lý do)
                        </Button>
                      </>
                    )}
                    <Button
                      variant="secondary"
                      onClick={() => navigate(`/doi-tac/chi-tiet-luot-dat?bookingId=${encodeURIComponent(booking.id)}`)}
                    >
                      Chi tiết
                    </Button>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>
    </div>
  );
}

export default PartnerBookingManagement;
