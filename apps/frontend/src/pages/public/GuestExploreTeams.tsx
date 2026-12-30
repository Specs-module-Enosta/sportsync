"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { formatVnd } from "@/lib/courts-api";
import {
  getPublicSos,
  getPublicTeams,
  type PublicSos,
  type PublicTeam,
} from "@/lib/public-discovery-api";
import {
  PUBLIC_SPORTS,
  dayPrefix,
  formatVnShortDate,
  formatVnTimeRange,
  isPublicSport,
  levelLabel,
  relativeStartLabel,
  sportBadgeClass,
  sportBannerImage,
  sportImage,
  type PublicSportCode,
} from "@/lib/guest-format";

const SPORT_CARDS: {
  code: PublicSportCode;
  badge: string;
  label: string;
  description: string;
  overlayClass: string;
}[] = [
  {
    code: "BADMINTON",
    badge: "CẦU LÔNG",
    label: "Cầu lông",
    description: "Tìm bạn đánh đôi hoặc giao lưu",
    overlayClass: "bg-gradient-to-t from-[#191547]/90 via-[#24205b]/55 to-[#24205b]/20",
  },
  {
    code: "PICKLEBALL",
    badge: "PICKLEBALL",
    label: "Pickleball",
    description: "Khám phá cộng đồng đang lớn lên",
    overlayClass: "bg-gradient-to-t from-[#052c38]/90 via-[#073d4c]/55 to-[#073d4c]/20",
  },
  {
    code: "FOOTBALL",
    badge: "BÓNG ĐÁ",
    label: "Bóng đá",
    description: "Ghép đội, lấp đầy đội hình",
    overlayClass: "bg-gradient-to-t from-[#042b22]/90 via-[#063c30]/55 to-[#063c30]/20",
  },
];

