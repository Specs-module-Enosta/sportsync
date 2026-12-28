"use client";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Button } from "@/ui/components/Button";
import {
  formatVnd,
  formatVietnamTimeRange,
  getOwnerCourts,
  getOwnerVenues,
  todayVietnamDate,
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
  const loading = loadedKey !== reloadKey;

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      getOwnerVenues(controller.signal),
      getOwnerCourts(controller.signal),
      getBookings(controller.signal),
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
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadKey]);

  const selectedVenue = venues.find((v) => v.id === selectedVenueId) ?? venues[0] ?? null;
  const venueCourts = selectedVenue
    ? courts.filter((c) => c.venue.id === selectedVenue.id)
    : courts;

  const daySlots = venueCourts.flatMap((court) =>
    court.slots
      .filter((s) => vietnamDatePart(s.startsAt) === date)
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
      <AppHeader mode="partner" />
      <div className="flex w-full items-center justify-end gap-3 bg-white px-8 py-3 mobile:flex-wrap mobile:justify-start mobile:px-4">
        <select
          aria-label="Chọn cụm sân"
          className="h-10 rounded-lg border border-solid border-neutral-border bg-white px-3 text-body-bold font-body-bold text-default-font"
          value={selectedVenue?.id ?? ""}
          onChange={(e) => setSelectedVenueId(e.target.value)}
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
        <Button variant="secondary" onClick={() => navigate("/doi-tac/san-bang-gia")}>
          Sân &amp; bảng giá
        </Button>
      </div>

      <main className="mx-auto flex w-full max-w-[1280px] flex-col items-start gap-5 px-8 py-7 mobile:px-4 mobile:py-5">
        <div className="flex w-full flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-heading-2 font-heading-2 text-[#0e1b2e]">
              {selectedVenue ? selectedVenue.name : "Tổng quan chủ sân"}
            </h1>
            <p className="text-body font-body text-[#5b6b82]">
              Ngày {date}
              {selectedVenue ? ` · ${selectedVenue.address}` : ""}
            </p>
          </div>
          <Button variant="secondary" onClick={() => setReloadKey((k) => k + 1)}>
            Làm mới
          </Button>
        </div>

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
        ) : (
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
        )}
      </main>
    </div>
  );
}

export default PartnerOverview;
