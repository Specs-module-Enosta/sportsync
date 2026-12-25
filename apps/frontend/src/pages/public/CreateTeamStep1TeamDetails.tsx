"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Button } from "@/ui/components/Button";

function CreateTeamStep1Info() {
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
            className="text-caption-bold font-caption-bold text-brand-700"
          >
            1. Thông tin đội
          </span>
          <span
            className="text-caption font-caption text-neutral-600"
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
            Thông tin đội
          </h2>
          <div
            className="flex w-full flex-col items-start gap-2"
          >
            <span
              className="w-full text-body-bold font-body-bold text-default-font"
            >
              Môn thể thao
            </span>
            <div
              className="flex w-full flex-wrap gap-2 items-stretch"
            >
              <Button
                onClick={() => {}}
              >
                Bóng đá
              </Button>
              <Button
                variant="secondary"
                onClick={() => {}}
              >
                Cầu lông
              </Button>
              <Button
                variant="secondary"
                onClick={() => {}}
              >
                Pickleball
              </Button>
            </div>
          </div>
          <div
            className="flex w-full flex-col items-start gap-2"
          >
            <span
              className="w-full text-body-bold font-body-bold text-default-font"
            >
              Tên đội *
            </span>
            <input
              className="w-full rounded-md border border-solid border-neutral-300 px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
              placeholder=""
              defaultValue="Đội bóng đá giao lưu Hải Châu"
              type="text"
            />
          </div>
          <div
            className="flex w-full flex-col items-start gap-2"
          >
            <span
              className="w-full text-body-bold font-body-bold text-default-font"
            >
              Hình thức chơi
            </span>
            <div
              className="flex w-full flex-wrap gap-2 items-stretch"
            >
              <Button
                variant="secondary"
                onClick={() => {}}
              >
                Tìm người chơi
              </Button>
              <Button
                onClick={() => {}}
              >
                Giao lưu
              </Button>
            </div>
          </div>
          <div
            className="flex w-full flex-col items-start gap-2"
          >
            <span
              className="w-full text-body-bold font-body-bold text-default-font"
            >
              Trình độ
            </span>
            <div
              className="flex w-full flex-wrap gap-2 items-stretch"
            >
              <Button
                variant="secondary"
                onClick={() => {}}
              >
                Mới chơi
              </Button>
              <Button
                onClick={() => {}}
              >
                Trung bình
              </Button>
              <Button
                variant="secondary"
                onClick={() => {}}
              >
                Khá
              </Button>
              <Button
                variant="secondary"
                onClick={() => {}}
              >
                Mọi trình độ
              </Button>
            </div>
          </div>
          <div
            className="flex w-full flex-col items-start gap-2"
          >
            <span
              className="w-full text-body-bold font-body-bold text-default-font"
            >
              Số người tối đa, gồm bạn *
            </span>
            <input
              className="w-full rounded-md border border-solid border-neutral-300 px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
              placeholder=""
              defaultValue="10"
              type="number"
            />
          </div>
          <div
            className="flex w-full flex-col items-start gap-2"
          >
            <span
              className="w-full text-body-bold font-body-bold text-default-font"
            >
              Mô tả đội
            </span>
            <textarea
              className="min-h-[144px] w-full rounded-md border border-solid border-neutral-300 px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
              placeholder=""
              defaultValue="Giao lưu vui vẻ sau giờ làm. Có mặt trước 15 phút, mang giày sân cỏ nhân tạo và áo sáng màu."
            />
          </div>
        </section>
        <div
          className="flex w-full flex-wrap justify-between gap-3 items-stretch"
          data-layer-name="Step actions"
        >
          <Button
            className="mobile:grow mobile:shrink-0 mobile:basis-0"
            variant="secondary"
            onClick={(e) => { e.stopPropagation(); navigate("/kham-pha-doi"); }}
          >
            Hủy
          </Button>
          <Button
            className="mobile:grow mobile:shrink-0 mobile:basis-0"
            onClick={(e) => { e.stopPropagation(); navigate("/tao-doi-2-san-va-thoi-gian"); }}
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
          className="font-['Be_Vietnam_Pro'] text-[12px] font-[600] leading-[16px] text-brand-700 text-center"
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

export default CreateTeamStep1Info;
