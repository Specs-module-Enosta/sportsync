"use client";

import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";


function PlayerQrCheckin() {
  const navigate = useNavigate();
  return (
    <div
      className="flex w-full flex-col items-start bg-neutral-50 min-h-full"
    >
      <AppHeader mode="player" />
      <main
        className="flex w-full max-w-[1024px] flex-col items-start gap-6 px-8 py-10 mx-auto mobile:px-4 mobile:py-6"
      >
        <div
          className="flex w-full flex-col items-start gap-2"
        >
          <p
            className="w-full font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[20px] text-brand-700"
          >
            BUỔI CHƠI CỦA BẠN
          </p>
          <h1
            className="w-full font-['Be_Vietnam_Pro'] text-[30px] font-[700] leading-[36px] text-neutral-900 mobile:text-[24px] mobile:leading-[32px] mobile:tracking-normal"
          >
            Điểm danh tại sân
          </h1>
          <p
            className="w-full max-w-[672px] font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[24px] text-neutral-600"
          >
            Quét mã của đội trưởng khi bạn đã có mặt tại địa điểm chơi.
          </p>
        </div>
        <section
          className="flex w-full flex-wrap items-center justify-between rounded-2xl border border-solid border-neutral-200 bg-white px-6 py-5 gap-4 mobile:items-start"
        >
          <div
            className="flex flex-col items-start gap-1"
          >
            <h2
              className="text-heading-3 font-heading-3 text-neutral-900"
            >
              Cầu lông đôi tối thứ Sáu
            </h2>
            <p
              className="font-['Be_Vietnam_Pro'] text-[13px] font-[400] leading-[20px] text-neutral-600"
            >
              Thứ Sáu, 19/12 · 19:00–21:00
            </p>
          </div>
          <span
            className="font-['Be_Vietnam_Pro'] text-[12px] font-[600] leading-[18px] text-success-800 rounded-lg bg-success-50 px-3 py-2"
          >
            Đang diễn ra
          </span>
          <p
            className="grow shrink-0 basis-0 font-['Be_Vietnam_Pro'] text-[13px] font-[400] leading-[20px] text-neutral-700"
          >
            Sân Cầu lông Tiên Sơn · Hải Châu, Đà Nẵng · Sân 3
          </p>
        </section>
        <section
          className="w-full gap-5 grid grid-cols-[1.1fr_0.9fr] items-stretch mobile:grid-cols-1 mobile:items-stretch"
        >
          <div
            className="flex flex-col items-start gap-5 rounded-3xl border border-solid border-neutral-200 bg-white px-6 py-6"
          >
            <div
              className="flex w-full flex-col items-start gap-1"
            >
              <h2
                className="text-heading-3 font-heading-3 text-neutral-900"
              >
                Quét mã điểm danh
              </h2>
              <p
                className="font-['Be_Vietnam_Pro'] text-[13px] font-[400] leading-[20px] text-neutral-600"
              >
                Đặt mã QR vào giữa khung hình để xác nhận có mặt.
              </p>
            </div>
            <div
              className="flex h-80 w-full flex-none flex-col items-center justify-center gap-4 rounded-2xl bg-neutral-950 px-6 py-6 shrink mobile:h-[280px]"
            >
              <svg
                className="font-['Inter'] text-[14px] font-[400] leading-[20px] text-[#d5f34a] h-44 w-44"
                width="1em"
                height="1em"
                viewBox="0 0 180 180"
              >
                <path
                  d="M18 58V24a6 6 0 0 1 6-6h34m64 0h34a6 6 0 0 1 6 6v34m0 64v34a6 6 0 0 1-6 6h-34m-64 0H24a6 6 0 0 1-6-6v-34"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeLinejoin="miter"
                  strokeOpacity="1"
                />
                <path
                  d="M58 58h64v64H58zm14 14v36h36V72z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="6"
                  strokeLinecap="butt"
                  strokeLinejoin="miter"
                  strokeOpacity="1"
                />
              </svg>
              <p
                className="font-['Be_Vietnam_Pro'] text-[13px] font-[500] leading-[20px] text-neutral-200"
              >
                Máy quét sẵn sàng
              </p>
            </div>
            <div
              className="flex w-full items-center gap-3 rounded-xl bg-success-50 px-4 py-3"
            >
              <span
                className="font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-success-800"
              >
                ✓
              </span>
              <div
                className="flex flex-col items-start gap-0.5"
              >
                <p
                  className="font-['Be_Vietnam_Pro'] text-[13px] font-[600] leading-[20px] text-success-800"
                >
                  Bạn đang ở gần sân
                </p>
                <p
                  className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[18px] text-neutral-700"
                >
                  Sân Cầu lông Tiên Sơn · cách 45 m (trong bán kính ≤ 100 m)
                </p>
              </div>
            </div>
            <span
              className="w-full font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-white text-center rounded-xl bg-brand-700 px-5 py-3 cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/trang-thai/diem-danh-thanh-cong"); }}
            >
              Mở máy quét
            </span>
          </div>
          <div
            className="flex flex-col items-start gap-5 rounded-3xl bg-neutral-950 px-6 py-6 text-white"
          >
            <div
              className="flex w-full flex-col items-start gap-1"
            >
              <p
                className="font-['Be_Vietnam_Pro'] text-[13px] font-[500] leading-[20px] text-neutral-300"
              >
                Trạng thái tham gia
              </p>
              <h2
                className="font-['Be_Vietnam_Pro'] text-[22px] font-[700] leading-[30px] text-white"
              >
                Chưa điểm danh
              </h2>
            </div>
            <div
              className="flex w-full flex-col items-start gap-3 border-t border-solid border-neutral-700 pt-4"
            >
              <div
                className="flex w-full items-center justify-between gap-3"
              >
                <span
                  className="font-['Be_Vietnam_Pro'] text-[13px] font-[400] leading-[20px] text-neutral-300"
                >
                  Đội trưởng
                </span>
                <span
                  className="font-['Be_Vietnam_Pro'] text-[13px] font-[600] leading-[20px] text-white"
                >
                  Minh Trần
                </span>
              </div>
              <div
                className="flex w-full items-center justify-between gap-3"
              >
                <span
                  className="font-['Be_Vietnam_Pro'] text-[13px] font-[400] leading-[20px] text-neutral-300"
                >
                  Khung giờ
                </span>
                <span
                  className="font-['Be_Vietnam_Pro'] text-[13px] font-[600] leading-[20px] text-white"
                >
                  19:00–21:00
                </span>
              </div>
              <div
                className="flex w-full items-center justify-between gap-3"
              >
                <span
                  className="font-['Be_Vietnam_Pro'] text-[13px] font-[400] leading-[20px] text-neutral-300"
                >
                  Thời gian điểm danh
                </span>
                <span
                  className="font-['Be_Vietnam_Pro'] text-[13px] font-[600] leading-[20px] text-white"
                >
                  18:30–19:30
                </span>
              </div>
            </div>
            <div
              className="flex w-full flex-col items-start gap-2 rounded-xl bg-neutral-900 px-4 py-4"
            >
              <p
                className="font-['Be_Vietnam_Pro'] text-[13px] font-[600] leading-[20px] text-white"
              >
                Trước khi quét
              </p>
              <p
                className="font-['Be_Vietnam_Pro'] text-[13px] font-[400] leading-[20px] text-neutral-300"
              >
                Tăng độ sáng màn hình và giữ mã QR trong khung cho đến khi xác
                nhận xong.
              </p>
            </div>
            <span
              className="font-['Be_Vietnam_Pro'] text-[13px] font-[600] leading-[20px] text-[#d5f34a] cursor-pointer hover:underline" onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/doi-cua-toi"); }}
            >
              Quay lại đội của tôi
            </span>
          </div>
        </section>
      </main>
    </div>
  );
}

export default PlayerQrCheckin;
