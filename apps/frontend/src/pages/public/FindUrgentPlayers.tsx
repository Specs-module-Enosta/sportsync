"use client";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";
import { MatchCard } from "@/ui/components/MatchCard";
import { formatVnd } from "@/lib/courts-api";
import { getPublicSos, type PublicSos } from "@/lib/public-discovery-api";
import {
  PUBLIC_SPORTS, dayPrefix, formatVnTimeRange, levelLabel, relativeStartLabel,
  sportImage, type PublicSportCode,
} from "@/lib/guest-format";

type Radius = 2 | 5 | 10;
type Position = { lat: number; lng: number };

const RADIUS_OPTIONS: Radius[] = [2, 5, 10];

function matchSportType(code: string): "badminton" | "pickleball" | "football" {
  if (code === "FOOTBALL") return "football";
  if (code === "PICKLEBALL") return "pickleball";
  return "badminton";
}

export default function FindUrgentPlayersSos() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState<PublicSos[]>([]);
  const [sport, setSport] = useState<PublicSportCode | "ALL">("ALL");
  const [radius, setRadius] = useState<Radius>(5);
  const [position, setPosition] = useState<Position | null>(null);
  const [locationBusy, setLocationBusy] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [loadedKey, setLoadedKey] = useState("");
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState("");
  const [now, setNow] = useState(() => Date.now());

  const requestKey = `${position?.lat ?? ""}|${position?.lng ?? ""}|${position ? radius : ""}|${revision}`;
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    const controller = new AbortController();
    getPublicSos(position ? { ...position, radius } : {}, controller.signal)
      .then((items) => {
        if (controller.signal.aborted) return;
        setRequests(items);
        setError("");
        setNow(Date.now());
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setRequests([]);
        setError(cause instanceof Error ? cause.message : "Không thể tải tin SOS.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadedKey(requestKey);
      });
    return () => controller.abort();
  }, [requestKey, position, radius]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  function requestLocation() {
    if (!navigator.geolocation) {
      setLocationError("Trình duyệt không hỗ trợ định vị. Bạn vẫn có thể xem tất cả tin SOS.");
      return;
    }
    setLocationBusy(true);
    setLocationError("");
    navigator.geolocation.getCurrentPosition(
      (coords) => {
        setPosition({ lat: coords.coords.latitude, lng: coords.coords.longitude });
        setLocationBusy(false);
      },
      () => {
        setPosition(null);
        setLocationError("Không lấy được vị trí. Bạn vẫn có thể xem tất cả tin SOS.");
        setLocationBusy(false);
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    );
  }

  const visible = requests.filter((item) =>
    (sport === "ALL" || item.sportCode === sport) &&
    Date.parse(item.startsAt) > now && Date.parse(item.cutoffAt) > now);
  const groups = [
    { key: "soon", title: "Bắt đầu trong 1 giờ tới", badge: "error" as const,
      items: visible.filter((item) => Date.parse(item.startsAt) - now <= 60 * 60_000) },
    { key: "mid", title: "Bắt đầu trong 1 – 2 giờ tới", badge: "neutral" as const,
      items: visible.filter((item) => {
        const diff = Date.parse(item.startsAt) - now;
        return diff > 60 * 60_000 && diff <= 120 * 60_000;
      }) },
    { key: "later", title: "Bắt đầu sau 2 giờ", badge: "neutral" as const,
      items: visible.filter((item) => Date.parse(item.startsAt) - now > 120 * 60_000) },
  ].filter((group) => group.items.length > 0);

  return (
    <div className="flex min-h-full w-full flex-col bg-page-background">
      <AppHeader mode="player" />
      <section className="flex w-full flex-col gap-5 bg-neutral-900 px-12 py-8 mobile:px-4 mobile:py-6">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex flex-col items-start gap-2">
            <Badge variant="error">SOS</Badge>
            <h1 className="text-heading-1 font-heading-1 text-white mobile:text-heading-2 mobile:font-heading-2">
              Tìm người gấp SOS
            </h1>
            <p className="text-body font-body text-neutral-300">
              Tin tìm người đang mở, xếp theo giờ bắt đầu sớm nhất.
            </p>
          </div>
          <div className="flex flex-col items-start gap-2">
            {position ? (
              <span className="text-caption-bold font-caption-bold text-white">Đang lọc theo vị trí của bạn</span>
            ) : (
              <span className="text-caption font-caption text-neutral-300">Chưa dùng vị trí · đang xem tất cả khu vực</span>
            )}
            <button type="button" disabled={locationBusy} onClick={requestLocation}
              className="rounded-md border border-neutral-500 px-3 py-2 text-caption-bold font-caption-bold text-white hover:bg-neutral-800 disabled:opacity-60">
              {locationBusy ? "Đang lấy vị trí..." : position ? "Cập nhật vị trí" : "Dùng vị trí của tôi"}
            </button>
            {locationError && <span role="alert" className="text-caption text-warning-200">{locationError}</span>}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2" aria-label="Lọc theo môn thể thao">
            {([{ code: "ALL", label: "Tất cả" }, ...PUBLIC_SPORTS] as const).map((item) => (
              <button key={item.code} type="button" aria-pressed={sport === item.code}
                onClick={() => setSport(item.code)}
                className={`rounded-md px-4 py-2 text-caption-bold font-caption-bold ${sport === item.code
                  ? "bg-white text-default-font" : "border border-neutral-700 text-neutral-200 hover:bg-neutral-800"}`}>
                {item.label} · {item.code === "ALL" ? requests.length : requests.filter((request) => request.sportCode === item.code).length}
              </button>
            ))}
          </div>
          {position && (
            <div className="flex flex-wrap items-center gap-2" aria-label="Lọc theo khoảng cách">
              <span className="text-caption text-neutral-300">Cách bạn:</span>
              {RADIUS_OPTIONS.map((value) => (
                <button key={value} type="button" aria-pressed={radius === value}
                  onClick={() => setRadius(value)}
                  className={`rounded-md px-3 py-2 text-caption-bold font-caption-bold ${radius === value
                    ? "bg-accent-400 text-neutral-900" : "border border-neutral-700 text-neutral-200 hover:bg-neutral-800"}`}>
                  ≤ {value} km
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <main className="flex w-full flex-col gap-8 px-12 py-8 mobile:px-4 mobile:py-5">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-error-100 bg-error-50 px-5 py-4">
          <div>
            <h2 className="text-body-bold font-body-bold text-default-font">Đội của bạn thiếu người?</h2>
            <p className="text-caption font-caption text-error-700">Đội trưởng có thể đăng tin SOS cho đội đang mở.</p>
          </div>
          <Button variant="dark" onClick={() => navigate("/nguoi-choi/dang-tim-nguoi-gap-sos")}>
            Đăng tìm người gấp SOS
          </Button>
        </div>

        {loading ? (
          <p role="status" className="rounded-xl border border-neutral-border bg-white p-8 text-center text-body text-subtext-color">
            Đang tải danh sách tin SOS...
          </p>
        ) : error ? (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-error-100 bg-error-50 p-5 text-body text-error-700">
            <span>{error}</span>
            <Button variant="secondary" size="small" onClick={() => setRevision((value) => value + 1)}>Thử lại</Button>
          </div>
        ) : visible.length === 0 ? (
          <p role="status" className="rounded-xl border border-neutral-border bg-white p-8 text-center text-body text-subtext-color">
            {requests.length === 0 ? "Hiện chưa có tin tìm người gấp SOS phù hợp."
              : "Không có tin SOS phù hợp với môn đã chọn. Hãy thử bộ lọc khác."}
          </p>
        ) : groups.map((group) => (
          <section key={group.key} className="flex w-full flex-col gap-4">
            <h2 className="flex items-center gap-2 text-heading-3 font-heading-3 text-default-font">
              {group.title} <Badge variant={group.badge}>{group.items.length} đội</Badge>
            </h2>
            <div className="grid w-full grid-cols-3 items-stretch gap-5 max-lg:grid-cols-2 mobile:grid-cols-1">
              {group.items.map((item) => (
                <MatchCard key={item.id}
                  image={sportImage(item.sportCode)}
                  sportType={matchSportType(item.sportCode)}
                  status="sos"
                  statusLabel={relativeStartLabel(item.startsAt, now)}
                  sport={item.sportName}
                  skill={levelLabel(item.minLevel, item.maxLevel)}
                  title={`${item.sportName} tại ${item.venueName} cần ${Math.min(item.neededPlayers, item.maxPlayers - item.activePlayers)} người`}
                  venue={`${item.venueName} · ${item.areaName}, ${item.city}${item.distanceKm !== null ? ` · ${item.distanceKm.toLocaleString("vi-VN")} km` : ""}`}
                  dateTime={`${dayPrefix(item.startsAt, now)} · ${formatVnTimeRange(item.startsAt, item.endsAt)}`}
                  players={`${item.activePlayers}/${item.maxPlayers} người`}
                  spotsLeft={`Cần ${Math.min(item.neededPlayers, item.maxPlayers - item.activePlayers)} người`}
                  fee={`${formatVnd(item.depositAmount)}/người`}
                  organizer={`Đội trưởng: ${item.hostName || "Đang cập nhật"}`}
                  fill={item.maxPlayers - item.activePlayers <= 1 ? "almost" : "half"}
                  onClick={() => navigate(`/xac-nhan-tham-gia-doi?matchId=${encodeURIComponent(item.matchRoomId)}`)}
                />
              ))}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}
