import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/ui/components/Button";
import { AppHeader, type AppHeaderMode } from "@/ui/components/AppHeader";
import { VenueMap, type VenueMapMarker } from "@/ui/components/VenueMap";
import { formatVnd } from "@/lib/courts-api";
import {
  getPublicVenues,
  todayVietnamVenueDate,
  type PublicVenue,
  type PublicVenueSport,
} from "@/lib/public-venues-api";
import { PUBLIC_SPORTS, isPublicSport } from "@/lib/guest-format";

interface VenueMapPageProps {
  mode: Extract<AppHeaderMode, "guest" | "player">;
}

function VenueMapPage({ mode }: VenueMapPageProps) {
  const navigate = useNavigate();
  const [today] = useState(todayVietnamVenueDate);
  const [search, setSearch] = useState("");
  const [sport, setSport] = useState<PublicVenueSport | "">("");
  const [area, setArea] = useState("");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [venues, setVenues] = useState<PublicVenue[]>([]);
  const [loadedKey, setLoadedKey] = useState("");
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const requestKey = `${today}|${revision}`;
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    const controller = new AbortController();
    getPublicVenues({ date: today }, controller.signal)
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
  }, [today, revision, requestKey]);

  const areaNames = useMemo(
    () => Array.from(new Set(venues.map((venue) => venue.areaName))).sort((a, b) => a.localeCompare(b, "vi")),
    [venues],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return venues.filter((venue) => {
      if (onlyAvailable && venue.availableSlotCount === 0) return false;
      if (sport && !venue.sports.some((item) => item.code === sport)) return false;
      if (area && venue.areaName !== area) return false;
      if (!query) return true;
      return `${venue.name} ${venue.address} ${venue.areaName} ${venue.city}`.toLowerCase().includes(query);
    });
  }, [venues, sport, area, search, onlyAvailable]);

  const markers = useMemo<VenueMapMarker[]>(
    () => filtered
      .filter((venue): venue is PublicVenue & { latitude: number; longitude: number } =>
        venue.latitude !== null && venue.longitude !== null)
      .map((venue) => ({
        id: venue.id,
        name: venue.name,
        address: venue.address,
        areaName: venue.areaName,
        city: venue.city,
        latitude: venue.latitude,
        longitude: venue.longitude,
      })),
    [filtered],
  );

  function venueDetailPath(id: string) {
    const route = mode === "guest" ? "/chi-tiet-san-khach" : "/chi-tiet-san";
    return `${route}?id=${encodeURIComponent(id)}&date=${today}`;
  }

  return (
    <div className="flex h-full w-full flex-col items-start gap-2 bg-page-background">
      <AppHeader mode={mode} />
      <main className="flex w-full max-w-[1440px] flex-col items-start gap-5 px-8 py-6 mx-auto mobile:px-4">
        <h1 className="w-full text-heading-2 font-heading-2 text-default-font">
          Tìm sân tại Đà Nẵng
        </h1>
        <p className="w-full text-body font-body text-neutral-600">
          Khám phá các sân đối tác đã được duyệt trên bản đồ và lọc sân còn giờ trống hôm nay.
        </p>
        <div className="flex w-full flex-wrap items-center gap-3 mobile:flex-col mobile:flex-nowrap mobile:items-stretch">
          <input
            aria-label="Tìm sân hoặc khu vực tại Đà Nẵng"
            className="w-44 flex-none rounded-md border border-solid border-neutral-300 bg-white px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3] min-w-0 grow mobile:w-full mobile:flex-none"
            placeholder="Tìm sân hoặc khu vực tại Đà Nẵng"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            type="search"
          />
          <select
            aria-label="Lọc theo môn thể thao"
            className="rounded-md border border-solid border-neutral-300 bg-white px-3 py-3 text-body font-body text-default-font outline-none"
            value={sport}
            onChange={(event) => {
              const value = event.target.value;
              setSport(isPublicSport(value) ? value : "");
            }}
          >
            <option value="">Tất cả môn</option>
            {PUBLIC_SPORTS.map((item) => (
              <option key={item.code} value={item.code}>{item.label}</option>
            ))}
          </select>
          <label className="flex items-center gap-2 rounded-md border border-neutral-300 bg-white px-3 py-3 text-body font-body text-default-font">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(event) => setOnlyAvailable(event.target.checked)}
            />
            Sân trống hôm nay
          </label>
          <select
            aria-label="Lọc theo khu vực"
            className="rounded-md border border-solid border-neutral-300 bg-white px-3 py-3 text-body font-body text-default-font outline-none"
            value={area}
            onChange={(event) => setArea(event.target.value)}
          >
            <option value="">Tất cả sân</option>
            {areaNames.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
        </div>
        <div className="grid w-full grid-cols-[360px_minmax(0,1fr)] items-start gap-5 mobile:grid-cols-1">
          <aside className="flex h-[620px] min-h-0 flex-col items-start gap-3 mobile:h-auto">
            <h2 className="w-full shrink-0 text-heading-3 font-heading-3 text-default-font">
              {loading ? "Đang tìm sân..." : `${filtered.length} sân đối tác đã duyệt`}
            </h2>
            <div className="flex min-h-0 w-full flex-1 flex-col gap-4 overflow-y-auto pr-2 mobile:max-h-[460px]">
              {loading ? (
                <p role="status" className="w-full rounded-lg border border-solid border-neutral-border bg-white px-5 py-5 text-body font-body text-neutral-600">
                  Đang tải danh sách sân và khung giờ trống...
                </p>
              ) : error ? (
                <div role="alert" className="flex w-full flex-wrap items-center gap-3 rounded-lg border border-solid border-error-200 bg-white px-5 py-5 text-body font-body text-error-700">
                  <span>{error}</span>
                  <button type="button" className="underline focus-visible:outline-2" onClick={() => setRevision((value) => value + 1)}>
                    Thử lại
                  </button>
                </div>
              ) : filtered.length === 0 ? (
                <p role="status" className="w-full rounded-lg border border-solid border-neutral-border bg-white px-5 py-5 text-body font-body text-neutral-600">
                  {venues.length === 0
                    ? "Chưa có sân đối tác nào được duyệt."
                    : "Không có sân phù hợp với bộ lọc. Hãy thử từ khóa hoặc môn khác."}
                </p>
              ) : (
                filtered.map((venue) => {
                  const hasCoordinates = venue.latitude !== null && venue.longitude !== null;
                  const selected = selectedId === venue.id;
                  return (
                    <article
                      key={venue.id}
                      className={`flex w-full shrink-0 flex-col items-start gap-3 rounded-lg border border-solid bg-white px-5 py-5 ${
                        selected ? "border-brand-600 ring-1 ring-brand-600" : "border-neutral-border"
                      }`}
                    >
                      <span className="w-full text-caption-bold font-caption-bold text-brand-700">
                        Đối tác SportSync
                      </span>
                      <h3 className="w-full text-heading-3 font-heading-3 text-default-font">
                        {venue.name}
                      </h3>
                      <p className="w-full text-body font-body text-neutral-600">
                        {venue.areaName}, {venue.city}
                      </p>
                      <p className="w-full text-caption font-caption text-neutral-600">
                        {venue.address}
                      </p>
                      <p className="w-full text-caption font-caption text-neutral-600">
                        {venue.courtCount} sân · {venue.availableSlotCount > 0
                          ? `${venue.availableSlotCount} khung giờ trống · từ ${formatVnd(venue.minPrice)}`
                          : "Hôm nay chưa có giờ trống"}
                      </p>
                      <div className="flex w-full flex-col gap-2">
                        <Button
                          className="h-10 w-full flex-none"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(venueDetailPath(venue.id));
                          }}
                        >
                          {venue.availableSlotCount > 0 ? "Xem sân và đặt giờ" : "Xem thông tin sân"}
                        </Button>
                        {hasCoordinates && (
                          <Button
                            variant="secondary"
                            className="h-10 w-full flex-none"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedId(venue.id);
                            }}
                          >
                            {selected ? "Đang xem trên bản đồ" : "Xem trên bản đồ"}
                          </Button>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </aside>
          <section className="relative flex min-h-[620px] min-w-[0px] grow shrink-0 basis-0 flex-col items-start gap-4 overflow-hidden rounded-lg border border-solid border-neutral-border bg-[#edf1ed] px-5 py-5 mobile:row-start-1 mobile:min-h-0">
            <div className="flex w-full items-center justify-between gap-3">
              <h2 className="text-heading-3 font-heading-3 text-default-font">
                Đà Nẵng
              </h2>
              <span className="text-caption font-caption text-neutral-600 rounded-sm bg-white px-3 py-2">
                OpenStreetMap
              </span>
            </div>
            <VenueMap
              markers={markers}
              selectedId={selectedId}
              onSelect={setSelectedId}
              emptyMessage={
                loading
                  ? "Đang tải vị trí sân..."
                  : error
                    ? "Không thể tải vị trí sân."
                    : "Chưa có sân đối tác nào có vị trí trên bản đồ."
              }
            />
            <div className="flex w-full flex-wrap gap-3 rounded-md bg-white px-3 py-3 items-stretch">
              <span className="text-caption-bold font-caption-bold text-brand-700">
                Ghim đỏ: Sân đối tác đã đăng ký
              </span>
            </div>
            {!loading && !error && filtered.length > markers.length && (
              <p className="w-full text-caption font-caption text-neutral-600">
                {filtered.length - markers.length} sân chưa định vị được từ địa chỉ. Chủ sân có thể chỉnh ghim trong thông tin cụm sân.
              </p>
            )}
            <p className="w-full text-caption font-caption text-neutral-600">
              Bản đồ hiển thị sân đối tác sau khi quản trị viên duyệt. Bật “Sân trống hôm nay” để xem sân còn giờ đặt.
            </p>
          </section>
        </div>
        <p className="w-full text-caption font-caption text-neutral-600">
          Vị trí sân được tự định vị từ địa chỉ đăng ký qua OpenStreetMap; chủ sân có thể chỉnh ghim nếu cần.
        </p>
      </main>
    </div>
  );
}

export default VenueMapPage;
