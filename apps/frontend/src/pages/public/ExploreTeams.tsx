import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Badge } from "@/ui/components/Badge";
import { VenueCard } from "@/ui/components/VenueCard";
import { formatVnd } from "@/lib/courts-api";
import { sportBannerImage } from "@/lib/guest-format";
import { formatVietnamDateTime, getOpenMatches, type OpenMatch } from "@/lib/matches-api";
import { getPublicSos, type PublicSos } from "@/lib/public-discovery-api";
import {
  getPublicVenues,
  todayVietnamVenueDate,
  type PublicVenue,
  type PublicVenueSport,
} from "@/lib/public-venues-api";

interface SportCardItem {
  code: PublicVenueSport;
  badge: string;
  label: string;
  description: string;
  image: string;
  overlayClass: string;
  variant: "badminton" | "pickleball" | "football";
}

const SPORT_CARDS: SportCardItem[] = [
  {
    code: "BADMINTON",
    badge: "CẦU LÔNG",
    label: "Cầu lông",
    description: "Tìm bạn đánh đôi hoặc giao lưu",
    image:
      "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=1200&q=80&auto=format&fit=crop",
    overlayClass: "bg-gradient-to-t from-[#191547]/90 via-[#24205b]/55 to-[#24205b]/20",
    variant: "badminton",
  },
  {
    code: "PICKLEBALL",
    badge: "PICKLEBALL",
    label: "Pickleball",
    description: "Khám phá cộng đồng đang lớn lên",
    image:
      "https://images.unsplash.com/photo-1693142518820-78d7a05f1546?w=1200&q=80&auto=format&fit=crop",
    overlayClass: "bg-gradient-to-t from-[#052c38]/90 via-[#073d4c]/55 to-[#073d4c]/20",
    variant: "pickleball",
  },
  {
    code: "FOOTBALL",
    badge: "BÓNG ĐÁ",
    label: "Bóng đá",
    description: "Ghép đội, lấp đầy đội hình",
    image:
      "https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=1200&q=80&auto=format&fit=crop",
    overlayClass: "bg-gradient-to-t from-[#042b22]/90 via-[#063c30]/55 to-[#063c30]/20",
    variant: "football",
  },
];

function formatDeposit(amount: number | null): string {
  if (amount === null) return "Chưa công bố";
  return `${new Intl.NumberFormat("vi-VN").format(amount)}đ`;
}

function teamTitle(match: OpenMatch): string {
  return match.teamName.trim() || `Đội #${match.id.slice(0, 8)}`;
}

function playTypeLabel(playType: string): string {
  switch (playType) {
    case "FIND_PLAYERS":
      return "Tìm thêm người";
    case "FRIENDLY":
      return "Giao lưu";
    default:
      return playType;
  }
}

function levelLabel(level: string): string {
  switch (level) {
    case "BEGINNER":
      return "Mới chơi";
    case "INTERMEDIATE":
      return "Trung bình";
    case "ADVANCED":
      return "Khá tốt";
    case "ANY":
      return "Mọi trình độ";
    default:
      return level;
  }
}

function sportBadge(code: string, name: string) {
  const sport = SPORT_CARDS.find((item) => item.code === code);
  return (
    <Badge key={code} variant={sport?.variant ?? "brand"}>
      {name}
    </Badge>
  );
}

