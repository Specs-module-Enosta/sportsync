"use client";


import { AppHeader } from "@/ui/components/AppHeader";


function PlayerTrustScore() {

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
            HỒ SƠ THỂ THAO
          </p>
          <h1
            className="w-full font-['Be_Vietnam_Pro'] text-[30px] font-[700] leading-[36px] text-neutral-900 mobile:text-[24px] mobile:leading-[32px] mobile:tracking-normal"
          >
            Điểm uy tín
          </h1>
          <p
            className="w-full max-w-[672px] font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[24px] text-neutral-600"
          >
            Uy tín của bạn được xây dựng từ những lần tham gia và giữ lời hẹn.
          </p>
        </div>
        <section
          className="w-full gap-5 grid grid-cols-[1.2fr_0.8fr] items-stretch mobile:grid-cols-1 mobile:items-stretch"
        >
          <div
            className="flex flex-col items-start gap-5 rounded-3xl bg-neutral-950 px-7 py-7 text-white"
          >
            <div
              className="flex w-full items-center justify-between gap-4 mobile:flex-col mobile:items-start mobile:justify-start mobile:gap-3"
            >
              <div
                className="flex flex-col items-start gap-1"
              >
                <p
                  className="font-['Be_Vietnam_Pro'] text-[14px] font-[500] leading-[20px] text-neutral-200"
                >
                  Điểm uy tín hiện tại
                </p>
                <h2
                  className="font-['Be_Vietnam_Pro'] text-[56px] font-[800] leading-[64px] text-white mobile:text-[48px] mobile:leading-[64px] mobile:tracking-normal"
                >
                  92 / 100
                </h2>
              </div>
              <div
                className="flex h-20 w-20 flex-none items-center justify-center rounded-full border-4 border-solid border-[#d5f34a] bg-neutral-900"
              >
                <span
                  className="font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-[#d5f34a]"
                >
                  Rất tốt
                </span>
              </div>
            </div>
            <p
              className="w-full font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[24px] text-neutral-200"
            >
              Bạn là người chơi đáng tin cậy. Giữ nhịp tham gia đều đặn để duy
              trì điểm số.
            </p>
            <div
              className="flex w-full flex-wrap gap-2 items-stretch"
            >
              <span
                className="font-['Be_Vietnam_Pro'] text-[12px] font-[500] leading-[18px] text-neutral-200 rounded-lg border border-solid border-neutral-700 px-3 py-1.5"
              >
                Cập nhật hôm nay
              </span>
            </div>
          </div>
          <div
            className="flex flex-col items-start gap-4 rounded-3xl border border-solid border-neutral-200 bg-white px-6 py-6"
          >
            <h2
              className="w-full text-heading-3 font-heading-3 text-neutral-900"
            >
              Hoạt động gần đây
            </h2>
            <div
              className="flex w-full items-start justify-between border-b border-solid border-neutral-200 pb-3 gap-3"
            >
              <div
                className="flex flex-col items-start gap-1"
              >
                <p
                  className="font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[20px] text-neutral-900"
                >
                  Có mặt đúng giờ
                </p>
                <p
                  className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[18px] text-neutral-600"
                >
                  Cầu lông · 14/12
                </p>
              </div>
              <span
                className="font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-success-700"
              >
                +3
              </span>
            </div>
            <div
              className="flex w-full items-start justify-between border-b border-solid border-neutral-200 pb-3 gap-3"
            >
              <div
                className="flex flex-col items-start gap-1"
              >
                <p
                  className="font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[20px] text-neutral-900"
                >
                  Hoàn thành trận đấu
                </p>
                <p
                  className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[18px] text-neutral-600"
                >
                  Pickleball · 10/12
                </p>
              </div>
              <span
                className="font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-success-700"
              >
                +2
              </span>
            </div>
            <div
              className="flex w-full items-start justify-between gap-3"
            >
              <div
                className="flex flex-col items-start gap-1"
              >
                <p
                  className="font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[20px] text-neutral-900"
                >
                  Được đánh giá tích cực
                </p>
                <p
                  className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[18px] text-neutral-600"
                >
                  Từ Minh Anh · 08/12
                </p>
              </div>
              <span
                className="font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-success-700"
              >
                +1
              </span>
            </div>
          </div>
        </section>
        <section
          className="flex w-full flex-col items-start gap-5 rounded-3xl border border-solid border-neutral-200 bg-white px-6 py-6"
        >
          <div
            className="flex w-full flex-wrap items-end justify-between gap-3 mobile:flex-col mobile:flex-nowrap mobile:items-start"
          >
            <div
              className="flex flex-col items-start gap-1"
            >
              <h2
                className="text-heading-3 font-heading-3 text-neutral-900"
              >
                Hành trình uy tín
              </h2>
              <p
                className="font-['Be_Vietnam_Pro'] text-[13px] font-[400] leading-[20px] text-neutral-600"
              >
                Điểm số trong 6 tháng gần nhất
              </p>
            </div>
            <span
              className="font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-brand-700"
            >
              +12 điểm
            </span>
          </div>
          <div
            className="flex w-full flex-col items-start gap-3 rounded-2xl bg-neutral-50 px-5 py-5"
          >
            <div
              className="flex w-full items-center justify-between"
            >
              <span
                className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[18px] text-neutral-600"
              >
                Th6
              </span>
              <span
                className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[18px] text-neutral-600"
              >
                Th7
              </span>
              <span
                className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[18px] text-neutral-600"
              >
                Th8
              </span>
              <span
                className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[18px] text-neutral-600"
              >
                Th9
              </span>
              <span
                className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[18px] text-neutral-600"
              >
                Th10
              </span>
              <span
                className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[18px] text-neutral-600"
              >
                Th11
              </span>
            </div>
            <svg
              className="font-['Inter'] text-[14px] font-[400] leading-[20px] text-default-font h-28 w-full"
              width="1em"
              height="1em"
              viewBox="0 0 600 112"
              preserveAspectRatio="none"
            >
              <path
                d="M10 88 L125 76 L240 65 L355 57 L470 39 L590 22"
                fill="none"
                stroke="rgb(29 78 216)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <ellipse cx="10" cy="88" rx="5" ry="5" fill="rgb(29 78 216)" />
              <ellipse cx="125" cy="76" rx="5" ry="5" fill="rgb(29 78 216)" />
              <ellipse cx="240" cy="65" rx="5" ry="5" fill="rgb(29 78 216)" />
              <ellipse cx="355" cy="57" rx="5" ry="5" fill="rgb(29 78 216)" />
              <ellipse cx="470" cy="39" rx="5" ry="5" fill="rgb(29 78 216)" />
              <ellipse cx="590" cy="22" rx="5" ry="5" fill="rgb(29 78 216)" />
            </svg>
            <div
              className="flex w-full items-center justify-between"
            >
              <span
                className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[18px] text-neutral-600"
              >
                80 điểm
              </span>
              <span
                className="font-['Be_Vietnam_Pro'] text-[12px] font-[600] leading-[18px] text-neutral-900"
              >
                92 điểm
              </span>
            </div>
          </div>
        </section>
        <section
          className="w-full gap-4 grid grid-cols-3 items-stretch mobile:grid-cols-1 mobile:items-stretch"
        >
          <div
            className="flex flex-col items-start gap-1 rounded-2xl border border-solid border-neutral-200 bg-white px-5 py-5"
          >
            <p
              className="font-['Be_Vietnam_Pro'] text-[12px] font-[500] leading-[18px] text-neutral-600"
            >
              Đúng giờ
            </p>
            <p
              className="font-['Be_Vietnam_Pro'] text-[24px] font-[700] leading-[32px] text-neutral-900"
            >
              18 / 19
            </p>
            <p
              className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[18px] text-neutral-600"
            >
              lần tham gia
            </p>
          </div>
          <div
            className="flex flex-col items-start gap-1 rounded-2xl border border-solid border-neutral-200 bg-white px-5 py-5"
          >
            <p
              className="font-['Be_Vietnam_Pro'] text-[12px] font-[500] leading-[18px] text-neutral-600"
            >
              Trận đã hoàn thành
            </p>
            <p
              className="font-['Be_Vietnam_Pro'] text-[24px] font-[700] leading-[32px] text-neutral-900"
            >
              24
            </p>
            <p
              className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[18px] text-neutral-600"
            >
              trận đấu
            </p>
          </div>
          <div
            className="flex flex-col items-start gap-1 rounded-2xl border border-solid border-neutral-200 bg-white px-5 py-5"
          >
            <p
              className="font-['Be_Vietnam_Pro'] text-[12px] font-[500] leading-[18px] text-neutral-600"
            >
              Đánh giá tích cực
            </p>
            <p
              className="font-['Be_Vietnam_Pro'] text-[24px] font-[700] leading-[32px] text-neutral-900"
            >
              96%
            </p>
            <p
              className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[18px] text-neutral-600"
            >
              từ đồng đội
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}

export default PlayerTrustScore;
