import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Badge } from "@/ui/components/Badge";
import { VenueCard } from "@/ui/components/VenueCard";
import { cachedUserRole, currentUser } from "@/lib/auth-api";
import { formatVnd } from "@/lib/courts-api";
import {
  getPublicVenues,
  todayVietnamVenueDate,
  validatePublicVenueFilters,
  type PublicVenueFilters,
  type PublicVenueSport,
  type PublicVenue,
} from "@/lib/public-venues-api";

const SPORTS: { code: PublicVenueSport; label: string; variant: "badminton" | "pickleball" | "football" }[] = [
  { code: "BADMINTON", label: "Cầu lông", variant: "badminton" },
  { code: "PICKLEBALL", label: "Pickleball", variant: "pickleball" },
  { code: "FOOTBALL", label: "Bóng đá", variant: "football" },
];

function sportBadge(code: string, name: string) {
  const sport = SPORTS.find((item) => item.code === code);
  return <Badge key={code} variant={sport?.variant ?? "brand"}>{name}</Badge>;
}

export default function PartnerVenues() {
  const [headerMode, setHeaderMode] = useState<"guest" | "player">(() =>
    cachedUserRole() === "PLAYER" ? "player" : "guest");
  const [search, setSearch] = useState("");
  const [area, setArea] = useState("");
  const [date, setDate] = useState(todayVietnamVenueDate);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sport, setSport] = useState<PublicVenueSport | undefined>();
  const [filters, setFilters] = useState<PublicVenueFilters>(() => ({ date: todayVietnamVenueDate() }));
  const [venues, setVenues] = useState<PublicVenue[]>([]);
  const [loadedKey, setLoadedKey] = useState("");
  const [reload, setReload] = useState(0);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");

  const requestKey = `${filters.date}|${filters.sport ?? ""}|${filters.search ?? ""}|${filters.area ?? ""}|${filters.from ?? ""}|${filters.to ?? ""}|${reload}`;
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    const controller = new AbortController();
    currentUser(controller.signal)
      .then((user) => {
        if (!controller.signal.aborted) setHeaderMode(user.role === "PLAYER" ? "player" : "guest");
      })
      .catch(() => {
        if (!controller.signal.aborted) setHeaderMode("guest");
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    getPublicVenues(filters, controller.signal)
      .then((items) => {
        if (controller.signal.aborted) return;
        setVenues(items);
        setError("");
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setVenues([]);
        setError(cause instanceof Error ? cause.message : "Không thể tải danh sách sân.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadedKey(requestKey);
      });
    return () => controller.abort();
  }, [filters, reload, requestKey]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: PublicVenueFilters = { date, sport, search: search.trim(), area: area.trim(), from, to };
    const invalid = validatePublicVenueFilters(next);
    if (invalid) {
      setFormError(invalid);
      return;
    }
    setFormError("");
    setFilters(next);
  }

  function selectSport(next?: PublicVenueSport) {
    setSport(next);
    setFilters((current) => ({ ...current, sport: next }));
  }

  return (
    <div className="flex min-h-full w-full flex-col items-start bg-page-background">
      <AppHeader mode={headerMode} />
      <section className="flex w-full flex-col items-start gap-5 border-b border-solid border-neutral-border bg-default-background px-12 pt-10 pb-6 mobile:px-4 mobile:pt-6">
        <div className="flex w-full flex-col gap-1">
          <h1 className="text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2">Sân đối tác</h1>
          <p className="text-body font-body text-subtext-color">Tra cứu khung giờ trống và đặt sân trực tiếp. Chưa thu tiền trực tuyến.</p>
        </div>
        <form onSubmit={submit} className="flex w-full flex-col gap-4" aria-label="Bộ lọc sân đối tác">
          <div className="flex w-full flex-wrap items-end gap-3">
            <label className="flex min-w-[240px] flex-1 flex-col gap-1 text-caption-bold font-caption-bold text-default-font">
              Tìm theo tên sân hoặc địa chỉ
              <input type="search" value={search} maxLength={100} onChange={(event) => setSearch(event.target.value)}
                placeholder="Tên sân hoặc địa chỉ" className="h-11 rounded-md border border-neutral-border bg-white px-3 text-body font-body outline-none focus-visible:border-brand-600" />
            </label>
            <label className="flex min-w-[160px] flex-1 flex-col gap-1 text-caption-bold font-caption-bold text-default-font">
              Khu vực
              <input type="search" value={area} maxLength={120} onChange={(event) => setArea(event.target.value)}
                placeholder="Nhập quận, khu vực" className="h-11 rounded-md border border-neutral-border bg-white px-3 text-body font-body outline-none focus-visible:border-brand-600" />
            </label>
            <label className="flex flex-col gap-1 text-caption-bold font-caption-bold text-default-font">
              Ngày
              <input type="date" required value={date} min={todayVietnamVenueDate()} onChange={(event) => setDate(event.target.value)}
                className="h-11 rounded-md border border-neutral-border bg-white px-3 text-body font-body outline-none focus-visible:border-brand-600" />
            </label>
            <label className="flex flex-col gap-1 text-caption-bold font-caption-bold text-default-font">
              Từ giờ
              <input type="time" value={from} onChange={(event) => setFrom(event.target.value)}
                className="h-11 rounded-md border border-neutral-border bg-white px-3 text-body font-body outline-none focus-visible:border-brand-600" />
            </label>
            <label className="flex flex-col gap-1 text-caption-bold font-caption-bold text-default-font">
              Đến giờ
              <input type="time" value={to} onChange={(event) => setTo(event.target.value)}
                className="h-11 rounded-md border border-neutral-border bg-white px-3 text-body font-body outline-none focus-visible:border-brand-600" />
            </label>
            <button type="submit" className="h-11 rounded-md bg-brand-600 px-5 text-body-bold font-body-bold text-white hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-brand-600">Tìm sân</button>
          </div>
          <div role="group" aria-label="Lọc theo môn thể thao" className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={!sport} onClick={() => selectSport(undefined)}
              className={`rounded-md border px-4 py-2 text-caption-bold font-caption-bold focus-visible:outline-2 focus-visible:outline-brand-600 ${!sport ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-border bg-white text-default-font"}`}>Tất cả môn</button>
            {SPORTS.map((item) => (
              <button key={item.code} type="button" aria-pressed={sport === item.code} onClick={() => selectSport(item.code)}
                className={`rounded-md border px-4 py-2 text-caption-bold font-caption-bold focus-visible:outline-2 focus-visible:outline-brand-600 ${sport === item.code ? "border-neutral-900 bg-neutral-900 text-white" : "border-neutral-border bg-white text-default-font"}`}>{item.label}</button>
            ))}
          </div>
          {formError && <p role="alert" className="text-caption text-error-700">{formError}</p>}
        </form>
      </section>
      <main className="flex w-full flex-col items-start gap-5 px-12 py-8 mobile:px-4 mobile:py-4">
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <h2 className="text-body-bold font-body-bold text-default-font">
            {loading ? "Đang tìm sân..." : error ? "Không thể tải kết quả" : `${venues.length} sân đối tác có khung giờ trống`}
          </h2>
          <span className="text-caption font-caption text-subtext-color">
            Ngày {filters.date.split("-").reverse().join("/")} · Giá thấp nhất trong các khung giờ phù hợp
          </span>
        </div>
        {loading ? (
          <p role="status" className="w-full rounded-lg border border-neutral-border bg-white p-6">Đang tải sân và khung giờ trống...</p>
        ) : error ? (
          <div role="alert" className="flex w-full flex-wrap items-center gap-3 rounded-lg border border-error-200 bg-white p-6 text-error-700">
            <span>{error}</span>
            <button type="button" className="underline focus-visible:outline-2" onClick={() => setReload((value) => value + 1)}>Thử lại</button>
          </div>
        ) : venues.length === 0 ? (
          <p role="status" className="w-full rounded-lg border border-neutral-border bg-white p-6">
            Không có sân hoạt động với khung giờ trống phù hợp. Hãy thử ngày hoặc bộ lọc khác.
          </p>
        ) : (
          <ul className="grid w-full grid-cols-3 gap-6 mobile:grid-cols-1 mobile:gap-4">
            {venues.map((venue) => (
              <li key={venue.id}>
                <Link to={`/chi-tiet-san?id=${encodeURIComponent(venue.id)}&date=${filters.date}`}
                  aria-label={`Xem chi tiết sân ${venue.name}`}
                  className="block h-full rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
                  <VenueCard
                    className="h-full [&>div:first-child]:bg-neutral-100"
                    image={venue.imageUrl ?? undefined}
                    name={venue.name}
                    location={`${venue.address}, ${venue.areaName}, ${venue.city}`}
                    reviews={`${venue.courtCount} sân`}
                    price={formatVnd(venue.minPrice)}
                    priceUnit="/ khung giờ"
                    availability={`${venue.availableSlotCount} khung giờ trống`}
                    status={venue.availableSlotCount <= 2 ? "limited" : "open"}
                    sports={venue.sports.map((item) => sportBadge(item.code, item.name))}
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
