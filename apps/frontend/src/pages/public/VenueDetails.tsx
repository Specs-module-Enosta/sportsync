import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import type { AppHeaderMode } from "@/ui/components/AppHeader";
import { cachedUserRole, currentUser, type AuthUser } from "@/lib/auth-api";
import { Badge } from "@/ui/components/Badge";
import { formatVnd } from "@/lib/courts-api";
import { validUuid } from "@/lib/matches-api";
import {
  createDirectBooking,
  getPublicVenueDetails,
  getPublicVenues,
  todayVietnamVenueDate,
  validVenueDate,
  VenueApiError,
  type PublicVenue,
  type PublicVenueDetails,
  type PublicVenueSlot,
} from "@/lib/public-venues-api";
import { VenueCard } from "@/ui/components/VenueCard";
import { getWallet } from "@/lib/wallet-api";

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

interface BookedSlot {
  id: string;
  venueId: string;
  courtName: string;
  sportCode: string;
  sportName: string;
  startsAt: string;
  endsAt: string;
  price: number;
  date: string;
}

function formatVietnamDate(value: string): string {
  return value.split("-").reverse().join("/");
}

function shiftDate(value: string, days: number): string {
  const next = new Date(`${value}T00:00:00.000Z`);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

function longDateLabel(value: string): string {
  return new Intl.DateTimeFormat("vi-VN", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(`${value}T00:00:00+07:00`));
}

function durationLabel(startsAt: string, endsAt: string): string {
  const minutes = Math.max(0, Math.round((Date.parse(endsAt) - Date.parse(startsAt)) / 60_000));
  if (minutes < 60) return `${minutes} phút`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} giờ` : `${hours} giờ ${rest} phút`;
}

function detailErrorMessage(cause: unknown): string {
  if (cause instanceof VenueApiError) {
    if (cause.status === 404) return "Không tìm thấy sân hoặc sân đã ngừng hoạt động.";
    if (cause.status === 400) return "Ngày chơi hoặc mã sân không hợp lệ. Hãy chọn ngày khác.";
    if (cause.status === 503) return "Hệ thống tạm thời chưa sẵn sàng. Vui lòng thử lại sau.";
  }
  return cause instanceof Error && cause.message ? cause.message : "Không thể tải chi tiết sân.";
}

function listErrorMessage(cause: unknown): string {
  if (cause instanceof VenueApiError) {
    if (cause.status === 400) return "Ngày chơi không hợp lệ. Hãy chọn ngày khác.";
    if (cause.status === 503) return "Hệ thống tạm thời chưa sẵn sàng. Vui lòng thử lại sau.";
  }
  return cause instanceof Error && cause.message ? cause.message : "Không thể tải danh sách sân.";
}

function VenueDetails() {
  const location = useLocation();
  const navigate = useNavigate();
  const isGuestRoute = location.pathname.startsWith("/chi-tiet-san-khach");
  const [today] = useState(todayVietnamVenueDate);
  const [headerMode, setHeaderMode] = useState<AppHeaderMode>(() =>
    !isGuestRoute && cachedUserRole() === "PLAYER" ? "player" : "guest",
  );
  const [role, setRole] = useState<AuthUser["role"] | null>(() => cachedUserRole());
  const params = new URLSearchParams(location.search);
  const id = params.get("id");
  const requestedDate = params.get("date");
  const requestedSlot = params.get("slot");
  const [date, setDate] = useState(() =>
    requestedDate && validVenueDate(requestedDate) && requestedDate >= today ? requestedDate : today,
  );
  const [venue, setVenue] = useState<PublicVenueDetails | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [sportFilter, setSportFilter] = useState<string>("ALL");
  const [courtFilter, setCourtFilter] = useState<string>("ALL");
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [detailLoadedKey, setDetailLoadedKey] = useState("");
  const [booking, setBooking] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [booked, setBooked] = useState<BookedSlot | null>(null);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [walletLoaded, setWalletLoaded] = useState(false);
  const [walletError, setWalletError] = useState("");
  const [venues, setVenues] = useState<PublicVenue[]>([]);
  const [listLoadedDate, setListLoadedDate] = useState("");
  const [listError, setListError] = useState("");
  const [listRetry, setListRetry] = useState(0);
  const hasValidId = validUuid(id);
  const detailKey = hasValidId ? `${id}|${date}|${retry}` : "";
  const detailLoading = hasValidId && detailLoadedKey !== detailKey;
  const listLoading = !hasValidId && listLoadedDate !== date;
  const slot: PublicVenueSlot | undefined = venue?.slots.find((item) => item.id === selected);
  const loginNext = (() => {
    const next = new URLSearchParams();
    if (validUuid(id)) next.set("id", id);
    next.set("date", date);
    if (slot) next.set("slot", slot.id);
    return `/chi-tiet-san?${next.toString()}`;
  })();

  useEffect(() => {
    const controller = new AbortController();
    currentUser(controller.signal)
      .then((user) => {
        if (controller.signal.aborted) return;
        setRole(user.role);
        setHeaderMode(!isGuestRoute && user.role === "PLAYER" ? "player" : "guest");
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setRole(null);
        setHeaderMode("guest");
      });
    return () => controller.abort();
  }, [isGuestRoute]);

  useEffect(() => {
    if (!requestedDate) return;
    if (validVenueDate(requestedDate) && requestedDate >= today) return;
    const next = new URLSearchParams(location.search);
    next.set("date", today);
    next.delete("slot");
    navigate({ pathname: location.pathname, search: `?${next.toString()}` }, { replace: true });
  }, [requestedDate, today, location.search, location.pathname, navigate]);

  useEffect(() => {
    if (role !== "PLAYER") return;
    const controller = new AbortController();
    getWallet(controller.signal)
      .then((summary) => {
        if (controller.signal.aborted) return;
        setWalletBalance(summary.wallet.balance);
        setWalletError("");
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setWalletBalance(null);
        setWalletError(cause instanceof Error && cause.message ? cause.message : "Không thể tải số dư ví.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setWalletLoaded(true);
      });
    return () => controller.abort();
  }, [role]);

  useEffect(() => {
    if (!hasValidId) return;
    const controller = new AbortController();
    getPublicVenueDetails(id, date, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setVenue(result);
        setSelected(
          requestedSlot && result.slots.some((item) => item.id === requestedSlot)
            ? requestedSlot
            : null,
        );
        setSportFilter("ALL");
        setCourtFilter("ALL");
        setError("");
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setVenue(null);
        setError(detailErrorMessage(cause));
      })
      .finally(() => {
        if (!controller.signal.aborted) setDetailLoadedKey(detailKey);
      });
    return () => controller.abort();
  }, [id, date, retry, hasValidId, requestedSlot, detailKey]);

  useEffect(() => {
    if (hasValidId) return;
    const controller = new AbortController();
    getPublicVenues({ date }, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setVenues(result);
        setListError("");
        setListLoadedDate(date);
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setVenues([]);
        setListError(listErrorMessage(cause));
        setListLoadedDate(date);
      });
    return () => controller.abort();
  }, [date, listRetry, hasValidId]);

  function changeDate(value: string) {
    if (!validVenueDate(value) || value < today) return;
    setDate(value);
    setSelected(null);
    setSportFilter("ALL");
    setCourtFilter("ALL");
    setBooked(null);
    setBookingError("");
    const next = new URLSearchParams(location.search);
    next.set("date", value);
    if (!hasValidId) next.delete("id");
    next.delete("slot");
    navigate({ pathname: location.pathname, search: `?${next.toString()}` }, { replace: true });
  }

  async function submitBooking() {
    if (!slot || booking || !venue) return;
    if (walletBalance === null) {
      setBookingError("Chưa tải được số dư ví. Vui lòng thử lại.");
      return;
    }
    if (walletBalance < slot.price) {
      setBookingError("Số dư ví không đủ để thanh toán khung giờ này. Vui lòng nạp thêm tiền vào ví.");
      return;
    }
    const chosen = slot;
    const bookingVenueId = venue.id;
    setBooking(true);
    setBookingError("");
    try {
      const result = await createDirectBooking(chosen.id);
      setWalletBalance(result.walletBalance);
      window.dispatchEvent(new Event("wallet:updated"));
      setBooked({
        id: result.id,
        venueId: bookingVenueId,
        courtName: chosen.courtName,
        sportCode: chosen.sportCode,
        sportName: chosen.sportName,
        startsAt: chosen.startsAt,
        endsAt: chosen.endsAt,
        price: chosen.price,
        date,
      });
      setSelected(null);
      setVenue((current) =>
        current && current.id === bookingVenueId
          ? {
              ...current,
              slots: current.slots.filter((item) => item.id !== chosen.id),
            }
          : current,
      );
    } catch (cause) {
      if (cause instanceof VenueApiError) {
        if (cause.status === 401) {
          setRole(null);
          setBookingError("Phiên đăng nhập đã hết hạn hoặc bạn chưa đăng nhập. Vui lòng đăng nhập bằng tài khoản người chơi để đặt sân.");
        } else if (cause.status === 402) {
          setBookingError("Số dư ví không đủ để thanh toán khung giờ này. Vui lòng nạp thêm tiền vào ví.");
        } else if (cause.status === 403) {
          setBookingError("Chỉ tài khoản người chơi mới có thể đặt sân.");
        } else if (cause.status === 404) {
          setBookingError("Khung giờ không còn tồn tại. Danh sách đang được tải lại.");
          setRetry((value) => value + 1);
        } else if (cause.status === 409 && /wallet/i.test(cause.message)) {
          setBookingError("Ví SportSync không khả dụng. Vui lòng thử lại sau.");
        } else if (cause.status === 409) {
          setBookingError("Khung giờ này vừa được đặt hoặc không còn khả dụng. Danh sách đang được tải lại.");
          setRetry((value) => value + 1);
        } else if (cause.status === 400) {
          setBookingError("Yêu cầu đặt sân không hợp lệ. Vui lòng chọn lại khung giờ.");
        } else if (cause.status === 503) {
          setBookingError("Hệ thống đặt sân tạm thời chưa sẵn sàng. Vui lòng thử lại sau.");
        } else {
          setBookingError(cause.message || "Không thể đặt sân.");
        }
      } else {
        setBookingError(cause instanceof Error && cause.message ? cause.message : "Không thể đặt sân.");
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
  const detailBasePath = location.pathname.startsWith("/chi-tiet-san-khach")
    ? "/chi-tiet-san-khach"
    : "/chi-tiet-san";
  const datePresets = [
    { label: "Hôm nay", value: today },
    { label: "Ngày mai", value: shiftDate(today, 1) },
    { label: "Ngày kia", value: shiftDate(today, 2) },
  ];

  return (
    <div className="flex min-h-full w-full flex-col bg-page-background">
      <AppHeader mode={headerMode} />
      <main className="mx-auto w-full max-w-[1280px] px-10 pb-16 pt-6 mobile:px-4 mobile:pb-10 mobile:pt-4">
        <nav aria-label="Đường dẫn" className="mb-4 flex flex-wrap items-center gap-1.5 text-caption text-subtext-color">
          <Link to="/san-doi-tac" className="rounded-md font-caption-bold text-brand-700 hover:underline focus-visible:outline-2">
            Sân đối tác
          </Link>
          <span aria-hidden="true" className="text-neutral-400">/</span>
          <span>{hasValidId ? "Chi tiết sân" : "Danh sách sân"}</span>
        </nav>

        <section className="relative mb-5 overflow-hidden rounded-3xl border border-neutral-border bg-neutral-900 shadow-md">
          {hasValidId && venue?.imageUrl ? (
            <img src={venue.imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-55" />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-brand-700 via-brand-600 to-accent-700" aria-hidden="true" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/85 via-neutral-950/45 to-neutral-950/15" aria-hidden="true" />
          <div className="relative flex flex-col gap-4 px-8 py-8 mobile:px-5 mobile:py-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/15 px-2.5 py-1 text-caption-bold font-caption-bold text-white backdrop-blur">
                Sân đối tác
              </span>
              {hasValidId && availableSports.map((sp) => (
                <Badge key={sp.code} variant={sportVariant(sp.code)}>{sp.name}</Badge>
              ))}
            </div>
            <div className="flex flex-col gap-2">
              <h1 className="text-heading-1 font-heading-1 text-white mobile:text-heading-2 mobile:font-heading-2">
                {hasValidId ? venue?.name ?? "Chi tiết sân" : "Chọn sân đối tác"}
              </h1>
              {hasValidId && venue ? (
                <p className="flex items-start gap-2 text-body text-white/85">
                  <svg className="mt-1 h-4 w-4 flex-none" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7m0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5" fill="currentColor" />
                  </svg>
                  <span>{venue.address}, {venue.areaName}, {venue.city}</span>
                </p>
              ) : (
                <p className="max-w-2xl text-body text-white/85">
                  {hasValidId
                    ? "Xem lịch trống thực tế và đặt sân trực tiếp bằng ví SportSync."
                    : "Chọn ngày chơi để xem các sân còn khung giờ trống và đặt ngay."}
                </p>
              )}
            </div>
            {hasValidId && venue && (
              <div className="mt-1 flex flex-wrap items-center gap-2 text-caption-bold font-caption-bold text-white">
                <span className="rounded-full bg-white/15 px-3 py-1.5 backdrop-blur">{allCourtGroups.length} sân</span>
                <span className="rounded-full bg-white/15 px-3 py-1.5 backdrop-blur">{venue.slots.length} khung giờ trống</span>
                {lowestVenuePrice !== null && (
                  <span className="rounded-full bg-white/15 px-3 py-1.5 backdrop-blur">
                    Từ {formatVnd(lowestVenuePrice)} / khung giờ
                  </span>
                )}
              </div>
            )}
          </div>
        </section>

        <section aria-label="Chọn ngày chơi" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-border bg-white px-5 py-4 shadow-sm mobile:px-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M7 2v2H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2V2h-2v2H9V2zm12 8v9H5v-9z" fill="currentColor" />
              </svg>
            </span>
            <div>
              <p className="text-caption font-caption text-subtext-color">Ngày chơi</p>
              <p className="text-body-bold font-body-bold capitalize text-default-font">{longDateLabel(date)}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 mobile:w-full">
            {datePresets.map((preset) => {
              const active = date === preset.value;
              return (
                <button
                  key={preset.value}
                  type="button"
                  aria-pressed={active}
                  disabled={booking}
                  onClick={() => changeDate(preset.value)}
                  className={`h-10 cursor-pointer rounded-full border px-3.5 text-caption-bold font-caption-bold transition focus-visible:outline-2 focus-visible:outline-brand-600 disabled:opacity-50 ${
                    active
                      ? "border-brand-600 bg-brand-50 text-brand-700"
                      : "border-neutral-border bg-white text-default-font hover:bg-neutral-50"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
            <input
              type="date"
              aria-label="Chọn ngày khác"
              value={date}
              min={today}
              disabled={booking}
              onChange={(event) => changeDate(event.target.value)}
              className="h-10 cursor-pointer rounded-full border border-neutral-border bg-white px-3.5 text-caption text-default-font focus-visible:outline-2 focus-visible:outline-brand-600 disabled:opacity-50"
            />
          </div>
        </section>

        {!hasValidId ? (
          listLoading ? (
            <div role="status" className="flex flex-col items-center gap-3 rounded-3xl border border-neutral-border bg-white px-6 py-16 text-center shadow-sm">
              <svg className="h-7 w-7 animate-spin text-brand-600" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4z" />
              </svg>
              <p className="text-body text-subtext-color">Đang tải danh sách sân đối tác...</p>
            </div>
          ) : listError ? (
            <div role="alert" className="flex flex-col items-center gap-3 rounded-3xl border border-error-100 bg-white px-6 py-14 text-center shadow-sm">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-error-50 text-error-600">
                <svg className="h-6 w-6" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20m1 15h-2v-6h2zm0-8h-2V7h2z" fill="currentColor" />
                </svg>
              </span>
              <p className="text-body text-default-font">{listError}</p>
              <button
                type="button"
                onClick={() => {
                  setListLoadedDate("");
                  setListRetry((value) => value + 1);
                }}
                className="h-10 cursor-pointer rounded-xl bg-brand-600 px-5 text-caption-bold font-caption-bold text-white transition hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-brand-600"
              >
                Thử lại
              </button>
            </div>
          ) : venues.length === 0 ? (
            <div role="status" className="flex flex-col items-center gap-3 rounded-3xl border border-neutral-border bg-white px-6 py-16 text-center shadow-sm">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-neutral-100 text-neutral-500">
                <svg className="h-6 w-6" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M7 2v2H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2V2h-2v2H9V2zm12 8v9H5v-9z" fill="currentColor" />
                </svg>
              </span>
              <p className="max-w-md text-body text-subtext-color">
                Không có sân đối tác nào có lịch trống trong ngày này. Hãy chọn ngày khác.
              </p>
            </div>
          ) : (
            <ul className="grid w-full grid-cols-3 gap-6 mobile:grid-cols-1 mobile:gap-4">
              {venues.map((item) => (
                <li key={item.id} className="flex flex-col gap-3">
                  <VenueCard
                    className="h-full cursor-default hover:shadow-md [&>div:first-child]:bg-neutral-100"
                    image={item.imageUrl ?? undefined}
                    name={item.name}
                    location={`${item.address}, ${item.areaName}, ${item.city}`}
                    reviews={`${item.courtCount} sân`}
                    price={formatVnd(item.minPrice)}
                    priceUnit="/ khung giờ"
                    availability={`${item.availableSlotCount} khung giờ trống`}
                    status={item.availableSlotCount <= 2 ? "limited" : "open"}
                    sports={item.sports.map((sp) => (
                      <Badge key={sp.code} variant={sportVariant(sp.code)}>
                        {sp.name}
                      </Badge>
                    ))}
                  />
                  <Link
                    to={`${detailBasePath}?id=${encodeURIComponent(item.id)}&date=${date}`}
                    className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-brand-600 px-4 text-caption-bold font-caption-bold text-white shadow-sm transition hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                  >
                    Xem lịch trống &amp; đặt sân
                  </Link>
                </li>
              ))}
            </ul>
          )
        ) : detailLoading ? (
          <div role="status" className="flex flex-col items-center gap-3 rounded-3xl border border-neutral-border bg-white px-6 py-16 text-center shadow-sm">
            <svg className="h-7 w-7 animate-spin text-brand-600" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4z" />
            </svg>
            <p className="text-body text-subtext-color">Đang tải sân và khung giờ...</p>
          </div>
        ) : error ? (
          <div role="alert" className="flex flex-col items-center gap-3 rounded-3xl border border-error-100 bg-white px-6 py-14 text-center shadow-sm">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-error-50 text-error-600">
              <svg className="h-6 w-6" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20m1 15h-2v-6h2zm0-8h-2V7h2z" fill="currentColor" />
              </svg>
            </span>
            <p className="text-body text-default-font">{error}</p>
            <button
              type="button"
              onClick={() => {
                setRetry((value) => value + 1);
              }}
              className="h-10 cursor-pointer rounded-xl bg-brand-600 px-5 text-caption-bold font-caption-bold text-white transition hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-brand-600"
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
                <div className="flex items-center gap-2.5 rounded-2xl border border-neutral-border bg-white px-3 py-3 shadow-sm mobile:gap-2">
                  <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                    <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M4 4h16v16H4zm2 2v4h4V6zm6 10h4v-4h-4z" fill="currentColor" />
                    </svg>
                  </span>
                  <div className="min-w-0">
                    <p className="text-caption font-caption text-subtext-color">Số sân còn trống</p>
                    <p className="truncate text-heading-3 font-heading-3 text-default-font">{allCourtGroups.length} sân</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 rounded-2xl border border-neutral-border bg-white px-3 py-3 shadow-sm mobile:gap-2">
                  <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-success-50 text-success-700">
                    <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20m1 10.6V6h-2v8l5.2 3.1 1-1.7z" fill="currentColor" />
                    </svg>
                  </span>
                  <div className="min-w-0">
                    <p className="text-caption font-caption text-subtext-color">Khung giờ trống</p>
                    <p className="truncate text-heading-3 font-heading-3 text-default-font">{venue.slots.length} khung giờ</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 rounded-2xl border border-neutral-border bg-white px-3 py-3 shadow-sm mobile:gap-2">
                  <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-warning-50 text-warning-700">
                    <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20m1 15h-2v-2h2zm2.1-6.8-.9.9c-.7.8-1.2 1.4-1.2 2.9h-2v-.5c0-1.1.5-2.1 1.2-2.8l1.2-1.3c.4-.3.6-.8.6-1.4a2 2 0 1 0-4 0H8a4 4 0 1 1 8 0c0 .9-.3 1.7-.9 2.2" fill="currentColor" />
                    </svg>
                  </span>
                  <div className="min-w-0">
                    <p className="text-caption font-caption text-subtext-color">Giá thấp nhất</p>
                    <p className="truncate text-heading-3 font-heading-3 text-default-font">
                      {lowestVenuePrice !== null ? formatVnd(lowestVenuePrice) : "—"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 rounded-2xl border border-neutral-border bg-white px-3 py-3 shadow-sm mobile:gap-2">
                  <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-accent-50 text-accent-700">
                    <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18m0 2a7 7 0 1 1 0 14 7 7 0 0 1 0-14m-1 2v6l5 2 .8-1.8L13 11.5V7z" fill="currentColor" />
                    </svg>
                  </span>
                  <div className="min-w-0">
                    <p className="text-caption font-caption text-subtext-color">Môn có lịch trống</p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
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
                </div>
              </section>

              <div className="grid grid-cols-[minmax(0,1fr)_minmax(300px,370px)] items-start gap-6 mobile:grid-cols-1 mobile:gap-4">
                <section className="flex min-w-0 flex-col gap-5 rounded-3xl border border-neutral-border bg-white p-6 shadow-sm mobile:p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                        <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M4 4h16v16H4zm2 2v4h4V6zm6 10h4v-4h-4z" fill="currentColor" />
                        </svg>
                      </span>
                      <div>
                        <h2 className="text-heading-3 font-heading-3 text-default-font">
                          Danh sách sân &amp; khung giờ trống
                        </h2>
                        <p className="text-caption font-caption text-subtext-color">
                          {formattedDate} · {visibleCourtGroups.length} sân đang hiển thị
                        </p>
                      </div>
                    </div>
                  </div>

                  {venue.slots.length === 0 ? (
                    <div role="status" className="flex flex-col items-center gap-2 rounded-2xl bg-neutral-50 px-4 py-10 text-center">
                      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-neutral-400 shadow-sm">
                        <svg className="h-6 w-6" viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M7 2v2H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2V2h-2v2H9V2zm12 8v9H5v-9z" fill="currentColor" />
                        </svg>
                      </span>
                      <p className="text-body text-subtext-color">Không còn khung giờ trống cho ngày này. Hãy chọn ngày khác.</p>
                    </div>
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
                            className={`rounded-full border px-4 py-2 text-caption-bold font-caption-bold transition focus-visible:outline-2 focus-visible:outline-brand-600 ${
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
                              className={`rounded-full border px-4 py-2 text-caption-bold font-caption-bold transition focus-visible:outline-2 focus-visible:outline-brand-600 ${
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
                          <span className="text-caption-bold font-caption-bold text-subtext-color">
                            Chọn nhanh sân còn trống ({sportFilteredCourts.length} sân)
                          </span>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              aria-pressed={courtFilter === "ALL"}
                              onClick={() => setCourtFilter("ALL")}
                              className={`rounded-xl border px-3 py-2 text-caption-bold font-caption-bold transition focus-visible:outline-2 focus-visible:outline-brand-600 ${
                                courtFilter === "ALL"
                                  ? "border-brand-600 bg-brand-50 text-brand-700"
                                  : "border-neutral-border bg-white text-default-font hover:border-brand-300 hover:bg-brand-50/40"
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
                                className={`rounded-xl border px-3 py-2 text-caption-bold font-caption-bold transition focus-visible:outline-2 focus-visible:outline-brand-600 ${
                                  courtFilter === court.courtId
                                    ? "border-brand-600 bg-brand-50 text-brand-700"
                                    : "border-neutral-border bg-white text-default-font hover:border-brand-300 hover:bg-brand-50/40"
                                }`}
                              >
                                {court.courtName} ({court.slots.length} giờ trống)
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="flex flex-col gap-4">
                        {visibleCourtGroups.map((court) => (
                          <article
                            key={court.courtId}
                            className="overflow-hidden rounded-2xl border border-neutral-border bg-white shadow-sm"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-border bg-neutral-50 px-4 py-3.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-white text-brand-700 shadow-sm">
                                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                                    <path d="M4 4h16v16H4zm2 2v4h4V6zm6 10h4v-4h-4z" fill="currentColor" />
                                  </svg>
                                </span>
                                <h3 className="text-body-bold font-body-bold text-default-font">
                                  {court.courtName}
                                </h3>
                                <Badge variant={sportVariant(court.sportCode)}>
                                  {court.sportName}
                                </Badge>
                              </div>
                              <div className="flex flex-wrap items-center gap-2 text-caption font-caption text-subtext-color">
                                <span className="rounded-full bg-success-50 px-2.5 py-1 text-caption-bold font-caption-bold text-success-700">
                                  {court.slots.length} khung giờ trống
                                </span>
                                <span className="rounded-full bg-white px-2.5 py-1 text-caption-bold font-caption-bold text-neutral-700 shadow-sm">
                                  {time(court.earliestStart)} – {time(court.latestEnd)}
                                </span>
                                <span className="rounded-full bg-white px-2.5 py-1 text-caption-bold font-caption-bold text-default-font shadow-sm">
                                  {court.minPrice === court.maxPrice
                                    ? formatVnd(court.minPrice)
                                    : `${formatVnd(court.minPrice)} – ${formatVnd(court.maxPrice)}`}
                                </span>
                              </div>
                            </div>

                            <ul className="grid grid-cols-3 gap-2.5 p-4 max-lg:grid-cols-1 mobile:p-3">
                              {court.slots.map((item) => {
                                const isSelected = selected === item.id;
                                return (
                                  <li key={item.id}>
                                    <button
                                      type="button"
                                      aria-pressed={isSelected}
                                      disabled={booking}
                                      onClick={() => {
                                        setSelected(item.id);
                                        setBookingError("");
                                      }}
                                      className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-left transition focus-visible:outline-2 focus-visible:outline-brand-600 disabled:cursor-not-allowed disabled:opacity-50 ${
                                        isSelected
                                          ? "border-brand-600 bg-brand-50 ring-2 ring-brand-100"
                                          : "border-neutral-border bg-white hover:border-brand-400 hover:bg-brand-50/40"
                                      }`}
                                    >
                                      <span className="flex min-w-0 flex-col gap-0.5">
                                        <span className={`text-body-bold font-body-bold ${isSelected ? "text-brand-700" : "text-default-font"}`}>
                                          {time(item.startsAt)} – {time(item.endsAt)}
                                        </span>
                                        <span className="text-caption font-caption text-subtext-color">
                                          {durationLabel(item.startsAt, item.endsAt)}
                                        </span>
                                      </span>
                                      <span className="flex flex-none flex-col items-end gap-0.5">
                                        <span className="text-caption-bold font-caption-bold text-brand-700">
                                          {formatVnd(item.price)}
                                        </span>
                                        <span className={`text-caption font-caption ${isSelected ? "font-caption-bold text-brand-700" : "text-success-700"}`}>
                                          {isSelected ? "Đã chọn" : "Còn trống"}
                                        </span>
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

                <aside className="sticky top-24 flex flex-col gap-4 mobile:static">
                  <div className="overflow-hidden rounded-3xl border border-neutral-border bg-white shadow-md">
                    <div className="flex items-start justify-between gap-3 border-b border-neutral-border bg-neutral-50 px-5 py-4">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
                          <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M7 2v2H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2V2h-2v2H9V2zm12 8v9H5v-9z" fill="currentColor" />
                          </svg>
                        </span>
                        <div>
                          <h2 className="text-heading-3 font-heading-3 text-default-font">Đặt sân trực tiếp</h2>
                          <p className="text-caption font-caption text-subtext-color">Xác nhận tức thì</p>
                        </div>
                      </div>
                      <Link
                        className="rounded-full border border-neutral-border bg-white px-3 py-1 text-caption-bold font-caption-bold text-brand-700 transition hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-600"
                        to="/nguoi-choi/san-da-dat"
                      >
                        Sân đã đặt
                      </Link>
                    </div>

                    <div className="flex flex-col gap-4 p-5">
                      <p className="text-caption font-caption text-subtext-color">
                        Chọn khung giờ còn trống. Tiền sân được trừ từ ví SportSync. Lịch của chủ sân
                        cập nhật ngay sau khi thanh toán thành công.
                      </p>

                      {booked && booked.venueId === id && (
                        <div role="status" className="flex items-start gap-3 rounded-2xl border border-success-600/30 bg-success-50 p-4">
                          <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-success-600 text-white">
                            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                              <path d="M9.5 16.2 5.3 12l-1.4 1.4L9.5 19l11-11-1.4-1.4z" fill="currentColor" />
                            </svg>
                          </span>
                          <div className="min-w-0 flex-1 text-caption font-caption text-default-font">
                            <p className="text-body-bold font-body-bold text-success-800">Đặt sân thành công</p>
                            <p className="mt-1">
                              Đã xác nhận <strong>{booked.courtName}</strong> · {formatVietnamDate(booked.date)} ·{" "}
                              {time(booked.startsAt)} – {time(booked.endsAt)}.
                            </p>
                            <p className="mt-0.5 text-subtext-color">
                              Mã đặt: <strong className="break-all text-default-font">{booked.id}</strong> · Đã thanh toán bằng ví SportSync.
                            </p>
                            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                              <Link
                                className="font-caption-bold text-brand-700 underline focus-visible:outline-2"
                                to={`/nguoi-choi/trang-thai-dat-san?bookingId=${encodeURIComponent(booked.id)}`}
                              >
                                Xem lượt đặt của tôi
                              </Link>
                              <Link
                                className="font-caption-bold text-brand-700 underline focus-visible:outline-2"
                                to="/nguoi-choi/san-da-dat"
                              >
                                Tất cả sân đã đặt
                              </Link>
                            </div>
                          </div>
                        </div>
                      )}

                      {slot ? (
                        <>
                          <div className="rounded-2xl border border-brand-200 bg-brand-50/60 p-4">
                            <p className="text-caption font-caption text-brand-700">Khung giờ đã chọn</p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-2">
                              <p className="text-body-bold font-body-bold text-default-font">{slot.courtName}</p>
                              <Badge variant={sportVariant(slot.sportCode)}>{slot.sportName}</Badge>
                            </div>
                            <p className="mt-1 text-caption font-caption text-subtext-color">
                              {formattedDate} · {time(slot.startsAt)} – {time(slot.endsAt)} · {durationLabel(slot.startsAt, slot.endsAt)}
                            </p>
                            <div className="mt-3 flex items-end justify-between gap-3 border-t border-brand-200 pt-3">
                              <span className="text-caption font-caption text-subtext-color">Tổng thanh toán</span>
                              <span className="text-heading-2 font-heading-2 text-brand-700">{formatVnd(slot.price)}</span>
                            </div>
                          </div>

                          {role === "PLAYER" ? (
                            <>
                              <div className="flex items-center justify-between gap-3 rounded-2xl border border-neutral-border bg-neutral-50 px-4 py-3">
                                <div className="flex items-center gap-2.5">
                                  <span className="flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-white text-brand-700 shadow-sm">
                                    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                                      <path d="M3 6h18v12H3zm2 2v8h14V8zm2 1h3v2H7zm0 3h2v1H7z" fill="currentColor" />
                                    </svg>
                                  </span>
                                  <div>
                                    <p className="text-caption font-caption text-subtext-color">Số dư ví SportSync</p>
                                    <p className="text-body-bold font-body-bold text-default-font">
                                      {walletBalance !== null
                                        ? formatVnd(walletBalance)
                                        : walletLoaded
                                          ? "Không tải được"
                                          : "Đang tải…"}
                                    </p>
                                  </div>
                                </div>
                                {walletLoaded && walletBalance !== null && walletBalance >= slot.price && (
                                  <span className="flex-none rounded-full bg-success-50 px-2.5 py-1 text-caption-bold font-caption-bold text-success-700">
                                    Đủ tiền
                                  </span>
                                )}
                              </div>
                              {walletError && (
                                <p className="text-caption font-caption text-error-700">{walletError}</p>
                              )}
                              {walletLoaded && walletBalance !== null && walletBalance < slot.price && (
                                <p role="status" className="rounded-xl border border-error-100 bg-error-50 px-3.5 py-2.5 text-caption font-caption text-error-700">
                                  Số dư ví không đủ. Hãy{" "}
                                  <Link className="font-caption-bold underline" to="/nguoi-choi/giao-dich-cua-toi">
                                    nạp thêm tiền vào ví
                                  </Link>
                                  .
                                </p>
                              )}
                              <button
                                type="button"
                                disabled={
                                  booking || walletBalance === null || walletBalance < slot.price
                                }
                                onClick={submitBooking}
                                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 text-body-bold font-body-bold text-white shadow-md transition hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {booking && (
                                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4z" />
                                  </svg>
                                )}
                                {booking ? "Đang xác nhận và thanh toán..." : "Xác nhận & thanh toán bằng ví"}
                              </button>
                              <p className="text-center text-caption font-caption text-subtext-color">
                                Thanh toán an toàn bằng ví nội bộ SportSync.
                              </p>
                            </>
                          ) : role === null ? (
                            <>
                              <Link
                                to={`/dang-nhap?next=${encodeURIComponent(loginNext)}`}
                                className="flex h-12 w-full items-center justify-center rounded-xl bg-brand-600 px-4 text-body-bold font-body-bold text-white shadow-md transition hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-brand-600"
                              >
                                Đăng nhập để đặt sân
                              </Link>
                              <p className="text-caption font-caption text-subtext-color">
                                Cần tài khoản người chơi để xác nhận đặt sân.
                              </p>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                disabled
                                className="flex h-12 w-full cursor-not-allowed items-center justify-center rounded-xl bg-neutral-200 px-4 text-body-bold font-body-bold text-neutral-600"
                              >
                                Tài khoản không thể đặt sân
                              </button>
                              <p className="text-caption font-caption text-subtext-color">
                                Chỉ tài khoản người chơi mới có thể đặt sân trực tiếp.
                              </p>
                            </>
                          )}
                        </>
                      ) : (
                        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-neutral-border bg-neutral-50 px-4 py-6 text-center">
                          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-brand-600 shadow-sm">
                            <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                              <path d="M7 2v2H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2V2h-2v2H9V2zm12 8v9H5v-9z" fill="currentColor" />
                            </svg>
                          </span>
                          <p className="text-caption font-caption text-subtext-color">
                            {booked && booked.venueId === id
                              ? "Chọn khung giờ khác nếu bạn muốn đặt thêm sân."
                              : "Chọn một khung giờ trống từ danh sách sân bên trái để tiếp tục."}
                          </p>
                        </div>
                      )}

                      {bookingError && (
                        <p role="alert" className="rounded-xl border border-error-100 bg-error-50 px-3.5 py-2.5 text-caption font-caption text-error-700">
                          {bookingError}{" "}
                          {role === null && hasValidId && !slot && (
                            <Link
                              className="font-caption-bold underline"
                              to={`/dang-nhap?next=${encodeURIComponent(loginNext)}`}
                            >
                              Đăng nhập
                            </Link>
                          )}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-neutral-border bg-white px-4 py-4 text-caption font-caption text-subtext-color shadow-sm">
                    <p className="text-body-bold font-body-bold text-default-font">Lưu ý khi đặt sân</p>
                    <ul className="mt-2 list-disc space-y-1 pl-4">
                      <li>Thanh toán ngay bằng ví SportSync khi xác nhận.</li>
                      <li>Chủ sân hủy trước giờ chơi: tiền tự hoàn vào ví.</li>
                      <li>Cần tài khoản người chơi để đặt sân.</li>
                    </ul>
                  </div>
                </aside>
              </div>
            </div>
          )
        )}
      </main>
    </div>
  );
}

export default VenueDetails;
