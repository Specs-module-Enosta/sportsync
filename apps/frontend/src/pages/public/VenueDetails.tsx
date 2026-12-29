import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import type { AppHeaderMode } from "@/ui/components/AppHeader";
import { cachedUserRole, currentUser } from "@/lib/auth-api";
import { Badge } from "@/ui/components/Badge";
import { formatVnd } from "@/lib/courts-api";
import { validUuid } from "@/lib/matches-api";
import {
  createDirectBooking,
  getPublicVenueDetails,
  todayVietnamVenueDate,
  validVenueDate,
  VenueApiError,
  type PublicVenueDetails,
  type PublicVenueSlot,
} from "@/lib/public-venues-api";

const time = (value: string) =>
  new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(value));

function sportVariant(code: string): "badminton" | "pickleball" | "football" | "brand" {
  if (code === "BADMINTON") return "badminton";
  if (code === "PICKLEBALL") return "pickleball";
  if (code === "FOOTBALL") return "football";
  return "brand";
}

interface CourtGroup {
  courtId: string;
  courtName: string;
  sportCode: string;
  sportName: string;
  minPrice: number;
  maxPrice: number;
  earliestStart: string;
  latestEnd: string;
  slots: PublicVenueSlot[];
}

function buildCourtGroups(slots: PublicVenueSlot[]): CourtGroup[] {
  const byCourt = new Map<string, CourtGroup>();
  for (const item of slots) {
    const existing = byCourt.get(item.courtId);
    if (!existing) {
      byCourt.set(item.courtId, {
        courtId: item.courtId,
        courtName: item.courtName,
        sportCode: item.sportCode,
        sportName: item.sportName,
        minPrice: item.price,
        maxPrice: item.price,
        earliestStart: item.startsAt,
        latestEnd: item.endsAt,
        slots: [item],
      });
    } else {
      existing.slots.push(item);
      if (item.price < existing.minPrice) existing.minPrice = item.price;
      if (item.price > existing.maxPrice) existing.maxPrice = item.price;
      if (Date.parse(item.startsAt) < Date.parse(existing.earliestStart)) {
        existing.earliestStart = item.startsAt;
      }
      if (Date.parse(item.endsAt) > Date.parse(existing.latestEnd)) {
        existing.latestEnd = item.endsAt;
      }
    }
  }
  return Array.from(byCourt.values()).sort((a, b) => a.courtName.localeCompare(b.courtName, "vi"));
}

