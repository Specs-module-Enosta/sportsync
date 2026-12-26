"use client";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/ui/components/Button";
import { AppHeader } from "@/ui/components/AppHeader";
import { formatVnd } from "@/lib/courts-api";
import {
  getPublicVenues,
  todayVietnamVenueDate,
  type PublicVenue,
  type PublicVenueSport,
} from "@/lib/public-venues-api";
import { PUBLIC_SPORTS, isPublicSport } from "@/lib/guest-format";

function GuestVenueMap() {
  const navigate = useNavigate();
  const [today] = useState(todayVietnamVenueDate);
  const [search, setSearch] = useState("");
  const [sport, setSport] = useState<PublicVenueSport | "">("");
  const [area, setArea] = useState("");
  const [venues, setVenues] = useState<PublicVenue[]>([]);
  const [loadedKey, setLoadedKey] = useState("");
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState("");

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

  const areaNames = Array.from(new Set(venues.map((venue) => venue.areaName))).sort((a, b) =>
    a.localeCompare(b, "vi"),
  );
  const query = search.trim().toLowerCase();
  const filtered = venues.filter((venue) => {
    if (sport && !venue.sports.some((item) => item.code === sport)) return false;
    if (area && venue.areaName !== area) return false;
    if (!query) return true;
    return `${venue.name} ${venue.address} ${venue.areaName} ${venue.city}`.toLowerCase().includes(query);
  });

  return (
    <div className="flex h-full w-full flex-col items-start gap-2 bg-page-background">
      <AppHeader mode="guest" />
      <main className="flex w-full max-w-[1440px] flex-col items-start gap-5 px-8 py-6 mx-auto mobile:px-4">
        <h1 className="w-full text-heading-2 font-heading-2 text-default-font">
          Tìm sân tại Đà Nẵng
        </h1>
        <p className="w-full text-body font-body text-neutral-600">
          Khám phá sân trên bản đồ. Chỉ sân đối tác mới hỗ trợ đặt trực tiếp qua
          SportSync.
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
        <div className="w-full items-start gap-5 grid grid-cols-[360px_minmax(0,1fr)] mobile:grid-cols-1">
          <aside className="flex grow shrink-0 basis-0 flex-col items-start gap-4">
            <h2 className="w-full text-heading-3 font-heading-3 text-default-font">
              {loading ? "Đang tìm sân..." : `${filtered.length} sân đối tác hôm nay`}
            </h2>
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
                  ? "Hôm nay chưa có sân đối tác nào có khung giờ trống."
                  : "Không có sân phù hợp với bộ lọc. Hãy thử từ khóa hoặc môn khác."}
              </p>
            ) : (
              filtered.map((venue) => (
                <article
                  key={venue.id}
                  className="flex w-full flex-col items-start gap-3 rounded-lg border border-solid border-neutral-border bg-white px-5 py-5"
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
                    {venue.courtCount} sân · {venue.availableSlotCount} khung giờ trống · từ {formatVnd(venue.minPrice)}
                  </p>
                  <Button
                    className="h-10 w-full flex-none"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/chi-tiet-san-khach?id=${encodeURIComponent(venue.id)}&date=${today}`);
                    }}
                  >
                    Xem sân và đặt giờ
                  </Button>
                </article>
              ))
            )}
          </aside>
          <section className="flex min-w-[0px] grow shrink-0 basis-0 flex-col items-start gap-4 overflow-hidden rounded-lg border border-solid border-neutral-border bg-[#edf1ed] px-5 py-5 relative mobile:row-start-1">
            <div className="flex w-full items-center justify-between gap-3">
              <h2 className="text-heading-3 font-heading-3 text-default-font">
                Đà Nẵng
              </h2>
              <span className="text-caption font-caption text-neutral-600 rounded-sm bg-white px-3 py-2">
                Bản đồ minh họa
              </span>
            </div>
            <div className="flex w-full items-start relative">
              <svg
                className="font-['Inter'] text-[14px] font-[400] leading-[20px] text-default-font w-full h-auto aspect-[8/5]"
                width="1em"
                height="1em"
                viewBox="0 0 800 500"
              >
                <rect x="0" y="0" width="800" height="500" rx="0" ry="0" fill="rgb(237 241 237)" />
                <path
                  d="M520 0c-80 150 90 220-20 500"
                  fill="none"
                  stroke="rgb(168 215 235)"
                  strokeWidth="65"
                  strokeLinecap="butt"
                  strokeLinejoin="miter"
                />
                <path
                  d="M0 80h800M0 180h800M0 300h800M0 410h800M80 0v500M220 0v500M360 0v500M650 0v500M750 0v500"
                  fill="rgb(0 0 0)"
                  stroke="rgb(255 255 255)"
                  strokeWidth="14"
                  strokeLinecap="butt"
                  strokeLinejoin="miter"
                />
                <path
                  d="m0 245 800-120M150 0l250 500"
                  fill="rgb(0 0 0)"
                  stroke="rgb(214 211 189)"
                  strokeWidth="9"
                  strokeLinecap="butt"
                  strokeLinejoin="miter"
                />
                <ellipse cx="340" cy="330" rx="18" ry="18" fill="rgb(37 99 235)" />
                <ellipse cx="340" cy="330" rx="6" ry="6" fill="rgb(255 255 255)" />
                <ellipse cx="180" cy="140" rx="14" ry="14" fill="rgb(100 112 138)" />
                <ellipse cx="660" cy="230" rx="14" ry="14" fill="rgb(100 112 138)" />
              </svg>
            </div>
            <div className="flex w-full flex-wrap gap-3 rounded-md bg-white px-3 py-3 items-stretch">
              <span className="text-caption-bold font-caption-bold text-brand-700">
                Xanh: Sân đối tác
              </span>
            </div>
            <p className="w-full text-caption font-caption text-neutral-600">
              Vùng dành cho Google Maps tương tác khi triển khai. Sơ đồ không
              thể hiện vị trí địa lý chính xác.
            </p>
          </section>
        </div>
        <p className="w-full text-caption font-caption text-neutral-600">
          Bản đồ minh họa, chưa kết nối dữ liệu Google Maps. Danh sách bên trái
          là dữ liệu sân đối tác thật hôm nay. Vị trí trên sơ đồ không dùng để
          chỉ đường.
        </p>
      </main>
    </div>
  );
}

export default GuestVenueMap;
