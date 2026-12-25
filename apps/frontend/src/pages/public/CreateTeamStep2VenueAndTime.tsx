"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Button } from "@/ui/components/Button";

function CreateTeamStep2VenueTime() {
  const navigate = useNavigate();
  return (
    <div
      className="flex w-full flex-col items-start bg-neutral-50 min-h-full font-['Be_Vietnam_Pro']"
    >
      <AppHeader mode="player" />
      <main
        className="flex w-full max-w-[960px] flex-col items-start gap-6 px-8 py-8 mx-auto mobile:px-4"
      >
        <h1
          className="w-full text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2"
        >
          Tạo đội mới
        </h1>
        <nav
          className="w-full gap-3 grid grid-cols-4 items-stretch mobile:grid-cols-2 mobile:items-stretch"
        >
          <span
            className="text-caption font-caption text-neutral-600"
          >
            1. Thông tin đội
          </span>
          <span
            className="text-caption-bold font-caption-bold text-brand-700"
          >
            2. Sân và thời gian
          </span>
          <span
            className="text-caption font-caption text-neutral-600"
          >
            3. Quỹ chung
          </span>
          <span
            className="text-caption font-caption text-neutral-600"
          >
            4. Xác nhận
          </span>
        </nav>
        <section
          className="flex w-full flex-col items-start gap-5 rounded-lg border border-solid border-neutral-border bg-white px-6 py-6"
          data-layer-name="Step form"
        >
          <h2
            className="text-heading-2 font-heading-2 text-default-font"
          >
            Sân và thời gian
          </h2>
          <p
            className="text-body font-body text-neutral-600"
          >
            Sân phù hợp với bóng đá 5 người tại Đà Nẵng.
          </p>
          <div
            className="flex w-full flex-col items-start gap-2"
          >
            <span
              className="w-full text-body-bold font-body-bold text-default-font"
            >
              Ngày thi đấu *
            </span>
            <input
              className="w-full rounded-md border border-solid border-neutral-300 px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
              placeholder=""
              defaultValue="20/12/2026"
              type="text"
            />
          </div>
          <div
            className="flex w-full flex-col items-start gap-3 rounded-md border border-solid border-brand-600 bg-brand-50 px-4 py-4"
          >
            <h3
              className="w-full text-heading-3 font-heading-3 text-default-font"
            >
              Sân bóng đá Tuyên Sơn
            </h3>
            <p
              className="w-full text-body font-body text-neutral-700"
            >
              Khu thể thao Tuyên Sơn · Hải Châu, Đà Nẵng
            </p>
            <span
              className="w-full text-body-bold font-body-bold text-default-font"
            >
              200.000đ / giờ · Sân 5 người
            </span>
            <div
              className="flex w-full flex-wrap gap-2 items-stretch"
            >
              <Button
                variant="secondary"
                onClick={() => {}}
              >
                17:00–18:00
              </Button>
              <Button
                onClick={() => {}}
              >
                18:00–19:00
              </Button>
              <Button
                disabled={true}
                variant="secondary"
                onClick={() => {}}
              >
                19:00 · Đã kín
              </Button>
            </div>
          </div>
          <div
            className="w-full gap-4 grid grid-cols-2 items-stretch mobile:grid-cols-1 mobile:items-stretch"
          >
            <div
              className="flex flex-col items-start gap-2"
            >
              <span
                className="w-full text-body-bold font-body-bold text-default-font"
              >
                Giờ bắt đầu *
              </span>
              <input
                className="w-full rounded-md border border-solid border-neutral-300 px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
                placeholder=""
                defaultValue="18:00"
                type="text"
              />
            </div>
            <div
              className="flex flex-col items-start gap-2"
            >
              <span
                className="w-full text-body-bold font-body-bold text-default-font"
              >
                Giờ kết thúc *
              </span>
              <input
                className="w-full rounded-md border border-solid border-neutral-300 px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
                placeholder=""
                defaultValue="19:00"
                type="text"
              />
            </div>
          </div>
          <div
            className="flex w-full items-start justify-between gap-3"
          >
            <span
              className="self-stretch text-body font-body text-default-font"
            >
              Tổng chi phí thuê sân
            </span>
            <span
              className="self-stretch text-heading-3 font-heading-3 text-default-font"
            >
              200.000đ
            </span>
          </div>
          <div
            className="flex w-full flex-col items-start gap-2 rounded-md bg-warning-50 px-4 py-4"
          >
            <span
              className="w-full text-body-bold font-body-bold text-warning-800"
            >
              Giữ chỗ tạm thời đến 19/12/2026 · 18:00
            </span>
            <p
              className="w-full text-caption font-caption text-warning-800"
            >
              Đây chưa phải xác nhận đặt sân. Quỹ phải đủ và đối tác sân phải
              xác nhận trước khi lịch thi đấu được chốt.
            </p>
          </div>
          <p
            className="text-caption font-caption text-neutral-600"
          >
            Chính sách hủy: miễn phí trong thời gian giữ chỗ. Khi toàn bộ đội bị
            hủy, mỗi người được hoàn 100% đóng góp thực tế; phí hủy sân phát
            sinh được thông báo riêng cho đội trưởng trước khi xác nhận.
          </p>
        </section>
        <div
          className="flex w-full flex-wrap justify-between gap-3 items-stretch"
          data-layer-name="Step actions"
        >
          <Button
            className="mobile:grow mobile:shrink-0 mobile:basis-0"
            variant="secondary"
            onClick={(e) => { e.stopPropagation(); navigate("/tao-doi-1-thong-tin-doi"); }}
          >
            Quay lại
          </Button>
          <Button
            className="mobile:grow mobile:shrink-0 mobile:basis-0"
            onClick={(e) => { e.stopPropagation(); navigate("/tao-doi-3-thiet-lap-quy-chung"); }}
          >
            Tiếp tục
          </Button>
        </div>
      </main>
      <nav
        className="w-full items-start border-t border-solid border-neutral-200 bg-white px-2 py-2 hidden grid-cols-4 mobile:grid"
      >
        <span
          className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[16px] text-neutral-600 text-center cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/kham-pha-doi"); }}
        >
          Khám phá
        </span>
        <span
          className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[16px] text-neutral-600 text-center cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/doi-cua-toi"); }}
        >
          Đội của tôi
        </span>
        <span
          className="font-['Be_Vietnam_Pro'] text-[12px] font-[600] leading-[16px] text-brand-700 text-center cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/tao-doi-1-thong-tin-doi"); }}
        >
          Tạo đội
        </span>
        <span
          className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[16px] text-neutral-600 text-center cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/trung-tam-thong-bao"); }}
        >
          Thông báo
        </span>
      </nav>
    </div>
  );
}

export default CreateTeamStep2VenueTime;