function VenueDetails() {
  const location = useLocation();
  const [headerMode, setHeaderMode] = useState<AppHeaderMode>(() =>
    cachedUserRole() === "PLAYER" ? "player" : "guest",
  );
  const params = new URLSearchParams(location.search);
  const id = params.get("id");
  const requestedDate = params.get("date");
  const [date, setDate] = useState(() =>
    requestedDate && validVenueDate(requestedDate) ? requestedDate : todayVietnamVenueDate(),
  );
  const [venue, setVenue] = useState<PublicVenueDetails | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [sportFilter, setSportFilter] = useState<string>("ALL");
  const [courtFilter, setCourtFilter] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [booking, setBooking] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [bookedId, setBookedId] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    currentUser(controller.signal)
      .then((user) => {
        if (!controller.signal.aborted && user.role === "PLAYER") setHeaderMode("player");
      })
      .catch(() => {
        if (!controller.signal.aborted) setHeaderMode("guest");
      });
    return () => controller.abort();
  }, []);

  const slot: PublicVenueSlot | undefined = venue?.slots.find((item) => item.id === selected);

  useEffect(() => {
    if (!validUuid(id)) return;
    const controller = new AbortController();
    getPublicVenueDetails(id, date, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setVenue(result);
        setSelected(null);
        setSportFilter("ALL");
        setCourtFilter("ALL");
        setError("");
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setVenue(null);
        setError(cause instanceof Error ? cause.message : "Không thể tải chi tiết sân.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id, date, retry]);

  async function submitBooking() {
    if (!slot || booking || bookedId) return;
    setBooking(true);
    setBookingError("");
    try {
      const result = await createDirectBooking(slot.id);
      setBookedId(result.id);
      setSelected(null);
      setVenue((current) =>
        current
          ? {
              ...current,
              slots: current.slots.filter((item) => item.id !== slot.id),
            }
          : current,
      );
    } catch (cause) {
      if (cause instanceof VenueApiError && cause.status === 401) {
        setBookingError("Vui lòng đăng nhập với tài khoản người chơi để đặt sân.");
      } else if (cause instanceof VenueApiError && cause.status === 409) {
        setBookingError("Khung giờ này vừa được đặt. Hãy tải lại danh sách.");
        setRetry((value) => value + 1);
      } else {
        setBookingError(cause instanceof Error ? cause.message : "Không thể đặt sân.");
      }
    } finally {
      setBooking(false);
    }
  }

  const allCourtGroups = venue ? buildCourtGroups(venue.slots) : [];
  const availableSports = Array.from(
    allCourtGroups
      .reduce((map, group) => {
        if (!map.has(group.sportCode)) {
          map.set(group.sportCode, {
            code: group.sportCode,
            name: group.sportName,
            courtCount: 1,
          });
        } else {
          map.get(group.sportCode)!.courtCount += 1;
        }
        return map;
      }, new Map<string, { code: string; name: string; courtCount: number }>())
      .values(),
  );

  const sportFilteredCourts =
    sportFilter === "ALL"
      ? allCourtGroups
      : allCourtGroups.filter((group) => group.sportCode === sportFilter);

  const visibleCourtGroups =
    courtFilter === "ALL"
      ? sportFilteredCourts
      : sportFilteredCourts.filter((group) => group.courtId === courtFilter);

  const lowestVenuePrice =
    venue && venue.slots.length > 0
      ? Math.min(...venue.slots.map((item) => item.price))
      : null;

  const formattedDate = date.split("-").reverse().join("/");

  return (
    <div className="flex min-h-full w-full flex-col bg-page-background">
      <AppHeader mode={headerMode} />
      <main className="mx-auto w-full max-w-[1280px] px-10 py-8 mobile:px-4 mobile:py-5">
        <nav aria-label="Đường dẫn" className="mb-5 text-caption text-subtext-color">
          <Link to="/san-doi-tac" className="underline focus-visible:outline-2">
            Sân đối tác
          </Link>{" "}
          / Chi tiết sân
        </nav>
        {!validUuid(id) ? (
          <p role="alert" className="rounded-xl bg-white p-6">
            Chưa chọn sân hợp lệ.{" "}
            <Link to="/san-doi-tac" className="underline">
              Xem danh sách sân
            </Link>
          </p>
        ) : (
          <>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="mb-2 text-caption text-subtext-color">
                  Sân đối tác · Lịch trống thực tế
                </p>
                <h1 className="text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2">
                  {venue?.name ?? "Chi tiết sân"}
                </h1>
                {venue && (
                  <p className="mt-2 text-body text-subtext-color">
                    {venue.address}, {venue.areaName}, {venue.city}
                  </p>
                )}
              </div>
              <label className="flex flex-col gap-1 text-caption-bold font-caption-bold">
                Ngày chơi
                <input
                  type="date"
                  value={date}
                  min={todayVietnamVenueDate()}
                  onChange={(event) => {
                    if (validVenueDate(event.target.value)) {
                      setLoading(true);
                      setBookedId(null);
                      setDate(event.target.value);
                    }
                  }}
                  className="h-11 rounded-md border border-neutral-border bg-white px-3 focus-visible:outline-2 focus-visible:outline-brand-600"
                />
              </label>
            </div>

            {loading ? (
              <p role="status" className="rounded-xl bg-white p-6">
                Đang tải sân và khung giờ...
              </p>
            ) : error ? (
              <div role="alert" className="rounded-xl bg-white p-6">
                <p>{error}</p>
                <button
                  type="button"
                  onClick={() => {
                    setLoading(true);
                    setRetry((value) => value + 1);
                  }}
                  className="mt-3 underline focus-visible:outline-2"
                >
                  Thử lại
                </button>
              </div>
            ) : (
              venue && (
                <div className="flex w-full flex-col gap-6">
                  <section
                    aria-label="Tổng quan sân còn trống"
                    className="grid w-full grid-cols-4 gap-3 mobile:grid-cols-2"
                  >
                    <div className="rounded-xl border border-neutral-border bg-white px-4 py-3.5">
                      <p className="text-caption text-subtext-color">Số sân còn trống</p>
                      <p className="mt-1 text-heading-3 font-heading-3 text-brand-700">
                        {allCourtGroups.length} sân
                      </p>
                    </div>
                    <div className="rounded-xl border border-neutral-border bg-white px-4 py-3.5">
                      <p className="text-caption text-subtext-color">Khung giờ trống</p>
                      <p className="mt-1 text-heading-3 font-heading-3 text-success-700">
                        {venue.slots.length} khung giờ
                      </p>
                    </div>
                    <div className="rounded-xl border border-neutral-border bg-white px-4 py-3.5">
                      <p className="text-caption text-subtext-color">Giá thấp nhất</p>
                      <p className="mt-1 text-heading-3 font-heading-3 text-default-font">
                        {lowestVenuePrice !== null ? formatVnd(lowestVenuePrice) : "—"}
                      </p>
                    </div>
                    <div className="rounded-xl border border-neutral-border bg-white px-4 py-3.5">
                      <p className="text-caption text-subtext-color">Môn có lịch trống</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {availableSports.length === 0 ? (
                          <span className="text-body text-subtext-color">Chưa có</span>
                        ) : (
                          availableSports.map((sp) => (
                            <Badge key={sp.code} variant={sportVariant(sp.code)}>
                              {sp.name} ({sp.courtCount})
                            </Badge>
                          ))
                        )}
                      </div>
                    </div>
                  </section>

                  <div className="grid grid-cols-[minmax(0,1fr)_minmax(280px,360px)] items-start gap-8 mobile:grid-cols-1 mobile:gap-4">
                    <section className="flex min-w-0 flex-col gap-5 rounded-xl border border-neutral-border bg-white p-6 mobile:p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="brand">Sân đối tác</Badge>
                          <h2 className="text-heading-3 font-heading-3">
                            Danh sách sân &amp; khung giờ trống · {formattedDate}
                          </h2>
                        </div>
                        <span className="text-caption font-caption text-subtext-color">
                          {visibleCourtGroups.length} sân đang hiển thị
                        </span>
                      </div>

                      {venue.slots.length === 0 ? (
                        <p role="status" className="text-body text-subtext-color">
                          Không còn khung giờ trống cho ngày này. Hãy chọn ngày khác.
                        </p>
                      ) : (
                        <>
                          {availableSports.length > 1 && (
                            <div
                              role="group"
                              aria-label="Lọc theo môn thể thao"
                              className="flex flex-wrap gap-2"
                            >
                              <button
                                type="button"
                                aria-pressed={sportFilter === "ALL"}
                                onClick={() => {
                                  setSportFilter("ALL");
                                  setCourtFilter("ALL");
                                }}
                                className={`rounded-full border px-3.5 py-1.5 text-caption-bold transition focus-visible:outline-2 focus-visible:outline-brand-600 ${
                                  sportFilter === "ALL"
                                    ? "border-neutral-900 bg-neutral-900 text-white"
                                    : "border-neutral-border bg-white text-default-font hover:bg-neutral-50"
                                }`}
                              >
                                Tất cả môn ({allCourtGroups.length} sân)
                              </button>
                              {availableSports.map((sp) => (
                                <button
                                  key={sp.code}
                                  type="button"
                                  aria-pressed={sportFilter === sp.code}
                                  onClick={() => {
                                    setSportFilter(sp.code);
                                    setCourtFilter("ALL");
                                  }}
                                  className={`rounded-full border px-3.5 py-1.5 text-caption-bold transition focus-visible:outline-2 focus-visible:outline-brand-600 ${
                                    sportFilter === sp.code
                                      ? "border-neutral-900 bg-neutral-900 text-white"
                                      : "border-neutral-border bg-white text-default-font hover:bg-neutral-50"
                                  }`}
                                >
                                  {sp.name} ({sp.courtCount} sân)
                                </button>
                              ))}
                            </div>
                          )}

                          {sportFilteredCourts.length > 1 && (
                            <div className="flex flex-col gap-2">
                              <span className="text-caption-bold text-subtext-color">
                                Chọn nhanh sân còn trống ({sportFilteredCourts.length} sân):
                              </span>
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  aria-pressed={courtFilter === "ALL"}
                                  onClick={() => setCourtFilter("ALL")}
                                  className={`rounded-lg border px-3 py-1.5 text-caption-bold transition focus-visible:outline-2 focus-visible:outline-brand-600 ${
                                    courtFilter === "ALL"
                                      ? "border-brand-600 bg-brand-50 text-brand-700"
                                      : "border-neutral-border bg-white text-default-font hover:bg-neutral-50"
                                  }`}
                                >
                                  Tất cả sân ({sportFilteredCourts.length})
                                </button>
                                {sportFilteredCourts.map((court) => (
                                  <button
                                    key={court.courtId}
                                    type="button"
                                    aria-pressed={courtFilter === court.courtId}
                                    onClick={() => setCourtFilter(court.courtId)}
                                    className={`rounded-lg border px-3 py-1.5 text-caption-bold transition focus-visible:outline-2 focus-visible:outline-brand-600 ${
                                      courtFilter === court.courtId
                                        ? "border-brand-600 bg-brand-50 text-brand-700"
                                        : "border-neutral-border bg-white text-default-font hover:bg-neutral-50"
                                    }`}
                                  >
                                    {court.courtName} ({court.slots.length} giờ trống)
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          <div className="flex flex-col gap-5">
                            {visibleCourtGroups.map((court) => (
                              <article
                                key={court.courtId}
                                className="flex flex-col gap-3 rounded-xl border border-neutral-border bg-neutral-50/70 p-4"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-border pb-3">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="text-body-bold font-body-bold text-default-font">
                                      {court.courtName}
                                    </h3>
                                    <Badge variant={sportVariant(court.sportCode)}>
                                      {court.sportName}
                                    </Badge>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-3 text-caption text-subtext-color">
                                    <span className="font-semibold text-success-700">
                                      {court.slots.length} khung giờ trống
                                    </span>
                                    <span>
                                      {time(court.earliestStart)} – {time(court.latestEnd)}
                                    </span>
                                    <span className="font-semibold text-default-font">
                                      {court.minPrice === court.maxPrice
                                        ? formatVnd(court.minPrice)
                                        : `${formatVnd(court.minPrice)} – ${formatVnd(court.maxPrice)}`}
                                    </span>
                                  </div>
                                </div>

                                <ul className="grid grid-cols-3 gap-2.5 max-md:grid-cols-2 mobile:grid-cols-1">
                                  {court.slots.map((item) => {
                                    const isSelected = selected === item.id;
                                    return (
                                      <li key={item.id}>
                                        <button
                                          type="button"
                                          aria-pressed={isSelected}
                                          onClick={() => {
                                            setSelected(item.id);
                                            setBookingError("");
                                          }}
                                          className={`flex w-full cursor-pointer flex-col items-start rounded-lg border px-3.5 py-3 text-left transition focus-visible:outline-2 focus-visible:outline-brand-600 ${
                                            isSelected
                                              ? "border-brand-600 bg-brand-50 ring-1 ring-brand-600"
                                              : "border-neutral-border bg-white hover:border-brand-600"
                                          }`}
                                        >
                                          <span className="text-body-bold font-body-bold text-default-font">
                                            {time(item.startsAt)} – {time(item.endsAt)}
                                          </span>
                                          <span className="mt-1 text-caption-bold font-caption-bold text-brand-700">
                                            {formatVnd(item.price)}
                                          </span>
                                        </button>
                                      </li>
                                    );
                                  })}
                                </ul>
                              </article>
                            ))}
                          </div>
                        </>
                      )}
                    </section>

                    <aside className="sticky top-24 rounded-xl border border-neutral-border bg-white p-6 mobile:static mobile:p-4">
                      <h2 className="text-heading-3 font-heading-3">Đặt sân trực tiếp</h2>
                      <p className="mt-2 text-caption text-subtext-color">
                        Xác nhận ngay khi khung giờ còn trống. Chưa thu tiền trực tuyến; số tiền sân
                        chưa được thanh toán.
                      </p>
                      {bookedId ? (
                        <p role="status" className="mt-4 rounded-md bg-brand-50 p-3 text-body">
                          Đã xác nhận đặt sân. Mã đặt:{" "}
                          <strong className="break-all">{bookedId}</strong>. Thanh toán: chưa thu.
                        </p>
                      ) : slot ? (
                        <div className="mt-4 border-t border-neutral-border pt-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-body-bold font-body-bold">{slot.courtName}</p>
                            <Badge variant={sportVariant(slot.sportCode)}>{slot.sportName}</Badge>
                          </div>
                          <p className="mt-1 text-body">
                            {formattedDate} · {time(slot.startsAt)} – {time(slot.endsAt)}
                          </p>
                          <p className="mt-2 text-heading-3 font-heading-3">
                            {formatVnd(slot.price)}
                          </p>
                          <button
                            type="button"
                            disabled={booking}
                            onClick={submitBooking}
                            className="mt-4 h-11 w-full rounded-md bg-brand-600 px-4 text-body-bold font-body-bold text-white disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-brand-600"
                          >
                            {booking ? "Đang xác nhận..." : "Xác nhận đặt sân · Chưa thanh toán"}
                          </button>
                        </div>
                      ) : (
                        <p className="mt-4 text-body text-subtext-color">
                          Chọn một khung giờ trống từ danh sách sân bên trái để tiếp tục.
                        </p>
                      )}
                      {bookingError && (
                        <p role="alert" className="mt-3 text-caption text-error-700">
                          {bookingError}{" "}
                          {bookingError.includes("đăng nhập") && (
                            <Link
                              className="underline"
                              to={`/dang-nhap?next=${encodeURIComponent(`/chi-tiet-san?id=${id}&date=${date}`)}`}
                            >
                              Đăng nhập
                            </Link>
                          )}
                        </p>
                      )}
                    </aside>
                  </div>
                </div>
              )
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default VenueDetails;
