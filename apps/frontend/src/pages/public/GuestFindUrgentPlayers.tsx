"use client";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";
import { AppHeader } from "@/ui/components/AppHeader";
import { MatchCard } from "@/ui/components/MatchCard";
import { formatVnd } from "@/lib/courts-api";
import { getPublicSos, type PublicSos } from "@/lib/public-discovery-api";
import {
  PUBLIC_SPORTS,
  dayPrefix,
  formatVnTimeRange,
  levelLabel,
  relativeStartLabel,
  sportImage,
  type PublicSportCode,
} from "@/lib/guest-format";

type Radius = 2 | 5 | 10;

const RADIUS_OPTIONS: Radius[] = [2, 5, 10];

function matchSportType(code: string): "badminton" | "pickleball" | "football" {
  if (code === "FOOTBALL") return "football";
  if (code === "PICKLEBALL") return "pickleball";
  return "badminton";
}

function GuestFindUrgentPlayersSos() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState<PublicSos[]>([]);
  const [loadedKey, setLoadedKey] = useState("");
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState("");
  const [sport, setSport] = useState<PublicSportCode | "ALL">("ALL");
  const [radius, setRadius] = useState<Radius>(10);
  const [now, setNow] = useState(() => Date.now());

  const requestKey = `sos|${revision}`;
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    const controller = new AbortController();
    getPublicSos({}, controller.signal)
      .then((items) => {
        if (controller.signal.aborted) return;
        setRequests(items);
        setError("");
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
  }, [requestKey]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const radiusMatched = requests.filter((item) => item.radiusKm <= radius);
  const visible = radiusMatched.filter((item) => sport === "ALL" || item.sportCode === sport);
  const sportCount = (code: PublicSportCode) =>
    radiusMatched.filter((item) => item.sportCode === code).length;

  const allGroups: { key: string; title: string; badge: "error" | "neutral"; items: PublicSos[] }[] = [
    {
      key: "soon",
      title: "Bắt đầu trong 1 giờ tới",
      badge: "error",
      items: visible.filter((item) => Date.parse(item.startsAt) - now <= 60 * 60_000),
    },
    {
      key: "mid",
      title: "Bắt đầu trong 1 – 2 giờ tới",
      badge: "neutral",
      items: visible.filter((item) => {
        const diff = Date.parse(item.startsAt) - now;
        return diff > 60 * 60_000 && diff <= 120 * 60_000;
      }),
    },
    {
      key: "later",
      title: "Bắt đầu sau 2 giờ",
      badge: "neutral",
      items: visible.filter((item) => Date.parse(item.startsAt) - now > 120 * 60_000),
    },
  ];
  const groups = allGroups.filter((group) => group.items.length > 0);

  return (
    <div className="flex h-full w-full flex-col items-start bg-page-background">
      <AppHeader mode="guest" />
      <section
        className="flex w-full flex-col items-start gap-5 bg-neutral-900 px-12 pt-10 pb-8 mobile:px-4 mobile:py-6"
        data-layer-name="SOS Header"
      >
        <div className="flex w-full items-end justify-between gap-6 mobile:flex-col mobile:items-start">
          <div className="flex flex-col items-start gap-2">
            <Badge variant="error">SOS</Badge>
            <h1 className="text-heading-1 font-heading-1 text-white mobile:text-heading-2 mobile:font-heading-2">
              Tìm người gấp SOS – cần thay thế ngay
            </h1>
            <span className="text-body font-body text-neutral-300">
              Có thành viên vắng đột xuất. Đội gần giờ chơi nhất được xếp lên
              đầu.
            </span>
          </div>
          <div className="flex items-center gap-2 rounded-md bg-neutral-800 px-3 py-2">
            <svg
              className="text-body font-body text-accent-300"
              width="1em"
              height="1em"
              viewBox="0 0 24 24"
            >
              <path
                d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7m0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5"
                fill="currentColor"
                fillOpacity="1"
              />
            </svg>
            <span className="text-caption-bold font-caption-bold text-white">
              Khu vực: Đà Nẵng
            </span>
          </div>
        </div>
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2" data-layer-name="Sport Tabs">
            <button
              type="button"
              onClick={() => setSport("ALL")}
              className={`flex h-9 items-center rounded-md px-4 ${sport === "ALL" ? "bg-white" : "border border-solid border-neutral-700"}`}
            >
              <span className={`text-caption-bold font-caption-bold ${sport === "ALL" ? "text-default-font" : "text-neutral-200"}`}>
                Tất cả · {radiusMatched.length}
              </span>
            </button>
            {PUBLIC_SPORTS.map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => setSport(item.code)}
                className={`flex h-9 items-center rounded-md px-4 ${sport === item.code ? "bg-white" : "border border-solid border-neutral-700"}`}
              >
                <span className={`text-caption-bold font-caption-bold ${sport === item.code ? "text-default-font" : "text-neutral-200"}`}>
                  {item.label} · {sportCount(item.code)}
                </span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2" data-layer-name="Distance">
            <span className="text-caption font-caption text-neutral-300">
              Bán kính SOS:
            </span>
            {RADIUS_OPTIONS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setRadius(item)}
                className={`flex h-8 items-center rounded-sm px-3 ${radius === item ? "bg-accent-400" : "border border-solid border-neutral-700"}`}
              >
                <span className={`text-caption-bold font-caption-bold ${radius === item ? "text-neutral-900" : "text-neutral-200"}`}>
                  ≤ {item} km
                </span>
              </button>
            ))}
            <span className="text-caption font-caption text-neutral-300 pl-2">
              Sắp xếp: Sắp bắt đầu trước
            </span>
          </div>
        </div>
      </section>
      <div
        className="flex w-full flex-col items-start gap-8 px-12 py-8 mobile:gap-6 mobile:px-4 mobile:py-5"
        data-layer-name="Body"
      >
        <div
          className="flex w-full items-center justify-between rounded-xl border border-solid border-error-100 bg-error-50 px-5 py-4 gap-4 mobile:flex-col mobile:items-start"
          data-layer-name="Organizer Banner"
        >
          <div className="flex flex-col items-start gap-1">
            <span className="text-body-bold font-body-bold text-default-font">
              Đội của bạn thiếu người?
            </span>
            <span className="text-caption font-caption text-error-700">
              Đăng tin tìm người gấp SOS để người chơi quanh sân nhận được thông
              báo.
            </span>
          </div>
          <Button
            variant="primary"
            onClick={(e) => { e.stopPropagation(); navigate("/dang-nhap"); }}
          >
            Đăng nhập để đăng SOS
          </Button>
        </div>

        {loading ? (
          <p role="status" className="w-full rounded-xl border border-neutral-border bg-white p-8 text-center text-body text-subtext-color">
            Đang tải danh sách tin SOS...
          </p>
        ) : error ? (
          <div role="alert" className="flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border border-error-100 bg-error-50 p-5 text-body text-error-700">
            <span>{error}</span>
            <Button variant="secondary" size="small" onClick={() => setRevision((value) => value + 1)}>
              Thử lại
            </Button>
          </div>
        ) : visible.length === 0 ? (
          <p role="status" className="w-full rounded-xl border border-neutral-border bg-white p-8 text-center text-body text-subtext-color">
            {requests.length === 0
              ? "Hiện chưa có tin tìm người gấp SOS nào."
              : "Không có tin SOS phù hợp với môn hoặc bán kính đã chọn. Hãy thử bộ lọc khác."}
          </p>
        ) : (
          groups.map((group) => (
            <div
              key={group.key}
              className="flex w-full flex-col items-start gap-4"
              data-layer-name={`Group ${group.key}`}
            >
              <div className="flex items-center gap-2">
                <span className="text-heading-3 font-heading-3 text-default-font">
                  {group.title}
                </span>
                <Badge variant={group.badge}>
                  {group.items.length} đội
                </Badge>
              </div>
              <div className="w-full gap-5 grid grid-cols-3 items-stretch mobile:gap-4 mobile:grid-cols-1 mobile:items-stretch">
                {group.items.map((item) => (
                  <MatchCard
                    key={item.id}
                    image={sportImage(item.sportCode)}
                    sportType={matchSportType(item.sportCode)}
                    status="sos"
                    statusLabel={relativeStartLabel(item.startsAt, now)}
                    sport={item.sportName}
                    skill={levelLabel(item.minLevel, item.maxLevel)}
                    title={`${item.sportName} tại ${item.venueName} cần ${item.neededPlayers} người`}
                    venue={`${item.venueName} · ${item.areaName}, ${item.city}`}
                    dateTime={`${dayPrefix(item.startsAt, now)} · ${formatVnTimeRange(item.startsAt, item.endsAt)}`}
                    players={`${item.activePlayers}/${item.maxPlayers} người`}
                    spotsLeft={`Cần ${item.neededPlayers} người`}
                    fee={`${formatVnd(item.depositAmount)}/người`}
                    organizer={`Đội trưởng: ${item.hostName || "Đang cập nhật"}`}
                    fill={item.neededPlayers <= 1 ? "almost" : "half"}
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/chi-tiet-doi-khach?id=${encodeURIComponent(item.matchRoomId)}`);
                    }}
                  />
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default GuestFindUrgentPlayersSos;
