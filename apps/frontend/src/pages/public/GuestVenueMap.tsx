"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/ui/components/Button";
import { AppHeader } from "@/ui/components/AppHeader";

function GuestVenueMap() {
  const navigate = useNavigate();
  return (
    <div
      className="flex h-full w-full flex-col items-start gap-2 bg-page-background"
    >
      <AppHeader mode="guest" />
      <main
        className="flex w-full max-w-[1440px] flex-col items-start gap-5 px-8 py-6 mx-auto mobile:px-4"
      >
        <h1
          className="w-full text-heading-2 font-heading-2 text-default-font"
        >
          Tìm sân tại Đà Nẵng
        </h1>
        <p
          className="w-full text-body font-body text-neutral-600"
        >
          Khám phá sân trên bản đồ. Chỉ sân đối tác mới hỗ trợ đặt trực tiếp qua
          SportSync.
        </p>
        <div
          className="flex w-full flex-wrap items-center gap-3 mobile:flex-col mobile:flex-nowrap mobile:items-stretch"
        >
          <input
            className="w-44 flex-none rounded-md border border-solid border-neutral-300 bg-white px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3] min-w-0 grow mobile:w-full mobile:flex-none"
            placeholder="Tìm sân hoặc khu vực tại Đà Nẵng"
            defaultValue=""
            type="text"
          />
          <Button
            variant="secondary"
            onClick={() => {}}
          >
            Tất cả môn
          </Button>
          <Button
            variant="secondary"
            onClick={() => {}}
          >
            Tất cả sân
          </Button>
        </div>
        <div
          className="w-full items-start gap-5 grid grid-cols-[360px_minmax(0,1fr)] mobile:grid-cols-1"
        >
          <aside
            className="flex grow shrink-0 basis-0 flex-col items-start gap-4"
          >
            <h2
              className="w-full text-heading-3 font-heading-3 text-default-font"
            >
              Kết quả minh họa
            </h2>
            <article
              className="flex w-full flex-col items-start gap-3 rounded-lg border border-solid border-brand-600 bg-white px-5 py-5"
            >
              <span
                className="w-full text-caption-bold font-caption-bold text-brand-700"
              >
                Đối tác SportSync
              </span>
              <h3
                className="w-full text-heading-3 font-heading-3 text-default-font"
              >
                Sân Cầu lông Tiên Sơn
              </h3>
              <p
                className="w-full text-body font-body text-neutral-600"
              >
                Hòa Cường Nam, Hải Châu, Đà Nẵng
              </p>
              <Button
                className="h-10 w-full flex-none"
                onClick={(e) => { e.stopPropagation(); navigate("/chi-tiet-san-khach"); }}
              >
                Xem sân và đặt giờ
              </Button>
            </article>
            <article
              className="flex w-full flex-col items-start gap-3 rounded-lg border border-solid border-neutral-border bg-white px-5 py-5"
            >
              <span
                className="w-full text-caption-bold font-caption-bold text-neutral-600"
              >
                Ngoài hệ thống · Ví dụ hiển thị
              </span>
              <h3
                className="w-full text-heading-3 font-heading-3 text-default-font"
              >
                Sân tìm thấy trên Google Maps
              </h3>
              <p
                className="w-full text-body font-body text-neutral-600"
              >
                Thông tin, địa chỉ và liên hệ sẽ lấy từ Google Maps. Không đặt
                sân qua SportSync.
              </p>
              <p
                className="w-full text-caption font-caption text-neutral-600"
              >
                Chưa có dữ liệu địa điểm thực để mở chỉ đường.
              </p>
            </article>
          </aside>
          <section
            className="flex min-w-[0px] grow shrink-0 basis-0 flex-col items-start gap-4 overflow-hidden rounded-lg border border-solid border-neutral-border bg-[#edf1ed] px-5 py-5 relative mobile:row-start-1"
          >
            <div
              className="flex w-full items-center justify-between gap-3"
            >
              <h2
                className="text-heading-3 font-heading-3 text-default-font"
              >
                Đà Nẵng
              </h2>
              <span
                className="text-caption font-caption text-neutral-600 rounded-sm bg-white px-3 py-2"
              >
                Bản đồ minh họa
              </span>
            </div>
            <div
              className="flex w-full items-start relative"
            >
              <svg
                className="font-['Inter'] text-[14px] font-[400] leading-[20px] text-default-font w-full h-auto aspect-[8/5]"
                width="1em"
                height="1em"
                viewBox="0 0 800 500"
              >
                <rect
                  x="0"
                  y="0"
                  width="800"
                  height="500"
                  rx="0"
                  ry="0"
                  fill="rgb(237 241 237)"
                />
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
                <ellipse
                  cx="340"
                  cy="330"
                  rx="18"
                  ry="18"
                  fill="rgb(37 99 235)"
                />
                <ellipse
                  cx="340"
                  cy="330"
                  rx="6"
                  ry="6"
                  fill="rgb(255 255 255)"
                />
                <ellipse
                  cx="180"
                  cy="140"
                  rx="14"
                  ry="14"
                  fill="rgb(100 112 138)"
                />
                <ellipse
                  cx="660"
                  cy="230"
                  rx="14"
                  ry="14"
                  fill="rgb(100 112 138)"
                />
              </svg>
            </div>
            <div
              className="flex w-full flex-wrap gap-3 rounded-md bg-white px-3 py-3 items-stretch"
            >
              <span
                className="text-caption-bold font-caption-bold text-brand-700"
              >
                Xanh: Sân đối tác
              </span>
              <span
                className="text-caption font-caption text-neutral-600"
              >
                Xám: Sân ngoài hệ thống
              </span>
            </div>
            <p
              className="w-full text-caption font-caption text-neutral-600"
            >
              Vùng dành cho Google Maps tương tác khi triển khai. Sơ đồ không
              thể hiện vị trí địa lý chính xác.
            </p>
          </section>
        </div>
        <p
          className="w-full text-caption font-caption text-neutral-600"
        >
          Bản thiết kế minh họa cho tích hợp Google Maps, chưa kết nối dữ liệu
          Google. Vị trí và kết quả không dùng để chỉ đường.
        </p>
      </main>
    </div>
  );
}

export default GuestVenueMap;
