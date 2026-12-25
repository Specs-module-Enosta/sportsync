"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Button } from "@/ui/components/Button";

function CreateTeamStep3SharedFund() {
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
            className="text-caption font-caption text-neutral-600"
          >
            2. Sân và thời gian
          </span>
          <span
            className="text-caption-bold font-caption-bold text-brand-700"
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
            Thiết lập quỹ chung
          </h2>
          <p
            className="text-body font-body text-neutral-600"
          >
            Mỗi đội có một quỹ độc lập. Thành viên chỉ được xác nhận khi đóng
            cọc thành công.
          </p>
          <div
            className="w-full gap-4 grid grid-cols-2 items-stretch mobile:grid-cols-1 mobile:items-stretch"
          >
            <div
              className="flex flex-col items-start gap-1"
            >
              <span
                className="w-full text-caption font-caption text-neutral-600"
              >
                Tổng tiền sân
              </span>
              <span
                className="w-full text-heading-3 font-heading-3 text-default-font"
              >
                200.000đ
              </span>
            </div>
            <div
              className="flex flex-col items-start gap-1"
            >
              <span
                className="w-full text-caption font-caption text-neutral-600"
              >
                Tổng số người chơi
              </span>
              <span
                className="w-full text-heading-3 font-heading-3 text-default-font"
              >
                10 người, gồm bạn
              </span>
            </div>
          </div>
          <div
            className="flex w-full flex-col items-start gap-2"
          >
            <span
              className="w-full text-body-bold font-body-bold text-default-font"
            >
              Tiền cọc mỗi thành viên *
            </span>
            <input
              className="w-full rounded-md border border-solid border-neutral-300 px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
              placeholder=""
              defaultValue="10000"
              type="number"
            />
            <span
              className="w-full text-caption font-caption text-neutral-600"
            >
              Đơn vị: VND · Áp dụng cho 9 thành viên tham gia
            </span>
          </div>
          <div
            className="flex w-full flex-col items-start gap-3 rounded-md bg-brand-50 px-4 py-4"
          >
            <div
              className="flex w-full items-start justify-between gap-3"
            >
              <span
                className="self-stretch text-body font-body text-default-font"
              >
                9 thành viên × 10.000đ
              </span>
              <span
                className="self-stretch text-body-bold font-body-bold text-default-font"
              >
                90.000đ
              </span>
            </div>
            <div
              className="flex w-full items-start justify-between gap-3"
            >
              <span
                className="self-stretch text-body font-body text-default-font"
              >
                Bạn dự kiến bổ sung
              </span>
              <span
                className="self-stretch text-heading-3 font-heading-3 text-brand-700"
              >
                110.000đ
              </span>
            </div>
            <div
              className="flex w-full items-start justify-between gap-3"
            >
              <span
                className="self-stretch text-body font-body text-default-font"
              >
                Dự kiến chia đều
              </span>
              <span
                className="self-stretch text-body-bold font-body-bold text-default-font"
              >
                20.000đ/người
              </span>
            </div>
          </div>
          <p
            className="text-caption font-caption text-neutral-600"
          >
            Dự kiến thu = (số người − 1) × tiền cọc. Phần bạn bổ sung = tiền sân
            − đóng góp thành công. Chi phí chia đều là đề xuất quyết toán sau
            trận, không phải tiền cọc.
          </p>
          <div
            className="w-full gap-4 grid grid-cols-2 items-stretch mobile:grid-cols-1 mobile:items-stretch"
          >
            <div
              className="flex flex-col items-start gap-2"
            >
              <span
                className="w-full text-body-bold font-body-bold text-default-font"
              >
                Hạn đóng cọc *
              </span>
              <input
                className="w-full rounded-md border border-solid border-neutral-300 px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
                placeholder=""
                defaultValue="19/12/2026 · 12:00"
                type="text"
              />
            </div>
            <div
              className="flex flex-col items-start gap-2"
            >
              <span
                className="w-full text-body-bold font-body-bold text-default-font"
              >
                Hạn bạn bổ sung *
              </span>
              <input
                className="w-full rounded-md border border-solid border-neutral-300 px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
                placeholder=""
                defaultValue="19/12/2026 · 18:00"
                type="text"
              />
            </div>
          </div>
          <div
            className="flex w-full flex-col items-start gap-2 rounded-md bg-warning-50 px-4 py-4"
          >
            <h3
              className="w-full text-heading-3 font-heading-3 text-warning-800"
            >
              Trách nhiệm thanh toán và hoàn tiền
            </h3>
            <p
              className="w-full text-body font-body text-warning-800"
            >
              Đội trưởng có trách nhiệm bổ sung số tiền còn thiếu để đảm bảo đủ
              chi phí thuê sân. Khi toàn bộ đội bị hủy, hệ thống sẽ hoàn trả
              100% số tiền thực tế mà từng thành viên đã đóng góp.
            </p>
          </div>
          <p
            className="text-caption font-caption text-neutral-600"
          >
            Quỹ không cho phép rút hoặc chuyển tiền. SportSync phối hợp đối tác
            thanh toán xử lý từng khoản đóng góp; không thu vượt mục tiêu và
            không yêu cầu thanh toán lại giao dịch đang xác minh.
          </p>
        </section>
        <div
          className="flex w-full flex-wrap justify-between gap-3 items-stretch"
          data-layer-name="Step actions"
        >
          <Button
            className="mobile:grow mobile:shrink-0 mobile:basis-0"
            variant="secondary"
            onClick={(e) => { e.stopPropagation(); navigate("/tao-doi-2-san-va-thoi-gian"); }}
          >
            Quay lại
          </Button>
          <Button
            className="mobile:grow mobile:shrink-0 mobile:basis-0"
            onClick={(e) => { e.stopPropagation(); navigate("/tao-doi-4-xac-nhan"); }}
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

export default CreateTeamStep3SharedFund;