function GuestExploreTeams() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const search = (searchParams.get("search") ?? "").trim().slice(0, 100);
  const rawSport = searchParams.get("sport");
  const sport = isPublicSport(rawSport) ? rawSport : undefined;
  const [searchInput, setSearchInput] = useState(search);
  const bannerImage = sportImage(sport ?? "BADMINTON");

  const [teams, setTeams] = useState<PublicTeam[]>([]);
  const [teamsLoadedKey, setTeamsLoadedKey] = useState("");
  const [teamsRevision, setTeamsRevision] = useState(0);
  const [teamsError, setTeamsError] = useState("");
  const teamsKey = `${search}|${sport ?? ""}|${teamsRevision}`;
  const teamsLoading = teamsLoadedKey !== teamsKey;

  const [sos, setSos] = useState<PublicSos[]>([]);
  const [sosLoadedKey, setSosLoadedKey] = useState("");
  const [sosRevision, setSosRevision] = useState(0);
  const [sosError, setSosError] = useState("");
  const sosKey = `sos|${sosRevision}`;
  const sosLoading = sosLoadedKey !== sosKey;

  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    getPublicTeams({ search: search || undefined, sport }, controller.signal)
      .then((items) => {
        if (controller.signal.aborted) return;
        setTeams(items);
        setTeamsError("");
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setTeams([]);
        setTeamsError(cause instanceof Error ? cause.message : "Không thể tải danh sách đội.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setTeamsLoadedKey(teamsKey);
      });
    return () => controller.abort();
  }, [search, sport, teamsKey]);

  useEffect(() => {
    const controller = new AbortController();
    getPublicSos({}, controller.signal)
      .then((items) => {
        if (controller.signal.aborted) return;
        setSos(items);
        setSosError("");
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setSos([]);
        setSosError(cause instanceof Error ? cause.message : "Không thể tải tin SOS.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setSosLoadedKey(sosKey);
      });
    return () => controller.abort();
  }, [sosKey]);

  function applyFilters(next: { search: string; sport: PublicSportCode | undefined }) {
    const params = new URLSearchParams();
    const nextSearch = next.search.trim().slice(0, 100);
    if (nextSearch) params.set("search", nextSearch);
    if (next.sport) params.set("sport", next.sport);
    setSearchParams(params, { replace: true });
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    applyFilters({ search: searchInput, sport });
  }

  function toggleSport(next?: PublicSportCode) {
    applyFilters({ search: searchInput, sport: next });
  }

  const sosPreview = sos.slice(0, 3);

  return (
    <div
      className="flex w-full flex-col items-start bg-[#f7f9fc] min-h-full font-['Inter']"
    >
      <AppHeader mode="guest" />
      <main
        className="flex w-full flex-col items-start gap-14 px-10 py-9 mobile:gap-9 mobile:px-4 mobile:py-5"
      >
        <section
          className="flex min-h-[400px] w-full flex-col items-start justify-center overflow-hidden rounded-[32px] bg-[#0b1120] px-14 py-12 relative mobile:min-h-[360px] mobile:flex-none mobile:px-6 mobile:py-8"
        >
          <img key={bannerImage} src={bannerImage} alt="" aria-hidden="true" className="pointer-events-none absolute right-0 top-0 h-full w-[38%] rounded-r-[32px] object-cover mobile:relative mobile:order-last mobile:mt-6 mobile:h-[150px] mobile:w-full mobile:rounded-2xl" />
          <div
            className="flex h-[430px] w-[430px] flex-none items-start rounded-full border border-solid border-[#19c5d94d] absolute -right-12 -top-20 z-[1] shrink mobile:hidden mobile:shrink"
          />
          <span
            className="relative z-10 font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[20px] text-[#74e6f4] rounded-full border border-white/15 bg-white/5 px-4 py-2"
          >
            Cộng đồng thể thao Đà Nẵng · Xem công khai
          </span>
          <h1
            className="relative z-10 w-[65%] max-w-[760px] font-['Be_Vietnam_Pro'] text-[58px] font-[800] leading-[60.32px] tracking-tight text-white mt-7 mobile:w-full mobile:text-[38px] mobile:leading-[41.04px]"
          >
            Thêm một trận hay. Thêm vài người bạn mới.
          </h1>
          <p
            className="relative z-10 w-[65%] max-w-[720px] font-['Be_Vietnam_Pro'] text-[18px] font-[400] leading-[28px] text-[#d2d9e5] mt-6 mobile:w-full mobile:text-[16px] mobile:leading-[28px] mobile:tracking-normal"
          >
            Tìm đội cầu lông, Pickleball và bóng đá quanh thành phố. Chỉ hiển
            thị địa điểm đã được xác minh.
          </p>
          <form
            className="relative z-10 flex w-[65%] max-w-[850px] items-center gap-3 mt-8 mobile:w-full mobile:flex-col mobile:items-stretch"
            onSubmit={submitSearch}
          >
            <div
              className="flex h-[60px] items-center gap-3 rounded-2xl bg-white px-5 min-w-0 flex-1"
            >
              <span
                className="font-['Be_Vietnam_Pro'] text-[22px] font-[400] leading-[33px] text-[#175bd8]"
              >
                ⌕
              </span>
              <input
                aria-label="Tìm môn, đội hoặc địa điểm"
                className="font-['Be_Vietnam_Pro'] text-[16px] font-[400] leading-[24px] text-[#101828] flex-1 min-w-0 bg-transparent outline-none placeholder:text-[#98a2b3]"
                placeholder="Tìm môn, đội hoặc địa điểm"
                maxLength={100}
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                type="search"
              />
              <span
                className="font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] text-[#344054] border-l border-[#e5e7eb] pl-4"
              >
                ⌖ Đà Nẵng
              </span>
            </div>
            <button
              type="submit"
              className="h-[60px] font-['Be_Vietnam_Pro'] text-[16px] font-[700] leading-[24px] text-white flex items-center justify-center rounded-2xl bg-[#2888f0] px-8 cursor-pointer"
            >
              Tìm đội ngay
            </button>
          </form>
          <div
            className="relative z-10 flex w-[65%] flex-wrap items-center justify-center gap-3 mt-5 mobile:w-full"
            data-layer-name="Quick Entry Actions"
          >
            <button
              type="button"
              className="font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[20px] text-[#67e5f5] rounded-full border border-white/20 bg-white/10 px-4 py-2 cursor-pointer"
              onClick={() => navigate("/dang-nhap")}
            >
              ＋ Tạo đội mới
            </button>
            <button
              type="button"
              className="font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[20px] text-white rounded-full bg-error-600 px-4 py-2 cursor-pointer"
              onClick={() => navigate("/tim-nguoi-gap-sos-khach")}
            >
              Tìm người gấp SOS
            </button>
            <button
              type="button"
              className="font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[20px] text-white rounded-full border border-white/20 bg-white/10 px-4 py-2 cursor-pointer"
              onClick={() => navigate("/san-doi-tac")}
            >
              Sân đối tác Đà Nẵng
            </button>
          </div>
        </section>

        <section className="flex w-full flex-col items-start gap-6">
          <div
            className="flex w-full items-end justify-between gap-4 mobile:flex-col mobile:items-start"
          >
            <div className="flex flex-col items-start">
              <p
                className="grow shrink-0 basis-0 font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[20px] text-[#175bd8]"
              >
                Chọn môn của bạn
              </p>
              <h2
                className="grow shrink-0 basis-0 font-['Be_Vietnam_Pro'] text-[36px] font-[700] leading-[45px] tracking-tight text-[#101828] mt-2 mobile:text-[28px] mobile:leading-[35px]"
              >
                Ra sân theo cách bạn thích
              </h2>
            </div>
            <span
              className="font-['Be_Vietnam_Pro'] text-[16px] font-[400] leading-[24px] text-[#475467]"
            >
              Đà Nẵng · 3 môn thể thao
            </span>
          </div>
          <div
            className="w-full gap-5 grid grid-cols-3 items-stretch mobile:grid-cols-1 mobile:items-stretch"
          >
            {SPORT_CARDS.map((card) => (
              <button
                key={card.code}
                type="button"
                aria-pressed={sport === card.code}
                onClick={() => toggleSport(sport === card.code ? undefined : card.code)}
                className={`flex min-h-[240px] flex-col items-start justify-end overflow-hidden rounded-[28px] px-7 py-7 relative text-left text-white cursor-pointer ${sport === card.code ? "ring-4 ring-[#2888f0] ring-offset-2" : ""}`}
              >
                <img
                  alt=""
                  className="w-full flex-none h-full object-cover absolute inset-0"
                  src={sportImage(card.code)}
                />
                <div className={`flex items-start absolute inset-0 ${card.overlayClass}`} />
                <div className="flex flex-col items-start relative z-10">
                  <span
                    className="font-['Be_Vietnam_Pro'] text-[12px] font-[700] leading-[16px] tracking-[0.05000000000000001em] text-white rounded-lg bg-white/20 px-3 py-1.5"
                  >
                    {card.badge}
                  </span>
                  <h3
                    className="font-['Be_Vietnam_Pro'] text-[30px] font-[700] leading-[45px] text-white mt-6"
                  >
                    {card.label}
                  </h3>
                  <p
                    className="font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] mt-1.5 text-white/90"
                  >
                    {card.description}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>

        <section
          className="flex w-full flex-col items-start gap-5 rounded-[28px] bg-[#fff5f5] px-7 py-6 border border-solid border-error-200 mobile:px-4 mobile:py-5"
          data-layer-name="SOS Matches Section"
        >
          <div className="flex w-full flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col items-start gap-1.5">
              <div className="flex items-center gap-2">
                <span
                  className="font-['Be_Vietnam_Pro'] text-[11px] font-[700] leading-[16px] text-white rounded-full bg-error-600 px-2.5 py-0.5"
                >
                  SOS KHẨN CẤP
                </span>
                <span
                  className="font-['Be_Vietnam_Pro'] text-[12px] font-[600] leading-[18px] text-error-700"
                >
                  Tin đang mở · Đà Nẵng
                </span>
              </div>
              <h2
                className="font-['Be_Vietnam_Pro'] text-[26px] font-[700] leading-[34px] text-neutral-900 mobile:text-[22px] mobile:leading-[28px] mobile:tracking-normal"
              >
                Tìm người gấp SOS · Thiếu thành viên
              </h2>
              <p
                className="font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] text-neutral-600"
              >
                Có thành viên vắng đột xuất. Nhận slot ngay để giữ chỗ vào sân
                kịp giờ.
              </p>
            </div>
            <button
              type="button"
              className="font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[20px] text-error-700 rounded-full border border-solid border-error-200 bg-white px-4 py-2 cursor-pointer"
              onClick={() => navigate("/tim-nguoi-gap-sos-khach")}
            >
              {sosLoading ? "Đang tải tin SOS..." : `Xem tất cả ${sos.length} đội SOS →`}
            </button>
          </div>
          {sosLoading ? (
            <p role="status" className="w-full rounded-2xl bg-white px-5 py-5 font-['Be_Vietnam_Pro'] text-[14px] text-neutral-600">
              Đang tải tin tìm người gấp SOS...
            </p>
          ) : sosError ? (
            <div role="alert" className="flex w-full flex-wrap items-center gap-3 rounded-2xl bg-white px-5 py-4 font-['Be_Vietnam_Pro'] text-[14px] text-error-700">
              <span>{sosError}</span>
              <button type="button" className="underline" onClick={() => setSosRevision((value) => value + 1)}>
                Thử lại
              </button>
            </div>
          ) : sosPreview.length === 0 ? (
            <p role="status" className="w-full rounded-2xl bg-white px-5 py-5 font-['Be_Vietnam_Pro'] text-[14px] text-neutral-600">
              Hiện chưa có đội nào đăng tin tìm người gấp SOS.
            </p>
          ) : (
            <div
              className="w-full gap-4 grid grid-cols-3 items-stretch mobile:grid-cols-1"
              data-layer-name="SOS Cards Grid"
            >
              {sosPreview.map((item) => {
                const detailPath = `/chi-tiet-doi-khach?id=${encodeURIComponent(item.matchRoomId)}`;
                return (
                  <div
                    key={item.id}
                    className="flex flex-col items-start justify-between rounded-2xl bg-white px-5 py-5 shadow-sm gap-4 border border-solid border-error-200"
                  >
                    <div className="flex flex-col items-start gap-2.5 w-full">
                      <div className="flex w-full items-center justify-between gap-2">
                        <span
                          className="font-['Be_Vietnam_Pro'] text-[11px] font-[700] leading-[16px] text-error-700 rounded-full bg-error-50 px-2.5 py-1"
                        >
                          {relativeStartLabel(item.startsAt, now)}
                        </span>
                        <span
                          className="font-['Be_Vietnam_Pro'] text-[12px] font-[600] leading-[18px] text-neutral-600"
                        >
                          {item.sportName}
                        </span>
                      </div>
                      <span
                        className="font-['Be_Vietnam_Pro'] text-[16px] font-[700] leading-[22px] text-neutral-900"
                      >
                        {item.sportName} tại {item.venueName} cần {item.neededPlayers} người
                      </span>
                      <span
                        className="font-['Be_Vietnam_Pro'] text-[13px] font-[400] leading-[18px] text-neutral-600"
                      >
                        {item.venueName} · {item.areaName}, {item.city}
                      </span>
                      <span
                        className="font-['Be_Vietnam_Pro'] text-[13px] font-[500] leading-[18px] text-neutral-800"
                      >
                        {dayPrefix(item.startsAt, now)} · {formatVnTimeRange(item.startsAt, item.endsAt)}
                      </span>
                    </div>
                    <div
                      className="flex items-center justify-between border-t border-solid border-neutral-100 pt-3 w-full"
                    >
                      <div className="flex flex-col items-start">
                        <span
                          className="font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-neutral-900"
                        >
                          {formatVnd(item.depositAmount)}/người
                        </span>
                        <span
                          className="font-['Be_Vietnam_Pro'] text-[12px] font-[600] leading-[16px] text-error-700"
                        >
                          {item.activePlayers}/{item.maxPlayers} người · Cần {item.neededPlayers} người
                        </span>
                      </div>
                      <button
                        type="button"
                        className="font-['Be_Vietnam_Pro'] text-[13px] font-[600] leading-[18px] text-white rounded-full bg-error-600 px-3.5 py-2 cursor-pointer"
                        onClick={() => navigate(detailPath)}
                      >
                        Nhận slot
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="flex w-full flex-col items-start gap-6">
          <div
            className="flex w-full items-end justify-between gap-4 mobile:flex-col mobile:items-start"
          >
            <div className="flex flex-col items-start">
              <p
                className="grow shrink-0 basis-0 font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[20px] text-[#175bd8]"
              >
                Được tổ chức tại Đà Nẵng
              </p>
              <h2
                className="grow shrink-0 basis-0 font-['Be_Vietnam_Pro'] text-[36px] font-[700] leading-[45px] tracking-tight text-[#101828] mt-2 mobile:text-[28px] mobile:leading-[35px]"
              >
                Đội đang tìm thêm người
              </h2>
              <p
                className="grow shrink-0 basis-0 font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] text-[#667085] mt-2"
              >
                Chọn đội phù hợp và đăng nhập để giữ chỗ tham gia.
              </p>
            </div>
            <span
              className="font-['Be_Vietnam_Pro'] text-[12px] font-[600] leading-[16px] text-[#175bd8] rounded-full bg-[#eef4ff] px-3 py-1.5"
            >
              {teamsLoading ? "Đang tải đội..." : teamsError ? "Không tải được đội" : `${teams.length} đội phù hợp · Đà Nẵng`}
            </span>
          </div>
          <div className="flex w-full flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => toggleSport(undefined)}
              className={`font-['Be_Vietnam_Pro'] text-[14px] leading-[20px] rounded-xl px-4 py-2 cursor-pointer ${sport === undefined ? "font-[600] text-white bg-[#175bd8]" : "font-[400] text-[#344054] border border-[#e5e7eb] bg-white"}`}
            >
              Tất cả
            </button>
            {PUBLIC_SPORTS.map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => toggleSport(item.code)}
                className={`font-['Be_Vietnam_Pro'] text-[14px] leading-[20px] rounded-xl px-4 py-2 cursor-pointer ${sport === item.code ? "font-[600] text-white bg-[#175bd8]" : "font-[400] text-[#344054] border border-[#e5e7eb] bg-white"}`}
              >
                {item.label}
              </button>
            ))}
          </div>
          {teamsLoading ? (
            <p role="status" className="w-full rounded-3xl border border-solid border-[#e4e7ec] bg-white px-5 py-8 font-['Be_Vietnam_Pro'] text-[14px] text-[#475467]">
              Đang tải danh sách đội đang mở...
            </p>
          ) : teamsError ? (
            <div role="alert" className="flex w-full flex-wrap items-center gap-3 rounded-3xl border border-error-200 bg-white px-5 py-6 font-['Be_Vietnam_Pro'] text-[14px] text-error-700">
              <span>{teamsError}</span>
              <button type="button" className="underline" onClick={() => setTeamsRevision((value) => value + 1)}>
                Thử lại
              </button>
            </div>
          ) : teams.length === 0 ? (
            <p role="status" className="w-full rounded-3xl border border-solid border-[#e4e7ec] bg-white px-5 py-8 font-['Be_Vietnam_Pro'] text-[14px] text-[#475467]">
              Chưa có đội nào đang mở phù hợp. Hãy thử môn khác hoặc xóa bộ lọc tìm kiếm.
            </p>
          ) : (
            <div
              className="w-full gap-5 grid grid-cols-2 items-stretch mobile:grid-cols-1 mobile:items-stretch"
            >
              {teams.map((team) => {
                const detailPath = `/chi-tiet-doi-khach?id=${encodeURIComponent(team.id)}`;
                const spotsLeft = Math.max(0, team.maxPlayers - team.activePlayers);
                return (
                  <article
                    key={team.id}
                    className="flex flex-col items-start overflow-hidden rounded-3xl border border-solid border-[#e4e7ec] bg-white cursor-pointer"
                    onClick={() => navigate(detailPath)}
                  >
                    <img
                      alt=""
                      className="h-[210px] w-full flex-none object-cover"
                      src={sportImage(team.sportCode)}
                    />
                    <div className="flex grow shrink-0 basis-0 flex-col items-start gap-3 px-5 py-5">
                      <div className="flex w-full items-center justify-between">
                        <span
                          className={`font-['Be_Vietnam_Pro'] text-[12px] font-[700] leading-[16px] rounded-lg px-3 py-1 ${sportBadgeClass(team.sportCode)}`}
                        >
                          {team.sportName} · {levelLabel(team.minLevel, team.maxLevel)}
                        </span>
                        <span
                          className="font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-[#101828]"
                        >
                          {formatVnd(team.depositAmount)}/người
                        </span>
                      </div>
                      <h3
                        className="w-full font-['Be_Vietnam_Pro'] text-[20px] font-[700] leading-[28px] text-[#101828]"
                      >
                        {team.sportName} tại {team.venueName}
                      </h3>
                      <p
                        className="w-full font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] text-[#475467]"
                      >
                        {formatVnShortDate(team.startsAt)} · {formatVnTimeRange(team.startsAt, team.endsAt)}
                      </p>
                      <p
                        className="w-full font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] text-[#475467]"
                      >
                        {team.courtName} · {team.areaName}, {team.city}
                      </p>
                      <div
                        className="flex w-full items-center justify-between border-t border-solid border-[#eaecf0] pt-4"
                      >
                        <span
                          className="font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] text-[#475467]"
                        >
                          {team.activePlayers}/{team.maxPlayers} người · Còn {spotsLeft} chỗ
                        </span>
                        <button
                          type="button"
                          className="font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-white rounded-xl bg-[#175bd8] px-4 py-2 cursor-pointer"
                          onClick={(event) => {
                            event.stopPropagation();
                            navigate(detailPath);
                          }}
                        >
                          Tham gia
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
          <div className="flex w-full flex-col gap-6 rounded-[28px] bg-[#0b1120] px-8 py-8 text-white mobile:px-5 mobile:py-6">
            <div className="flex w-full items-center justify-between gap-6 mobile:flex-col mobile:items-start">
              <div className="flex min-w-0 flex-1 flex-col items-start">
                <h2 className="font-['Be_Vietnam_Pro'] text-[24px] font-[700] leading-[32px] text-white">
                  Một cộng đồng tốt bắt đầu từ một buổi chơi vui.
                </h2>
                <p className="mt-2 font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] text-[#d2d9e5]">
                  Hẹn sân, chia sẻ chi phí rõ ràng và gặp thêm người cùng đam mê
                  tại Đà Nẵng.
                </p>
              </div>
              <button
                type="button"
                className="shrink-0 rounded-xl bg-[#2888f0] px-5 py-3 font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-white cursor-pointer"
                onClick={() => navigate("/dang-nhap")}
              >
                Tạo đội của bạn
              </button>
            </div>
            <img key={bannerImage} src={sportBannerImage(sport)} alt="" aria-hidden="true" className="h-[180px] w-full rounded-2xl object-cover mobile:h-[150px]" />
          </div>
        </section>
      </main>
    </div>
  );
}

export default GuestExploreTeams;
