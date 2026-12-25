"use client";

import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";


function CheckinSuccessState() {
  const navigate = useNavigate();
  return (
    <div
      className="flex h-full w-full flex-col items-start gap-2 bg-neutral-50"
    >
      <AppHeader mode="player" />
      <main
        className="flex w-full max-w-[800px] flex-col items-center gap-6 px-8 py-12 mx-auto text-center mobile:px-4 mobile:py-8"
      >
        <section
          className="flex w-full flex-col items-center gap-5 rounded-3xl border border-solid border-neutral-200 bg-white px-8 py-10 mobile:px-5 mobile:py-7"
        >
          <div
            className="flex h-16 w-16 flex-none items-center justify-center rounded-full bg-success-50"
          >
            <span
              className="font-['Be_Vietnam_Pro'] text-[32px] font-[700] leading-[40px] text-success-700"
            >
              ✓
            </span>
          </div>
          <div
            className="flex w-full flex-col items-center gap-2"
          >
            <h1
              className="w-full font-['Be_Vietnam_Pro'] text-[30px] font-[700] leading-[38px] text-neutral-900 mobile:text-[24px] mobile:leading-[32px] mobile:tracking-normal"
            >
              Bạn đã điểm danh thành công!
            </h1>
            <p
              className="w-full max-w-[560px] font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[24px] text-neutral-600"
            >
              Bạn đã có mặt tại sân. Chúc bạn có một buổi chơi thật vui!
            </p>
          </div>
          <div
            className="flex w-full flex-col items-start gap-4 rounded-2xl bg-neutral-50 px-5 py-5 text-left"
          >
            <div
              className="flex w-full flex-col items-start gap-1"
            >
              <span
                className="font-['Be_Vietnam_Pro'] text-[12px] font-[500] leading-[18px] text-neutral-600"
              >
                BUỔI CHƠI
              </span>
              <h2
                className="font-['Be_Vietnam_Pro'] text-[16px] font-[700] leading-[24px] text-neutral-900"
              >
                Cầu lông đôi tối thứ Sáu
              </h2>
            </div>
            <div
              className="w-full gap-4 grid grid-cols-2 items-stretch mobile:items-stretch mobile:grid-cols-1"
            >
              <div
                className="flex flex-col items-start gap-1"
              >
                <span
                  className="font-['Be_Vietnam_Pro'] text-[12px] font-[500] leading-[18px] text-neutral-600"
                >
                  ĐỊA ĐIỂM
                </span>
                <span
                  className="font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[20px] text-neutral-900"
                >
                  Sân Cầu lông Tiên Sơn · Hải Châu, Đà Nẵng · Sân 3
                </span>
              </div>
              <div
                className="flex flex-col items-start gap-1"
              >
                <span
                  className="font-['Be_Vietnam_Pro'] text-[12px] font-[500] leading-[18px] text-neutral-600"
                >
                  THỜI GIAN
                </span>
                <span
                  className="font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[20px] text-neutral-900"
                >
                  Thứ Sáu, 19/12 · 18:58
                </span>
              </div>
            </div>
          </div>
          <div
            className="flex w-full flex-wrap items-center justify-center gap-3"
          >
            <span
              className="font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-white rounded-xl bg-brand-700 px-5 py-3 cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/chi-tiet-doi-cua-toi"); }}
            >
              Xem buổi chơi
            </span>
            <span
              className="font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[20px] text-neutral-700 rounded-xl border border-solid border-neutral-200 bg-white px-5 py-3 cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/doi-cua-toi"); }}
            >
              Đội của tôi
            </span>
          </div>
        </section>
        <p
          className="w-full font-['Be_Vietnam_Pro'] text-[13px] font-[400] leading-[20px] text-neutral-600"
        >
          Điểm uy tín được cập nhật sau khi buổi chơi kết thúc.
        </p>
      </main>
    </div>
  );
}

export default CheckinSuccessState;