export default function ExploreTeams() {
  const [today] = useState(todayVietnamVenueDate);
  const [searchInput, setSearchInput] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [selectedSport, setSelectedSport] = useState<PublicVenueSport | undefined>();
  const [matchDate, setMatchDate] = useState("");

  const [matches, setMatches] = useState<OpenMatch[]>([]);
  const [matchesRevision, setMatchesRevision] = useState(0);
  const [matchesLoadedKey, setMatchesLoadedKey] = useState("");
  const [matchesError, setMatchesError] = useState("");

  const [sosRequests, setSosRequests] = useState<PublicSos[]>([]);
  const [sosRevision, setSosRevision] = useState(0);
  const [sosLoadedRevision, setSosLoadedRevision] = useState(-1);
  const [sosError, setSosError] = useState("");

  const [venues, setVenues] = useState<PublicVenue[]>([]);
  const [venuesRevision, setVenuesRevision] = useState(0);
  const [venuesLoadedKey, setVenuesLoadedKey] = useState("");
  const [venuesError, setVenuesError] = useState("");

  const matchesRequestKey = `${selectedSport ?? ""}|${matchDate}|${matchesRevision}`;
  const matchesFiltered = Boolean(selectedSport) || Boolean(matchDate);
  const matchesLoading = matchesLoadedKey !== matchesRequestKey;
  const sosLoading = sosLoadedRevision !== sosRevision;
  const venuesRequestKey = `${today}|${selectedSport ?? ""}|${submittedSearch}|${venuesRevision}`;
  const venuesLoading = venuesLoadedKey !== venuesRequestKey;

  useEffect(() => {
    const controller = new AbortController();
    getOpenMatches({ sport: selectedSport, date: matchDate || undefined }, controller.signal)
      .then((list) => {
        if (controller.signal.aborted) return;
        const sorted = [...list].sort(
          (a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt),
        );
        setMatches(sorted);
        setMatchesError("");
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setMatches([]);
        setMatchesError(
          cause instanceof Error ? cause.message : "Không thể tải danh sách đội.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setMatchesLoadedKey(matchesRequestKey);
      });
    return () => controller.abort();
  }, [selectedSport, matchDate, matchesRequestKey]);

  useEffect(() => {
    const controller = new AbortController();
    getPublicSos({}, controller.signal)
      .then((requests) => {
        if (controller.signal.aborted) return;
        setSosRequests(requests);
        setSosError("");
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setSosRequests([]);
        setSosError(cause instanceof Error ? cause.message : "Không thể tải danh sách SOS.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setSosLoadedRevision(sosRevision);
      });
    return () => controller.abort();
  }, [sosRevision]);

  useEffect(() => {
    const controller = new AbortController();
    getPublicVenues(
      {
        date: today,
        sport: selectedSport,
        search: submittedSearch || undefined,
      },
      controller.signal,
    )
      .then((items) => {
        if (controller.signal.aborted) return;
        setVenues(items);
        setVenuesError("");
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setVenues([]);
        setVenuesError(
          cause instanceof Error ? cause.message : "Không thể tải danh sách sân đối tác.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setVenuesLoadedKey(venuesRequestKey);
      });
    return () => controller.abort();
  }, [today, selectedSport, submittedSearch, venuesRevision, venuesRequestKey]);

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmittedSearch(searchInput.trim());
    document.getElementById("partner-venues")?.scrollIntoView({ behavior: "smooth" });
  }

  function handleToggleSport(code: PublicVenueSport) {
    setSelectedSport((current) => (current === code ? undefined : code));
    document.getElementById("open-matches")?.scrollIntoView({ behavior: "smooth" });
  }

  const urgentMatches = sosRequests.slice(0, 3);
  const formattedToday = today.split("-").reverse().join("/");
  const bannerSport = SPORT_CARDS.find((item) => item.code === selectedSport) ?? SPORT_CARDS[0];

  return (
    <div className="flex min-h-full w-full flex-col items-start bg-[#f7f9fc] font-['Be_Vietnam_Pro']">
      <AppHeader mode="player" />
      <main className="mx-auto flex w-full max-w-[1280px] flex-col items-start gap-14 px-10 py-9 mobile:gap-9 mobile:px-4 mobile:py-5">
        <section className="relative flex min-h-[400px] w-full flex-col items-start justify-center overflow-hidden rounded-[32px] bg-[#0b1120] px-14 py-12 mobile:min-h-[360px] mobile:px-6 mobile:py-8">
          <img
            key={bannerSport.code}
            src={bannerSport.image}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute right-0 top-0 h-full w-[38%] rounded-r-[32px] object-cover mobile:relative mobile:order-last mobile:mt-6 mobile:h-[150px] mobile:w-full mobile:rounded-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-20 z-[1] h-[430px] w-[430px] rounded-full border border-solid border-[#19c5d94d] mobile:hidden"
          />
          <span className="relative z-10 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-[14px] font-[600] leading-[20px] text-[#74e6f4]">
            Cộng đồng thể thao Đà Nẵng · Kết nối trực tiếp
          </span>
          <h1 className="relative z-10 mt-7 w-[65%] max-w-[760px] text-[58px] font-[800] leading-[60.32px] tracking-tight text-white mobile:w-full mobile:text-[36px] mobile:leading-[41px]">
            Thêm một trận hay. Thêm vài người bạn mới.
          </h1>
          <p className="relative z-10 mt-6 w-[65%] max-w-[720px] text-[18px] font-[400] leading-[28px] text-[#d2d9e5] mobile:w-full mobile:text-[16px]">
            Tìm đội cầu lông, Pickleball và bóng đá quanh thành phố. Chỉ hiển thị đội đang mở
            và sân đối tác đã được xác minh.
          </p>

          <form
            onSubmit={handleSearchSubmit}
            className="relative z-10 mt-8 flex w-[65%] max-w-[850px] items-center gap-3 mobile:w-full mobile:flex-col mobile:items-stretch"
            aria-label="Tìm kiếm sân hoặc đội tại Đà Nẵng"
          >
            <div className="flex h-[60px] min-w-0 flex-1 items-center gap-3 rounded-2xl bg-white px-5">
              <span aria-hidden="true" className="text-[22px] leading-[33px] text-[#175bd8]">
                ⌕
              </span>
              <input
                type="search"
                value={searchInput}
                maxLength={100}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Tìm tên sân, khu vực hoặc địa điểm tại Đà Nẵng"
                aria-label="Tìm tên sân, khu vực hoặc địa điểm"
                className="w-full min-w-0 flex-1 bg-transparent text-[16px] text-[#101828] placeholder:text-[#98a2b3] outline-none"
              />
              <span className="shrink-0 border-l border-[#e5e7eb] pl-4 text-[14px] text-[#344054] mobile:hidden">
                ⌖ Đà Nẵng
              </span>
            </div>
            <button
              type="submit"
              className="flex h-[60px] items-center justify-center rounded-2xl bg-[#2888f0] px-8 text-[16px] font-[700] leading-[24px] text-white transition hover:bg-[#175bd8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Tìm sân &amp; đội
            </button>
          </form>

          <div
            className="relative z-10 mt-5 flex w-[65%] flex-wrap items-center gap-3 mobile:w-full"
            data-layer-name="Quick Entry Actions"
          >
            <Link
              to="/tao-doi-1-thong-tin-doi"
              className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-[14px] font-[600] leading-[20px] text-[#67e5f5] transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
            >
              ＋ Tạo đội mới
            </Link>
            <Link
              to="/tim-nguoi-gap-sos"
              className="rounded-full bg-error-600 px-4 py-2 text-[14px] font-[600] leading-[20px] text-white transition hover:bg-error-700 focus-visible:outline-2 focus-visible:outline-white"
            >
              Tìm người gấp SOS
            </Link>
            <Link
              to="/san-doi-tac"
              className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-[14px] font-[600] leading-[20px] text-white transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
            >
              Sân đối tác Đà Nẵng
            </Link>
          </div>
        </section>

        <section aria-labelledby="sport-picker" className="flex w-full flex-col items-start gap-6">
          <div className="flex w-full items-end justify-between gap-4 mobile:flex-col mobile:items-start">
            <div className="flex flex-col items-start">
              <p className="text-[14px] font-[600] leading-[20px] text-[#175bd8]">
                Chọn môn của bạn
              </p>
              <h2
                id="sport-picker"
                className="mt-2 text-[36px] font-[700] leading-[45px] tracking-tight text-[#101828] mobile:text-[28px] mobile:leading-[35px]"
              >
                Ra sân theo cách bạn thích
              </h2>
            </div>
            <span className="text-[16px] font-[400] leading-[24px] text-[#475467]">
              Đà Nẵng · 3 môn thể thao
            </span>
          </div>

          <div className="grid w-full grid-cols-3 items-stretch gap-5 mobile:grid-cols-1">
            {SPORT_CARDS.map((sport) => {
              const active = selectedSport === sport.code;
              return (
                <button
                  key={sport.code}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleToggleSport(sport.code)}
                  className={`group relative flex min-h-[240px] flex-col items-start justify-end overflow-hidden rounded-[28px] px-7 py-7 text-left text-white transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#175bd8] ${
                    active ? "ring-4 ring-[#2888f0]" : "hover:scale-[1.01]"
                  }`}
                >
                  <img
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 h-full w-full object-cover"
                    src={sport.image}
                  />
                  <div aria-hidden="true" className={`absolute inset-0 ${sport.overlayClass}`} />
                  <div className="relative z-10 flex w-full flex-col items-start">
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="rounded-lg bg-white/20 px-3 py-1.5 text-[12px] font-[700] leading-[16px] tracking-wider text-white">
                        {sport.badge}
                      </span>
                    </div>
                    <h3 className="mt-6 text-[30px] font-[700] leading-[45px] text-white">
                      {sport.label}
                    </h3>
                    <p className="mt-1.5 text-[14px] font-[400] leading-[20px] text-white/90">
                      {sport.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
          <p className="text-sm text-[#475467]">
            Chọn môn để xem đội và sân phù hợp bên dưới. Bấm lại môn đã chọn để xem tất cả.
          </p>
        </section>

        <section
          aria-labelledby="sos-matches"
          className="flex w-full flex-col items-start gap-5 rounded-[28px] border border-solid border-error-200 bg-[#fff5f5] px-7 py-6 mobile:px-4 mobile:py-5"
          data-layer-name="SOS Matches Section"
        >
          <div className="flex w-full flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col items-start gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-error-600 px-2.5 py-0.5 text-[11px] font-[700] leading-[16px] text-white">
                  SOS KHẨN CẤP
                </span>
                <span className="text-[12px] font-[600] leading-[18px] text-error-700">
                  Các đội sắp diễn ra · Đà Nẵng
                </span>
              </div>
              <h2
                id="sos-matches"
                className="text-[26px] font-[700] leading-[34px] text-neutral-900 mobile:text-[22px] mobile:leading-[28px]"
              >
                Tìm người gấp SOS · Thiếu thành viên
              </h2>
              <p className="text-[14px] font-[400] leading-[20px] text-neutral-600">
                Chỉ hiển thị các tin SOS đang mở do đội trưởng đăng.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/dang-tin-tim-nguoi-gap"
                className="rounded-full bg-error-600 px-4 py-2 text-[14px] font-[600] leading-[20px] text-white transition hover:bg-error-700 focus-visible:outline-2 focus-visible:outline-error-600"
              >
                ＋ Đăng tin SOS
              </Link>
              <Link
                to="/tim-nguoi-gap-sos"
                className="rounded-full border border-solid border-error-200 bg-white px-4 py-2 text-[14px] font-[600] leading-[20px] text-error-700 transition hover:bg-error-50 focus-visible:outline-2 focus-visible:outline-error-600"
              >
                Xem trang SOS →
              </Link>
            </div>
          </div>

          {sosLoading ? (
            <p role="status" className="w-full rounded-2xl border border-error-200 bg-white p-5 text-sm text-neutral-700">
              Đang kiểm tra tin SOS đang mở...
            </p>
          ) : sosError ? (
            <div
              role="alert"
              className="flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl border border-error-200 bg-white p-5 text-sm text-error-700"
            >
              <span>{sosError}</span>
              <button
                type="button"
                onClick={() => setSosRevision((value) => value + 1)}
                className="rounded-lg border border-error-200 px-3 py-1.5 font-semibold text-error-700 underline focus-visible:outline-2 focus-visible:outline-error-600"
              >
                Thử lại
              </button>
            </div>
          ) : urgentMatches.length === 0 ? (
            <div
              role="status"
              className="flex w-full flex-wrap items-center justify-between gap-4 rounded-2xl border border-error-200 bg-white p-5"
            >
              <p className="text-sm text-neutral-700">
                Hiện chưa có tin SOS đang mở. Đội trưởng có thể đăng tin tìm người gấp cho đội của mình.
              </p>
              <Link
                to="/tao-doi-1-thong-tin-doi"
                className="rounded-full bg-error-600 px-4 py-2 text-[13px] font-[600] text-white focus-visible:outline-2 focus-visible:outline-error-600"
              >
                Tạo đội ngay
              </Link>
            </div>
          ) : (
            <div
              className="grid w-full grid-cols-3 items-stretch gap-4 mobile:grid-cols-1"
              data-layer-name="SOS Cards Grid"
            >
              {urgentMatches.map((request) => (
                <article
                  key={request.id}
                  className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-solid border-error-200 bg-white px-5 py-5 shadow-sm"
                >
                  <div className="flex w-full flex-col items-start gap-2.5">
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="rounded-full bg-error-50 px-2.5 py-1 text-[11px] font-[700] leading-[16px] text-error-700">
                        Sắp diễn ra
                      </span>
                      <span className="text-[12px] font-[600] leading-[18px] text-neutral-600">
                        Đang mở
                      </span>
                    </div>
                    <h3 className="break-all text-[16px] font-[700] leading-[22px] text-neutral-900">
                      {request.sportName} tại {request.venueName} cần {Math.min(request.neededPlayers, request.maxPlayers - request.activePlayers)} người
                    </h3>
                    <div className="flex flex-wrap items-center gap-2">
                      {sportBadge(request.sportCode, request.sportName)}
                      <span className="text-[12px] font-[500] leading-[18px] text-neutral-600">
                        {request.venueName}
                      </span>
                    </div>
                    <p className="text-[13px] font-[500] leading-[18px] text-neutral-800">
                      Giờ chơi: {formatVietnamDateTime(request.startsAt)}
                    </p>
                    <p className="text-[13px] font-[400] leading-[18px] text-neutral-600">
                      Hạn tham gia: {formatVietnamDateTime(request.cutoffAt)}
                    </p>
                  </div>
                  <div className="flex w-full items-center justify-between border-t border-solid border-neutral-100 pt-3">
                    <div className="flex flex-col items-start">
                      <span className="text-[14px] font-[700] leading-[20px] text-neutral-900">
                        {formatDeposit(request.depositAmount)}
                      </span>
                      <span className="text-[12px] font-[600] leading-[16px] text-error-700">
                        Tiền cọc giữ chỗ
                      </span>
                    </div>
                    <Link
                      to={`/xac-nhan-tham-gia-doi?matchId=${encodeURIComponent(request.matchRoomId)}`}
                      className="rounded-full bg-error-600 px-3.5 py-2 text-[13px] font-[600] leading-[18px] text-white transition hover:bg-error-700 focus-visible:outline-2 focus-visible:outline-error-600"
                    >
                      Nhận slot
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section aria-labelledby="open-matches" className="flex w-full flex-col items-start gap-6">
          <div className="flex w-full flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col items-start">
              <p className="text-[14px] font-[600] leading-[20px] text-[#175bd8]">
                Được tổ chức tại Đà Nẵng
              </p>
              <h2
                id="open-matches"
                className="mt-2 text-[36px] font-[700] leading-[45px] tracking-tight text-[#101828] mobile:text-[28px] mobile:leading-[35px]"
              >
                Đội đang tìm thêm người
              </h2>
              <p className="mt-1 text-sm text-[#667085]">
                Dữ liệu trực tiếp từ máy chủ. Thông tin chi tiết sân và thành viên được xác nhận ở bước tiếp theo.
              </p>
            </div>
          </div>

          <div
            className="flex w-full flex-col gap-3 rounded-3xl border border-[#e4e7ec] bg-white p-5 mobile:p-4"
            data-layer-name="Open Matches Filter"
          >
            <div className="flex w-full flex-wrap items-center justify-between gap-3">
              <div role="group" aria-label="Lọc đội theo môn thể thao" className="flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={!selectedSport}
                  onClick={() => setSelectedSport(undefined)}
                  className={`rounded-full border px-4 py-2 text-sm font-[600] transition focus-visible:outline-2 focus-visible:outline-[#175bd8] ${
                    !selectedSport
                      ? "border-[#101828] bg-[#101828] text-white"
                      : "border-[#d0d5dd] bg-white text-[#344054] hover:bg-[#f9fafb]"
                  }`}
                >
                  Tất cả
                </button>
                {SPORT_CARDS.map((sport) => (
                  <button
                    key={sport.code}
                    type="button"
                    aria-pressed={selectedSport === sport.code}
                    onClick={() => setSelectedSport(sport.code)}
                    className={`rounded-full border px-4 py-2 text-sm font-[600] transition focus-visible:outline-2 focus-visible:outline-[#175bd8] ${
                      selectedSport === sport.code
                        ? "border-[#101828] bg-[#101828] text-white"
                        : "border-[#d0d5dd] bg-white text-[#344054] hover:bg-[#f9fafb]"
                    }`}
                  >
                    {sport.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="match-date" className="text-sm font-[600] text-[#344054]">
                  Ngày chơi
                </label>
                <input
                  id="match-date"
                  type="date"
                  min={today}
                  value={matchDate}
                  onChange={(event) => setMatchDate(event.target.value)}
                  className="h-10 rounded-xl border border-[#d0d5dd] bg-white px-3 text-sm text-[#101828] focus-visible:outline-2 focus-visible:outline-[#175bd8]"
                />
                <button
                  type="button"
                  aria-pressed={!matchDate}
                  onClick={() => setMatchDate("")}
                  className={`h-10 rounded-xl border px-4 text-sm font-[600] transition focus-visible:outline-2 focus-visible:outline-[#175bd8] ${
                    !matchDate
                      ? "border-[#101828] bg-[#101828] text-white"
                      : "border-[#d0d5dd] bg-white text-[#344054] hover:bg-[#f9fafb]"
                  }`}
                >
                  Tất cả ngày
                </button>
              </div>
            </div>
            {matchesFiltered && (
              <div className="flex w-full flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-[#475467]">
                  {selectedSport ? `Môn ${SPORT_CARDS.find((sport) => sport.code === selectedSport)?.label}` : "Tất cả môn"}
                  {matchDate ? ` · Ngày ${matchDate.split("-").reverse().join("/")}` : ""}.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSport(undefined);
                    setMatchDate("");
                  }}
                  className="rounded-full border border-[#d0d5dd] bg-white px-4 py-2 text-sm font-[600] text-[#344054] hover:bg-[#f2f4f7] focus-visible:outline-2 focus-visible:outline-[#175bd8]"
                >
                  Xóa bộ lọc
                </button>
              </div>
            )}
          </div>

          {matchesLoading ? (
            <p role="status" className="w-full rounded-2xl border border-[#e4e7ec] bg-white p-6 text-sm text-[#475467]">
              Đang tải danh sách đội...
            </p>
          ) : matchesError ? (
            <div
              role="alert"
              className="flex w-full flex-wrap items-center gap-3 rounded-2xl border border-error-200 bg-white p-6 text-sm text-error-700"
            >
              <span>{matchesError}</span>
              <button
                type="button"
                className="font-semibold underline focus-visible:outline-2 focus-visible:outline-error-600"
                onClick={() => setMatchesRevision((value) => value + 1)}
              >
                Thử lại
              </button>
            </div>
          ) : matches.length === 0 ? (
            <div
              role="status"
              className="flex w-full flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e4e7ec] bg-white p-6"
            >
              <p className="text-sm text-[#475467]">
                {matchesFiltered
                  ? "Không có đội nào mở đăng ký với môn và ngày đã chọn."
                  : "Hiện chưa có đội nào mở đăng ký. Bạn có thể là người mở trận đầu tiên."}
              </p>
              {matchesFiltered ? (
                <button
                  type="button"
                  onClick={() => {
                     setSelectedSport(undefined);
                    setMatchDate("");
                  }}
                  className="rounded-xl border border-[#d0d5dd] bg-white px-4 py-2 text-sm font-[600] text-[#344054] hover:bg-[#f2f4f7] focus-visible:outline-2 focus-visible:outline-[#175bd8]"
                >
                  Xóa bộ lọc
                </button>
              ) : (
                <Link
                  to="/tao-doi-1-thong-tin-doi"
                  className="rounded-xl bg-[#175bd8] px-4 py-2 text-sm font-[600] text-white focus-visible:outline-2 focus-visible:outline-[#175bd8]"
                >
                  Tạo đội mới
                </Link>
              )}
            </div>
          ) : (
            <ul className="grid w-full grid-cols-2 gap-5 mobile:grid-cols-1">
              {matches.map((match) => (
                <li
                  key={match.id}
                  className="flex flex-col gap-3 rounded-3xl border border-[#e4e7ec] bg-white p-6 shadow-sm"
                >
                  <div className="flex w-full flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-[#e9f8f1] px-3 py-1 text-xs font-semibold text-[#087443]">
                        Đang mở đăng ký
                      </span>
                      {sportBadge(match.sportCode, match.sportName)}
                    </div>
                    <span className="text-sm font-[700] text-[#101828]">
                      Cọc: {formatDeposit(match.depositAmount)}
                    </span>
                  </div>
                  <h3 className="break-all text-[20px] font-[700] leading-[28px] text-[#101828]">
                    {teamTitle(match)}
                  </h3>
                  <p className="text-sm text-[#475467]">
                    {match.locationName} · {match.locationAddress}
                  </p>
                  <dl className="grid grid-cols-2 gap-2 text-sm text-[#475467]">
                    <dt className="font-medium text-[#344054]">Giờ chơi</dt>
                    <dd>{formatVietnamDateTime(match.startsAt)}</dd>
                    <dt className="font-medium text-[#344054]">Hạn tham gia</dt>
                    <dd>{formatVietnamDateTime(match.cutoffAt)}</dd>
                    <dt className="font-medium text-[#344054]">Số người</dt>
                    <dd>
                      {match.filledPlayers}/{match.maxPlayers} (tối thiểu {match.minPlayers})
                    </dd>
                    <dt className="font-medium text-[#344054]">Hình thức</dt>
                    <dd>
                      {playTypeLabel(match.playType)} · {levelLabel(match.level)}
                    </dd>
                  </dl>
                  <div className="mt-auto flex w-full items-center justify-between border-t border-[#eaecf0] pt-4">
                    <span className="text-sm text-[#475467]">Xác nhận trực tiếp trên hệ thống</span>
                    <Link
                      to={`/xac-nhan-tham-gia-doi?matchId=${encodeURIComponent(match.id)}`}
                      className="rounded-xl bg-[#175bd8] px-4 py-2 text-sm font-[700] text-white transition hover:bg-[#144bb3] focus-visible:outline-2 focus-visible:outline-[#175bd8]"
                    >
                      Tham gia
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="partner-venues" className="flex w-full flex-col items-start gap-6">
          <div className="flex w-full flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col items-start">
              <p className="text-[14px] font-[600] leading-[20px] text-[#175bd8]">
                Sân đã xác minh · Ngày {formattedToday}
              </p>
              <h2
                id="partner-venues"
                className="mt-2 text-[36px] font-[700] leading-[45px] tracking-tight text-[#101828] mobile:text-[28px] mobile:leading-[35px]"
              >
                Sân đối tác Đà Nẵng
              </h2>
              <p className="mt-1 text-sm text-[#667085]">
                Hiển thị các sân đối tác đang hoạt động có khung giờ trống hôm nay.
                {submittedSearch ? ` Đang lọc theo từ khóa “${submittedSearch}”.` : ""}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {submittedSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setSubmittedSearch("");
                  }}
                  className="rounded-full border border-[#d0d5dd] bg-white px-4 py-2 text-sm font-[600] text-[#344054] hover:bg-[#f2f4f7] focus-visible:outline-2 focus-visible:outline-[#175bd8]"
                >
                  Xóa từ khóa
                </button>
              )}
              <Link
                to="/san-doi-tac"
                className="rounded-full border border-[#d0d5dd] bg-white px-4 py-2 text-sm font-[600] text-[#175bd8] transition hover:bg-[#eff8ff] focus-visible:outline-2 focus-visible:outline-[#175bd8]"
              >
                Xem tất cả sân đối tác →
              </Link>
            </div>
          </div>

          <div role="group" aria-label="Lọc sân theo môn thể thao" className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={!selectedSport}
              onClick={() => setSelectedSport(undefined)}
              className={`rounded-full border px-4 py-2 text-sm font-[600] transition focus-visible:outline-2 focus-visible:outline-[#175bd8] ${
                !selectedSport
                  ? "border-[#101828] bg-[#101828] text-white"
                  : "border-[#d0d5dd] bg-white text-[#344054] hover:bg-[#f9fafb]"
              }`}
            >
              Tất cả
            </button>
            {SPORT_CARDS.map((sport) => (
              <button
                key={sport.code}
                type="button"
                aria-pressed={selectedSport === sport.code}
                onClick={() => setSelectedSport(sport.code)}
                className={`rounded-full border px-4 py-2 text-sm font-[600] transition focus-visible:outline-2 focus-visible:outline-[#175bd8] ${
                  selectedSport === sport.code
                    ? "border-[#101828] bg-[#101828] text-white"
                    : "border-[#d0d5dd] bg-white text-[#344054] hover:bg-[#f9fafb]"
                }`}
              >
                {sport.label}
              </button>
            ))}
          </div>

          {venuesLoading ? (
            <p role="status" className="w-full rounded-2xl border border-[#e4e7ec] bg-white p-6 text-sm text-[#475467]">
              Đang tải danh sách sân đối tác và khung giờ trống...
            </p>
          ) : venuesError ? (
            <div
              role="alert"
              className="flex w-full flex-wrap items-center gap-3 rounded-2xl border border-error-200 bg-white p-6 text-sm text-error-700"
            >
              <span>{venuesError}</span>
              <button
                type="button"
                className="font-semibold underline focus-visible:outline-2 focus-visible:outline-error-600"
                onClick={() => setVenuesRevision((value) => value + 1)}
              >
                Thử lại
              </button>
            </div>
          ) : venues.length === 0 ? (
            <div
              role="status"
              className="flex w-full flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e4e7ec] bg-white p-6"
            >
              <p className="text-sm text-[#475467]">
                Không tìm thấy sân đối tác có khung giờ trống hôm nay với bộ lọc hiện tại.
              </p>
              <Link
                to="/san-doi-tac"
                className="rounded-xl bg-[#175bd8] px-4 py-2 text-sm font-[600] text-white focus-visible:outline-2 focus-visible:outline-[#175bd8]"
              >
                Tìm theo ngày khác
              </Link>
            </div>
          ) : (
            <ul className="grid w-full grid-cols-3 gap-6 mobile:grid-cols-1">
              {venues.slice(0, 6).map((venue) => (
                <li key={venue.id} className="flex flex-col">
                  <Link
                    to={`/chi-tiet-san?id=${encodeURIComponent(venue.id)}&date=${today}`}
                    aria-label={`Xem chi tiết sân ${venue.name}`}
                    className="block h-full rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#175bd8]"
                  >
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
        </section>

        <section className="flex w-full flex-col gap-6 rounded-[28px] bg-[#0b1120] px-8 py-8 text-white mobile:px-5 mobile:py-6">
          <div className="flex w-full items-center justify-between gap-6 mobile:flex-col mobile:items-start">
            <div className="flex min-w-0 flex-1 flex-col items-start">
              <h2 className="text-[24px] font-[700] leading-[32px] text-white">
                Một cộng đồng tốt bắt đầu từ một buổi chơi vui.
              </h2>
              <p className="mt-2 text-[14px] font-[400] leading-[20px] text-[#d2d9e5]">
                Hẹn sân, chia sẻ chi phí rõ ràng và gặp thêm người cùng đam mê tại Đà Nẵng.
              </p>
            </div>
            <Link
              to="/tao-doi-1-thong-tin-doi"
              className="shrink-0 rounded-xl bg-[#2888f0] px-5 py-3 text-[14px] font-[700] leading-[20px] text-white transition hover:bg-[#175bd8] focus-visible:outline-2 focus-visible:outline-white"
            >
              Tạo đội của bạn
            </Link>
          </div>
          <img key={bannerSport.code} src={sportBannerImage(bannerSport.code)} alt="" aria-hidden="true" className="h-[180px] w-full rounded-2xl object-cover mobile:h-[150px]" />
        </section>
      </main>
    </div>
  );
}
