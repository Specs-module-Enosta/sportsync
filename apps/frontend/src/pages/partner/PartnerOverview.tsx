"use client";

import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Button } from "@/ui/components/Button";
import {
  ensureOwnerWeekSlots,
  formatVnd,
  formatVietnamTimeRange,
  getOwnerCourts,
  getOwnerVenues,
  todayVietnamDate,
  updateVenueStatus,
  vietnamDatePart,
  type OwnerCourt,
  type OwnerVenue,
} from "@/lib/courts-api";
import { formatVietnamDateTime, getBookings, type Booking } from "@/lib/matches-api";

function PartnerOverview() {
  const navigate = useNavigate();
  const [venues, setVenues] = useState<OwnerVenue[]>([]);
  const [courts, setCourts] = useState<OwnerCourt[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [selectedVenueId, setSelectedVenueId] = useState("");
  const [date, setDate] = useState(todayVietnamDate());
  const [reloadKey, setReloadKey] = useState(0);
  const [loadedKey, setLoadedKey] = useState(-1);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirmingClose, setConfirmingClose] = useState(false);
  const [togglingVenueStatus, setTogglingVenueStatus] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const loading = loadedKey !== reloadKey;
  const ensuredRef = useRef(false);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      getOwnerVenues(controller.signal),
      getOwnerCourts(controller.signal, { from: date, to: date }),
      getBookings(controller.signal, date),
    ])
      .then(([venueList, courtList, bookingList]) => {
        setVenues(venueList);
        setCourts(courtList);
        setBookings(bookingList);
        setError("");
        if (!selectedVenueId && venueList[0]) {
          setSelectedVenueId(venueList[0].id);
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Không thể tải dữ liệu tổng quan.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadedKey(reloadKey);
      });
    if (!ensuredRef.current) {
      void ensureOwnerWeekSlots(controller.signal)
        .then(() => {
          ensuredRef.current = true;
          return getOwnerCourts(controller.signal, { from: date, to: date });
        })
        .then((courtList) => {
          if (!controller.signal.aborted) setCourts(courtList);
        })
        .catch(() => undefined);
    }
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadKey, date]);

  const selectedVenue = venues.find((v) => v.id === selectedVenueId) ?? venues[0] ?? null;

  async function handleToggleVenueStatus(nextStatus: "ACTIVE" | "CLOSED") {
    if (!selectedVenue) return;
    setError("");
    setNotice("");
    setTogglingVenueStatus(true);
    try {
      const updated = await updateVenueStatus(selectedVenue.id, nextStatus);
      setVenues((prev) => prev.map((v) => (v.id === updated.id ? { ...v, status: updated.status } : v)));
      setConfirmingClose(false);
      setNotice(
        nextStatus === "CLOSED"
          ? `Đã tạm đóng cụm sân "${updated.name}". Người chơi sẽ không thấy cụm sân cho đến khi bạn mở lại.`
          : `Đã mở lại cụm sân "${updated.name}". Cụm sân đã sẵn sàng nhận đặt sân.`,
      );
      setReloadKey((k) => k + 1);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : nextStatus === "CLOSED"
            ? "Không thể tạm đóng cụm sân."
            : "Không thể mở lại cụm sân.",
      );
    } finally {
      setTogglingVenueStatus(false);
    }
  }
  const venueCourts = selectedVenue
    ? courts.filter((c) => c.venue.id === selectedVenue.id)
    : courts;

  const daySlots = venueCourts.flatMap((court) =>
    court.slots
      .filter((s) => {
        if (vietnamDatePart(s.startsAt) !== date) return false;
        const cutoffMs = s.availability === "BOOKED" ? Date.parse(s.endsAt) : Date.parse(s.startsAt);
        return !Number.isFinite(cutoffMs) || cutoffMs > now;
      })
      .map((s) => ({ ...s, courtName: court.name, sportName: court.sport.name })),
  );
  const availableSlotsCount = daySlots.filter((s) => s.availability === "AVAILABLE").length;
  const bookedSlotsCount = daySlots.filter((s) => s.availability === "BOOKED").length;
  const lockedSlotsCount = daySlots.filter((s) => s.availability === "LOCKED").length;
  const estimatedDayRevenue = daySlots
    .filter((s) => s.availability === "BOOKED")
    .reduce((sum, s) => sum + Number(s.price || 0), 0);

  const venueBookings = selectedVenue
    ? bookings.filter((b) => b.venueId === selectedVenue.id)
    : bookings;
  const pendingBookings = venueBookings.filter((b) => b.status === "PENDING_APPROVAL");

  return (
    <div className="flex h-full min-h-screen w-full flex-col items-start bg-[#f2f7fd]">
      <AppHeader mode="partner" hasVenues={venues.length > 0} />
      <div className="flex w-full items-center justify-end gap-3 bg-white px-8 py-3 mobile:flex-wrap mobile:justify-start mobile:px-4">
        <select
          aria-label="Chọn cụm sân"
          className="h-10 rounded-lg border border-solid border-neutral-border bg-white px-3 text-body-bold font-body-bold text-default-font"
          value={selectedVenue?.id ?? ""}
          onChange={(e) => {
            setSelectedVenueId(e.target.value);
            setConfirmingClose(false);
            setNotice("");
          }}
          disabled={venues.length === 0}
        >
          {venues.length > 0 ? (
            venues.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))
          ) : (
            <option value="">Chưa có cụm sân</option>
          )}
        </select>
        <input
          aria-label="Chọn ngày"
          type="date"
          className="h-10 rounded-lg border border-[#dce6f2] bg-white px-3 text-body text-[#5b6b82]"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        {selectedVenue?.status === "ACTIVE" && (
          <Button
            variant="secondary"
            disabled={togglingVenueStatus}
            onClick={() => {
              setNotice("");
              setError("");
              setConfirmingClose((prev) => !prev);
            }}
          >
            Đóng sân
          </Button>
        )}
        {selectedVenue?.status === "CLOSED" && (
          <Button
            variant="secondary"
            disabled={togglingVenueStatus}
            onClick={() => void handleToggleVenueStatus("ACTIVE")}
          >
            {togglingVenueStatus ? "Đang mở..." : "Mở lại sân"}
          </Button>
        )}
        {venues.length > 0 && (
          <Button variant="secondary" onClick={() => navigate("/doi-tac/san-bang-gia")}>
            Sân &amp; bảng giá
          </Button>
        )}
      </div>

      <main className="mx-auto flex w-full max-w-[1280px] flex-col items-start gap-5 px-8 py-7 mobile:px-4 mobile:py-5">
        <div className="flex w-full flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-heading-2 font-heading-2 text-[#0e1b2e]">
                {selectedVenue ? selectedVenue.name : "Tổng quan chủ sân"}
              </h1>
              {selectedVenue && (
                <span
                  className={
                    selectedVenue.status === "ACTIVE"
                      ? "rounded-full bg-success-100 px-2.5 py-0.5 text-caption-bold text-success-800"
                      : selectedVenue.status === "CLOSED"
                        ? "rounded-full bg-neutral-200 px-2.5 py-0.5 text-caption-bold text-neutral-800"
                        : "rounded-full bg-warning-100 px-2.5 py-0.5 text-caption-bold text-warning-900"
                  }
                >
                  {selectedVenue.status === "ACTIVE"
                    ? "Đang mở"
                    : selectedVenue.status === "CLOSED"
                      ? "Đang tạm đóng"
                      : selectedVenue.status === "PENDING_REVIEW"
                        ? "Chờ duyệt"
                        : "Tạm ngưng"}
                </span>
              )}
            </div>
            <p className="text-body font-body text-[#5b6b82]">
              Ngày {date}
              {selectedVenue ? ` · ${selectedVenue.address}` : ""}
            </p>
          </div>
          <Button onClick={() => navigate("/doi-tac/thong-tin-cum-san?create=1")}>
            + Thêm cụm sân
          </Button>
        </div>

        {notice && (
          <div
            role="status"
            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-success-300 bg-success-50 p-4 text-body text-success-900"
          >
            <span>{notice}</span>
            <Button variant="secondary" onClick={() => setNotice("")}>
              Đóng
            </Button>
          </div>
        )}

        {confirmingClose && selectedVenue?.status === "ACTIVE" && (
          <div
            role="alertdialog"
            aria-label="Xác nhận tạm đóng cụm sân"
            className="flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border border-error-300 bg-error-50 p-4 text-body text-error-900"
          >
            <span>
              Xác nhận tạm đóng cụm sân <strong>{selectedVenue.name}</strong>? Cụm sân sẽ tạm ẩn khỏi
              trang đặt sân của người chơi (các lượt đã đặt trước vẫn giữ nguyên) và bạn có thể mở lại bất cứ lúc nào.
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                disabled={togglingVenueStatus}
                onClick={() => setConfirmingClose(false)}
              >
                Hủy
              </Button>
              <Button
                disabled={togglingVenueStatus}
                onClick={() => void handleToggleVenueStatus("CLOSED")}
              >
                {togglingVenueStatus ? "Đang đóng sân..." : "Xác nhận đóng sân"}
              </Button>
            </div>
          </div>
        )}

        {!loading && !error && venues.length === 0 && (
          <div
            role="status"
            className="flex w-full flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#bfdbfe] bg-[#eff6ff] p-5"
          >
            <div>
              <p className="text-body-bold font-body-bold text-[#0e1b2e]">
                Bạn chưa đăng ký cụm sân nào
              </p>
              <p className="mt-1 text-body text-[#475467]">
                Hãy tạo cụm sân đầu tiên, chọn môn thể thao và khai báo lịch trống để bắt đầu nhận đặt sân.
              </p>
            </div>
            <Button onClick={() => navigate("/doi-tac/thong-tin-cum-san?create=1")}>
              + Tạo cụm sân ngay
            </Button>
          </div>
        )}

        {selectedVenue && selectedVenue.status === "CLOSED" && (
          <div
            role="status"
            className="flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border border-warning-300 bg-warning-50 p-4 text-body text-warning-900"
          >
            <span>
              Cụm sân <strong>{selectedVenue.name}</strong> đang ở trạng thái{" "}
              <strong>Đang tạm đóng</strong>. Người chơi chưa thể thấy hoặc đặt sân cho đến khi bạn mở lại.
            </span>
            <Button
              disabled={togglingVenueStatus}
              onClick={() => void handleToggleVenueStatus("ACTIVE")}
            >
              {togglingVenueStatus ? "Đang mở lại..." : "Mở lại sân ngay"}
            </Button>
          </div>
        )}

        {selectedVenue && selectedVenue.status !== "ACTIVE" && selectedVenue.status !== "CLOSED" && (
          <div
            role="status"
            className="flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border border-warning-300 bg-warning-50 p-4 text-body text-warning-900"
          >
            <span>
              Cụm sân <strong>{selectedVenue.name}</strong> đang ở trạng thái{" "}
              <strong>
                {selectedVenue.status === "PENDING_REVIEW" ? "Chờ quản trị viên duyệt" : "Tạm ngưng / Bị từ chối"}
              </strong>
              . Người chơi chưa thể thấy hoặc đặt sân cho đến khi cụm sân được duyệt.
            </span>
            <Button variant="secondary" onClick={() => navigate("/doi-tac/thong-tin-cum-san")}>
              Kiểm tra hồ sơ cụm sân
            </Button>
          </div>
        )}

        {error && (
          <div className="flex w-full items-center justify-between rounded-2xl border border-error-300 bg-error-50 p-4">
            <span className="text-body-bold text-error-800">{error}</span>
            <Button variant="secondary" onClick={() => setReloadKey((k) => k + 1)}>
              Thử lại
            </Button>
          </div>
        )}

        {loading ? (
          <div className="w-full rounded-2xl border border-[#dce6f2] bg-white p-6 text-body text-[#5b6b82]">
            Đang tải dữ liệu tổng quan từ cơ sở dữ liệu...
          </div>
        ) : venues.length > 0 ? (
          <>
            <section className="grid w-full grid-cols-4 items-stretch gap-4 mobile:grid-cols-2">
              <button type="button"
                className="flex cursor-pointer flex-col gap-2 rounded-2xl border border-[#dce6f2] bg-white p-4 text-left shadow-sm focus-visible:outline-2 focus-visible:outline-brand-600"
                onClick={() => navigate("/doi-tac/quan-ly-luot-dat")}
              >
                <span className="text-body text-[#5b6b82]">Lượt chờ duyệt</span>
                <span className="text-heading-3 font-heading-3 text-[#0e1b2e]">
                  {pendingBookings.length}
                </span>
                <span className="text-caption-bold text-[#1f5eff]">
                  Tổng {venueBookings.length} lượt đặt
                </span>
              </button>

              <button type="button"
                className="flex cursor-pointer flex-col gap-2 rounded-2xl border border-[#dce6f2] bg-white p-4 text-left shadow-sm focus-visible:outline-2 focus-visible:outline-brand-600"
                onClick={() => navigate("/doi-tac/lich-trong-bao-tri")}
              >
                <span className="text-body text-[#5b6b82]">Slot trống ngày {date}</span>
                <span className="text-heading-3 font-heading-3 text-[#0e1b2e]">
                  {availableSlotsCount} / {daySlots.length}
                </span>
                <span className="text-caption-bold text-success-800">
                  {bookedSlotsCount} slot đã đặt · {lockedSlotsCount} đã khóa
                </span>
              </button>

              <button type="button"
                className="flex cursor-pointer flex-col gap-2 rounded-2xl border border-[#dce6f2] bg-white p-4 text-left shadow-sm focus-visible:outline-2 focus-visible:outline-brand-600"
                onClick={() => navigate("/doi-tac/san-bang-gia")}
              >
                <span className="text-body text-[#5b6b82]">Số sân con</span>
                <span className="text-heading-3 font-heading-3 text-[#0e1b2e]">
                  {venueCourts.length}
                </span>
                <span className="text-caption text-[#5b6b82]">
                  {venueCourts.filter((c) => c.status === "ACTIVE").length} đang hoạt động
                </span>
              </button>

              <article className="flex flex-col gap-2 rounded-2xl border border-[#dce6f2] bg-white p-4 shadow-sm">
                <span className="text-body text-[#5b6b82]">Giá trị slot đã đặt ({date})</span>
                <span className="text-heading-3 font-heading-3 text-[#0e1b2e]">
                  {formatVnd(estimatedDayRevenue)}
                </span>
                <span className="text-caption text-[#5b6b82]">Theo giá niêm yết slot</span>
              </article>
            </section>

            <section className="grid w-full grid-cols-2 items-start gap-5 mobile:grid-cols-1">
              <div className="flex flex-col gap-3 rounded-2xl border border-[#dce6f2] bg-white p-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-heading-3 font-heading-3 text-[#0e1b2e]">
                    Lịch sân ngày {date}
                  </h2>
                  <Button variant="secondary" onClick={() => navigate("/doi-tac/lich-trong-bao-tri")}>
                    Thiết lập khung giờ
                  </Button>
                </div>
                {daySlots.length === 0 ? (
                  <p className="text-body text-[#5b6b82]">
                    Chưa có khung giờ nào được mở cho ngày {date}.
                  </p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {daySlots.slice(0, 12).map((slot) => (
                      <div
                        key={slot.id}
                        className="flex items-center justify-between rounded-lg border border-neutral-border px-4 py-2.5"
                      >
                        <div>
                          <p className="text-body-bold text-default-font">
                            {slot.courtName} · {formatVietnamTimeRange(slot.startsAt, slot.endsAt)}
                          </p>
                          <p className="text-caption text-neutral-600">{slot.sportName}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-body-bold text-default-font">{formatVnd(slot.price)}</p>
                          <p className="text-caption text-neutral-600">
                            {slot.availability === "BOOKED"
                              ? "Đã đặt"
                              : slot.availability === "LOCKED"
                                ? "Đã khóa"
                                : "Trống"}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-3 rounded-2xl border border-[#dce6f2] bg-white p-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-heading-3 font-heading-3 text-[#0e1b2e]">
                    Lượt đặt gần đây
                  </h2>
                  <Button variant="secondary" onClick={() => navigate("/doi-tac/quan-ly-luot-dat")}>
                    Quản lý lượt đặt
                  </Button>
                </div>
                {venueBookings.length === 0 ? (
                  <p className="text-body text-[#5b6b82]">Chưa có lượt đặt sân nào.</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {venueBookings.slice(0, 10).map((b) => (
                      <div
                        key={b.id}
                        className="flex items-center justify-between rounded-lg border border-neutral-border px-4 py-2.5"
                      >
                        <div>
                          <p className="text-body-bold text-default-font">{b.venueName}</p>
                          <p className="text-caption text-neutral-600">
                            {formatVietnamDateTime(b.startsAt)}
                          </p>
                        </div>
                        <span className="rounded bg-neutral-100 px-2.5 py-1 text-caption-bold text-neutral-700">
                          {b.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </>
        ) : null}
      </main>
    </div>
  );
}

export default PartnerOverview;
