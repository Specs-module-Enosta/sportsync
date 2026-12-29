"use client";

import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/ui/components/Badge";
import { BrandLogo } from "@/ui/components/BrandLogo";
import { Button } from "@/ui/components/Button";
import { AppHeader } from "@/ui/components/AppHeader";
import { SportCard } from "@/ui/components/SportCard";
import { VenueCard } from "@/ui/components/VenueCard";
import { formatVnd } from "@/lib/courts-api";
import {
  getPublicVenues,
  todayVietnamVenueDate,
  type PublicVenue,
} from "@/lib/public-venues-api";
import { sportVariant } from "@/lib/guest-format";

function explorePath(filters: { search?: string; sport?: string }): string {
  const params = new URLSearchParams();
  if (filters.search) params.set("search", filters.search);
  if (filters.sport) params.set("sport", filters.sport);
  const query = params.toString();
  return `/kham-pha-doi-khach${query ? `?${query}` : ""}`;
}

function HomePage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [today] = useState(todayVietnamVenueDate);
  const [venues, setVenues] = useState<PublicVenue[]>([]);
  const [loadedKey, setLoadedKey] = useState("");
  const [reload, setReload] = useState(0);
  const [error, setError] = useState("");
  const requestKey = `${today}|${reload}`;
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
        setError(cause instanceof Error ? cause.message : "Không thể tải sân đối tác.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadedKey(requestKey);
      });
    return () => controller.abort();
  }, [today, reload, requestKey]);

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    navigate(explorePath({ search: searchQuery.trim() }));
  };

  return (
    <div className="flex min-h-full w-full flex-col items-start bg-page-background">
      <AppHeader mode="guest" />

      <main className="flex w-full flex-1 flex-col items-start">
        <div className="mx-auto flex w-full max-w-[1280px] flex-col items-start gap-12 px-8 py-10 mobile:gap-8 mobile:px-4 mobile:py-6">
          <section className="grid w-full grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] items-center gap-10 mobile:grid-cols-1 mobile:gap-6">
            <div className="flex min-w-[0px] flex-col items-start gap-5">
              <span className="rounded-full bg-brand-50 px-3.5 py-1.5 text-caption-bold font-caption-bold text-brand-700">
                Cộng đồng thể thao Đà Nẵng
              </span>
              <h1 className="w-full text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2">
                Tìm sân, tìm bạn chơi tại Đà Nẵng.
              </h1>
              <p className="w-full text-body font-body text-neutral-600">
                Bóng đá, cầu lông hay pickleball. Chọn một đội phù hợp, đặt sân
                và cùng nhau ra sân.
              </p>
              <form
                onSubmit={handleSearch}
                className="flex w-full flex-col items-start gap-3 rounded-xl border border-solid border-neutral-border bg-white p-4 shadow-sm"
              >
                <label
                  htmlFor="home-search"
                  className="w-full text-caption-bold font-caption-bold text-neutral-600"
                >
                  Bạn muốn chơi ở đâu?
                </label>
                <input
                  id="home-search"
                  className="w-full rounded-md border border-solid border-neutral-300 bg-white px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-neutral-400 focus:border-brand-600"
                  placeholder="Tên sân, khu vực hoặc môn thể thao"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  type="text"
                />
                <Button
                  type="submit"
                  className="h-12 w-full flex-none"
                >
                  Tìm đội tại Đà Nẵng
                </Button>
              </form>
              <div className="flex w-full flex-wrap items-stretch gap-3">
                <Button
                  variant="secondary"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate("/san-doi-tac");
                  }}
                >
                  Tìm sân để đặt
                </Button>
                <Button
                  variant="ghost"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate("/dang-nhap");
                  }}
                >
                  Tạo đội của bạn
                </Button>
              </div>
            </div>
            <img
              alt="Người chơi cầu lông trên sân thể thao"
              className="h-[420px] w-full flex-none rounded-2xl object-cover shadow-md mobile:h-[220px]"
              src="https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=1200&q=80&auto=format&fit=crop"
            />
          </section>

          <section className="flex w-full flex-col items-start gap-5">
            <div className="flex w-full flex-wrap items-center justify-between gap-3">
              <h2 className="text-heading-2 font-heading-2 text-default-font">
                Chọn môn bạn muốn chơi
              </h2>
              <Button
                variant="ghost"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate("/kham-pha-doi-khach");
                }}
              >
                Xem tất cả đội
              </Button>
            </div>
            <div className="grid w-full grid-cols-3 items-stretch gap-5 mobile:grid-cols-1">
              <SportCard
                className="h-52"
                image="https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=1200&q=80&auto=format&fit=crop"
                name="Cầu lông"
                stats="Đánh đơn, đánh đôi · Sân trong nhà"
                onClick={() => navigate(explorePath({ sport: "BADMINTON" }))}
              />
              <SportCard
                className="h-52"
                image="https://images.unsplash.com/photo-1693142518820-78d7a05f1546?w=1200&q=80&auto=format&fit=crop"
                name="Pickleball"
                stats="Giao lưu cuối tuần · Mọi trình độ"
                onClick={() => navigate(explorePath({ sport: "PICKLEBALL" }))}
              />
              <SportCard
                className="h-52"
                image="https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=1200&q=80&auto=format&fit=crop"
                name="Bóng đá"
                stats="Sân 5, sân 7, sân 11 · Cỏ nhân tạo"
                onClick={() => navigate(explorePath({ sport: "FOOTBALL" }))}
              />
            </div>
          </section>

          <section className="flex w-full flex-col items-start gap-5">
            <div className="flex w-full flex-wrap items-center justify-between gap-3">
              <h2 className="text-heading-2 font-heading-2 text-default-font">
                Tìm sân cho buổi chơi tiếp theo
              </h2>
              <Button
                variant="ghost"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate("/san-doi-tac");
                }}
              >
                Xem sân đối tác
              </Button>
            </div>
            {loading ? (
              <p role="status" className="w-full rounded-xl border border-neutral-border bg-white p-6 text-body text-neutral-600">
                Đang tải sân đối tác đang mở hôm nay...
              </p>
            ) : error ? (
              <div role="alert" className="flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border border-error-200 bg-white p-6 text-body text-error-700">
                <span>{error}</span>
                <button type="button" className="underline focus-visible:outline-2" onClick={() => setReload((value) => value + 1)}>
                  Thử lại
                </button>
              </div>
            ) : venues.length === 0 ? (
              <p role="status" className="w-full rounded-xl border border-neutral-border bg-white p-6 text-body text-neutral-600">
                Hôm nay chưa có sân đối tác nào có khung giờ trống. Hãy xem tất cả sân đối tác.
              </p>
            ) : (
              <div className="grid w-full grid-cols-2 items-stretch gap-6 mobile:grid-cols-1">
                {venues.slice(0, 2).map((venue) => (
                  <VenueCard
                    key={venue.id}
                    image={venue.imageUrl ?? undefined}
                    name={venue.name}
                    location={`${venue.address}, ${venue.areaName}, ${venue.city}`}
                    reviews={`${venue.courtCount} sân`}
                    price={formatVnd(venue.minPrice)}
                    priceUnit="/ khung giờ"
                    distance=""
                    availability={`${venue.availableSlotCount} khung giờ trống`}
                    status={venue.availableSlotCount <= 2 ? "limited" : "open"}
                    sports={venue.sports.map((sport) => (
                      <Badge key={sport.code} variant={sportVariant(sport.code)}>{sport.name}</Badge>
                    ))}
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/chi-tiet-san-khach?id=${encodeURIComponent(venue.id)}&date=${today}`);
                    }}
                  />
                ))}
              </div>
            )}
          </section>

          <section className="grid w-full grid-cols-2 items-stretch gap-6 mobile:grid-cols-1">
            <article className="flex flex-col items-start justify-between gap-4 rounded-xl bg-neutral-900 p-7 text-white shadow-sm">
              <div className="flex w-full flex-col items-start gap-3">
                <h2 className="w-full text-heading-2 font-heading-2 text-white">
                  Chọn sân từ vị trí thuận tiện.
                </h2>
                <p className="w-full text-body font-body text-neutral-200">
                  Khám phá sân tại Đà Nẵng trên bản đồ. Sân đối tác có thể đặt
                  trực tiếp qua SportSync.
                </p>
              </div>
              <Button
                className="mt-2 h-10 w-full flex-none"
                variant="inverse"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate("/ban-do-san-khach");
                }}
              >
                Mở bản đồ sân
              </Button>
            </article>
            <article className="flex flex-col items-start justify-between gap-4 rounded-xl border border-solid border-error-100 bg-error-50 p-7">
              <div className="flex w-full flex-col items-start gap-3">
                <div className="flex items-center gap-2">
                  <Badge variant="error">SOS</Badge>
                </div>
                <h2 className="w-full text-heading-2 font-heading-2 text-default-font">
                  Sẵn sàng ra sân ngay?
                </h2>
                <p className="w-full text-body font-body text-neutral-700">
                  Xem các đội SOS đang tìm người thay thế. Kiểm tra thời gian và
                  yêu cầu trước khi nhận chỗ.
                </p>
              </div>
              <Button
                className="mt-2 h-10 w-full flex-none"
                variant="secondary"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate("/tim-nguoi-gap-sos-khach");
                }}
              >
                Xem danh sách SOS
              </Button>
            </article>
          </section>

          <section className="flex w-full flex-col items-start gap-5">
            <h2 className="w-full text-heading-2 font-heading-2 text-default-font">
              Bắt đầu buổi chơi của bạn
            </h2>
            <div className="grid w-full grid-cols-3 items-stretch gap-6 mobile:grid-cols-1">
              <div className="flex flex-col items-start gap-3 rounded-xl border border-solid border-neutral-border bg-white p-6">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-caption-bold font-caption-bold text-brand-700">
                  01
                </span>
                <h3 className="w-full text-heading-3 font-heading-3 text-default-font">
                  Tìm đội phù hợp
                </h3>
                <p className="w-full text-body font-body text-neutral-600">
                  Chọn môn, thời gian và trình độ. Đọc kỹ thông tin đội trước
                  khi tham gia.
                </p>
              </div>
              <div className="flex flex-col items-start gap-3 rounded-xl border border-solid border-neutral-border bg-white p-6">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-caption-bold font-caption-bold text-brand-700">
                  02
                </span>
                <h3 className="w-full text-heading-3 font-heading-3 text-default-font">
                  Xác nhận chỗ của bạn
                </h3>
                <p className="w-full text-body font-body text-neutral-600">
                  Kiểm tra tiền cọc, trạng thái thanh toán và xác nhận sân trong
                  tài khoản.
                </p>
              </div>
              <div className="flex flex-col items-start gap-3 rounded-xl border border-solid border-neutral-border bg-white p-6">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-caption-bold font-caption-bold text-brand-700">
                  03
                </span>
                <h3 className="w-full text-heading-3 font-heading-3 text-default-font">
                  Đến sân và chơi cùng nhau
                </h3>
                <p className="w-full text-body font-body text-neutral-600">
                  Có mặt đúng giờ, điểm danh và đánh giá sau buổi chơi.
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>

      <footer className="w-full border-t border-solid border-neutral-border bg-white">
        <div className="mx-auto flex w-full max-w-[1280px] flex-wrap items-center justify-between gap-4 px-8 py-6 mobile:px-4">
          <div className="flex flex-col items-start gap-1.5">
            <BrandLogo onClick={() => navigate("/")} />
            <p className="w-full text-caption font-caption text-neutral-600">
              Kết nối người chơi thể thao tại Đà Nẵng.
            </p>
          </div>
          <div className="flex flex-wrap items-stretch gap-2">
            <Button
              variant="ghost"
              onClick={(e) => {
                e.stopPropagation();
                navigate("/kham-pha-doi-khach");
              }}
            >
              Tìm đội
            </Button>
            <Button
              variant="ghost"
              onClick={(e) => {
                e.stopPropagation();
                navigate("/san-doi-tac");
              }}
            >
              Tìm sân
            </Button>
            <Button
              variant="ghost"
              onClick={(e) => {
                e.stopPropagation();
                navigate("/ban-do-san-khach");
              }}
            >
              Bản đồ Đà Nẵng
            </Button>
            <Button
              variant="ghost"
              onClick={(e) => {
                e.stopPropagation();
                navigate("/tim-nguoi-gap-sos-khach");
              }}
            >
              Tìm người gấp SOS
            </Button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default HomePage;
