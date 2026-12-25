"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";
import { AppHeader } from "@/ui/components/AppHeader";
import { MatchCard } from "@/ui/components/MatchCard";

function GuestFindUrgentPlayersSos() {
  const navigate = useNavigate();
  return (
    <div
      className="flex h-full w-full flex-col items-start bg-page-background"
    >
      <AppHeader mode="guest" />
      <section
        className="flex w-full flex-col items-start gap-5 bg-neutral-900 px-12 pt-10 pb-8 mobile:px-4 mobile:py-6"
        data-layer-name="SOS Header"
      >
        <div
          className="flex w-full items-end justify-between gap-6 mobile:flex-col mobile:items-start"
        >
          <div
            className="flex flex-col items-start gap-2"
          >
            <Badge variant="error">
              SOS
            </Badge>
            <h1
              className="text-heading-1 font-heading-1 text-white mobile:text-heading-2 mobile:font-heading-2"
            >
              Tìm người gấp SOS – cần thay thế ngay
            </h1>
            <span
              className="text-body font-body text-neutral-300"
            >
              Có thành viên vắng đột xuất. Đội gần giờ chơi nhất được xếp lên
              đầu.
            </span>
          </div>
          <div
            className="flex items-center gap-2 rounded-md bg-neutral-800 px-3 py-2"
          >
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
            <span
              className="text-caption-bold font-caption-bold text-white"
            >
              Gần: Hải Châu, Đà Nẵng (GPS)
            </span>
            <span
              className="text-caption-bold font-caption-bold text-accent-300"
            >
              Đổi
            </span>
          </div>
        </div>
        <div
          className="flex w-full flex-wrap items-center justify-between gap-3"
        >
          <div
            className="flex flex-wrap items-center gap-2"
            data-layer-name="Sport Tabs"
          >
            <div
              className="flex h-9 items-center rounded-md bg-white px-4"
            >
              <span
                className="text-caption-bold font-caption-bold text-default-font"
              >
                Tất cả · 6
              </span>
            </div>
            <div
              className="flex h-9 items-center rounded-md border border-solid border-neutral-700 px-4"
            >
              <span
                className="text-caption-bold font-caption-bold text-neutral-200"
              >
                Cầu lông · 2
              </span>
            </div>
            <div
              className="flex h-9 items-center rounded-md border border-solid border-neutral-700 px-4"
            >
              <span
                className="text-caption-bold font-caption-bold text-neutral-200"
              >
                Pickleball · 2
              </span>
            </div>
            <div
              className="flex h-9 items-center rounded-md border border-solid border-neutral-700 px-4"
            >
              <span
                className="text-caption-bold font-caption-bold text-neutral-200"
              >
                Bóng đá · 2
              </span>
            </div>
          </div>
          <div
            className="flex flex-wrap items-center gap-2"
            data-layer-name="Distance"
          >
            <span
              className="text-caption font-caption text-neutral-300"
            >
              Khoảng cách:
            </span>
            <div
              className="flex h-8 items-center rounded-sm border border-solid border-neutral-700 px-3"
            >
              <span
                className="text-caption-bold font-caption-bold text-neutral-200"
              >
                ≤ 2 km
              </span>
            </div>
            <div
              className="flex h-8 items-center rounded-sm bg-accent-400 px-3"
            >
              <span
                className="text-caption-bold font-caption-bold text-neutral-900"
              >
                ≤ 5 km
              </span>
            </div>
            <div
              className="flex h-8 items-center rounded-sm border border-solid border-neutral-700 px-3"
            >
              <span
                className="text-caption-bold font-caption-bold text-neutral-200"
              >
                ≤ 10 km
              </span>
            </div>
            <span
              className="text-caption font-caption text-neutral-300 pl-2"
            >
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
          <div
            className="flex flex-col items-start gap-1"
          >
            <span
              className="text-body-bold font-body-bold text-default-font"
            >
              Đội của bạn thiếu người?
            </span>
            <span
              className="text-caption font-caption text-error-700"
            >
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
        <div
          className="flex w-full flex-col items-start gap-4"
          data-layer-name="Group Urgent"
        >
          <div className="flex items-center gap-2">
            <span
              className="text-heading-3 font-heading-3 text-default-font"
            >
              Bắt đầu trong 1 giờ tới (30p – 1 giờ)
            </span>
            <Badge variant="error">
              3 đội
            </Badge>
          </div>
          <div
            className="w-full gap-5 grid grid-cols-3 items-stretch mobile:gap-4 mobile:grid-cols-1 mobile:items-stretch"
          >
            <MatchCard
              image="https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=1200&q=80&auto=format&fit=crop"
              sportType="football"
              status="sos"
              statusLabel="Bắt đầu sau 35 phút"
              sport="Bóng đá"
              skill="Trung bình"
              title="Sân 7 tối nay cần 1 thủ môn"
              venue="Sân bóng đá Tuyên Sơn · Hải Châu · 1,2 km"
              dateTime="Hôm nay · 18:30 – 20:00"
              players="13/14 người"
              spotsLeft="Cần 1 người"
              fee="70.000đ/người"
              organizer="Đội trưởng: Quang Huy"
              organizerImage="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&q=80&auto=format&fit=crop"
              fill="almost" onClick={(e) => { e.stopPropagation(); navigate("/chi-tiet-doi-khach"); }}
            />
            <MatchCard
              image="https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=1200&q=80&auto=format&fit=crop"
              sportType="badminton"
              status="sos"
              statusLabel="Bắt đầu sau 45 phút"
              sport="Cầu lông"
              skill="Khá"
              title="Thiếu 1 người đánh đôi nam nữ"
              venue="Sân Cầu lông Tiên Sơn · Hải Châu · 1,8 km"
              dateTime="Hôm nay · 18:45 – 20:45"
              players="3/4 người"
              spotsLeft="Cần 1 người"
              fee="90.000đ/người"
              organizer="Đội trưởng: Thu Hà"
              organizerImage="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80&auto=format&fit=crop"
              fill="almost" onClick={(e) => { e.stopPropagation(); navigate("/chi-tiet-doi-khach"); }}
            />
            <MatchCard
              image="https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=1200&q=80&auto=format&fit=crop"
              sportType="badminton"
              status="sos"
              statusLabel="Bắt đầu sau 55 phút"
              sport="Cầu lông"
              skill="Trung bình"
              title="Cầu lông đôi nữ cần 1 bạn"
              venue="Sân Cầu lông Thanh Khê · Thanh Khê · 2,4 km"
              dateTime="Hôm nay · 19:00 – 20:30"
              players="3/4 người"
              spotsLeft="Cần 1 người"
              fee="80.000đ/người"
              organizer="Đội trưởng: Linh Phạm"
              organizerImage="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80&auto=format&fit=crop"
              fill="almost" onClick={(e) => { e.stopPropagation(); navigate("/chi-tiet-doi-khach"); }}
            />
          </div>
        </div>
        <div
          className="flex w-full flex-col items-start gap-4"
          data-layer-name="Group Later"
        >
          <div className="flex items-center gap-2">
            <span
              className="text-heading-3 font-heading-3 text-default-font"
            >
              Trong 1 – 2 giờ tới (Khung SOS hợp lệ)
            </span>
            <Badge variant="neutral">
              3 đội
            </Badge>
          </div>
          <div
            className="w-full gap-5 grid grid-cols-3 items-stretch mobile:gap-4 mobile:grid-cols-1 mobile:items-stretch"
          >
            <MatchCard
              image="https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=1200&q=80&auto=format&fit=crop"
              sportType="football"
              status="sos"
              statusLabel="Bắt đầu sau 1 giờ 15 phút"
              sport="Bóng đá"
              skill="Khá"
              title="Sân 5 tối nay cần 2 người"
              venue="Sân bóng đá Hòa Xuân · Cẩm Lệ · 2,9 km"
              dateTime="Hôm nay · 19:15 – 20:45"
              players="8/10 người"
              spotsLeft="Cần 2 người"
              fee="55.000đ/người"
              organizer="Đội trưởng: Đức Lê"
              organizerImage="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80&auto=format&fit=crop"
              fill="almost" onClick={(e) => { e.stopPropagation(); navigate("/chi-tiet-doi-khach"); }}
            />
            <MatchCard
              image="https://images.unsplash.com/photo-1693142518820-78d7a05f1546?w=1200&q=80&auto=format&fit=crop"
              sportType="pickleball"
              status="sos"
              statusLabel="Bắt đầu sau 1 giờ 35 phút"
              sport="Pickleball"
              skill="Mới chơi"
              title="Pickleball tối nay cần 2 bạn"
              venue="CLB Pickleball Sơn Trà · Sơn Trà · 3,2 km"
              dateTime="Hôm nay · 19:35 – 21:05"
              players="2/4 người"
              spotsLeft="Cần 2 người"
              fee="60.000đ/người"
              organizer="Đội trưởng: Đức Anh"
              organizerImage="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80&auto=format&fit=crop"
              fill="half" onClick={(e) => { e.stopPropagation(); navigate("/chi-tiet-doi-khach"); }}
            />
            <MatchCard
              image="https://images.unsplash.com/photo-1693142518820-78d7a05f1546?w=1200&q=80&auto=format&fit=crop"
              sportType="pickleball"
              status="sos"
              statusLabel="Bắt đầu sau 1 giờ 50 phút"
              sport="Pickleball"
              skill="Trung bình"
              title="Đánh đôi tối nay thiếu 1"
              venue="Sân Pickleball Mỹ Khê · Ngũ Hành Sơn · 3,5 km"
              dateTime="Hôm nay · 19:50 – 21:20"
              players="3/4 người"
              spotsLeft="Cần 1 người"
              fee="75.000đ/người"
              organizer="Đội trưởng: Minh Trần"
              organizerImage="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&q=80&auto=format&fit=crop"
              fill="almost" onClick={(e) => { e.stopPropagation(); navigate("/chi-tiet-doi-khach"); }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default GuestFindUrgentPlayersSos;
