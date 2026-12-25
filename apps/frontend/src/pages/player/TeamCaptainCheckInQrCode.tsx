"use client";

import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";

import { Avatar } from "@/ui/components/Avatar";
import { Badge } from "@/ui/components/Badge";

function HostCheckinQrCode() {
  const navigate = useNavigate();
  return (
    <div
      className="flex w-full flex-col items-start bg-neutral-50 min-h-full"
    >
      <AppHeader mode="player" />
      <main
        className="flex w-full max-w-[1280px] flex-col items-start gap-6 px-8 py-8 mx-auto mobile:px-4 mobile:py-5"
      >
        <div
          className="flex w-full items-center cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/doi-cua-toi"); }}
        >
          <span
            className="font-['Be_Vietnam_Pro'] text-[13px] font-[600] leading-[20px] text-brand-700"
          >
            Về danh sách đội của tôi
          </span>
        </div>
        <div
          className="flex w-full flex-col items-start gap-2"
        >
          <span
            className="font-['Be_Vietnam_Pro'] text-[13px] font-[600] leading-[20px] text-brand-700"
          >
            ĐỘI BẠN ĐÃ TẠO
          </span>
          <h1
            className="w-full font-['Be_Vietnam_Pro'] text-[30px] font-[700] leading-[36px] text-neutral-900 mobile:text-[24px] mobile:leading-[32px] mobile:tracking-normal"
          >
            Điểm danh thành viên
          </h1>
          <p
            className="w-full font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[24px] text-neutral-600"
          >
            Theo dõi người chơi có mặt và hỗ trợ mọi người vào sân đúng giờ.
          </p>
        </div>
        <section
          className="flex w-full flex-wrap items-center justify-between rounded-2xl border border-solid border-neutral-200 bg-white px-6 py-5 gap-4"
        >
          <div
            className="flex flex-col items-start gap-1"
          >
            <div className="flex items-center gap-2">
              <span
                className="font-['Be_Vietnam_Pro'] text-[12px] font-[600] leading-[18px] text-[#6d28d9] rounded-lg bg-[#f5f3ff] px-3 py-1"
              >
                Cầu lông
              </span>
              <span
                className="font-['Be_Vietnam_Pro'] text-[12px] font-[600] leading-[18px] text-success-800 rounded-lg bg-success-50 px-3 py-1"
              >
                Đang diễn ra
              </span>
            </div>
            <h2
              className="text-heading-3 font-heading-3 text-neutral-900"
            >
              Cầu lông đôi tối thứ Sáu
            </h2>
          </div>
          <div
            className="flex flex-col items-start gap-1"
          >
            <p
              className="font-['Be_Vietnam_Pro'] text-[13px] font-[600] leading-[20px] text-neutral-900"
            >
              Thứ Sáu, 19/12 · 19:00–21:00
            </p>
            <p
              className="font-['Be_Vietnam_Pro'] text-[13px] font-[400] leading-[20px] text-neutral-600"
            >
              Sân Cầu lông Tiên Sơn · Hải Châu, Đà Nẵng · Sân 3
            </p>
          </div>
          <div
            className="flex flex-col items-start gap-1"
          >
            <p
              className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[18px] text-neutral-600"
            >
              Số người tham gia
            </p>
            <p
              className="font-['Be_Vietnam_Pro'] text-[16px] font-[700] leading-[24px] text-neutral-900"
            >
              4 / 6 người
            </p>
          </div>
        </section>
        <section
          className="w-full gap-5 grid grid-cols-[0.9fr_1.1fr] items-stretch mobile:grid-cols-1 mobile:items-stretch"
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
                Mã QR điểm danh
              </h2>
              <p
                className="font-['Be_Vietnam_Pro'] text-[13px] font-[400] leading-[20px] text-neutral-600"
              >
                Mời thành viên quét mã khi đến sân.
              </p>
            </div>
            <div
              className="flex w-full items-center justify-center rounded-2xl bg-white px-5 py-5"
            >
              <svg
                className="font-['Inter'] text-[14px] font-[400] leading-[20px] text-default-font h-64 w-64"
                width="1em"
                height="1em"
                viewBox="0 0 210 210"
              >
                <rect
                  x="0"
                  y="0"
                  width="70"
                  height="70"
                  rx="0"
                  ry="0"
                  fill="rgb(16 27 53)"
                />
                <rect
                  x="10"
                  y="10"
                  width="50"
                  height="50"
                  rx="0"
                  ry="0"
                  fill="rgb(255 255 255)"
                />
                <rect
                  x="20"
                  y="20"
                  width="30"
                  height="30"
                  rx="0"
                  ry="0"
                  fill="rgb(16 27 53)"
                />
                <rect
                  x="140"
                  y="0"
                  width="70"
                  height="70"
                  rx="0"
                  ry="0"
                  fill="rgb(16 27 53)"
                />
                <rect
                  x="150"
                  y="10"
                  width="50"
                  height="50"
                  rx="0"
                  ry="0"
                  fill="rgb(255 255 255)"
                />
                <rect
                  x="160"
                  y="20"
                  width="30"
                  height="30"
                  rx="0"
                  ry="0"
                  fill="rgb(16 27 53)"
                />
                <rect
                  x="0"
                  y="140"
                  width="70"
                  height="70"
                  rx="0"
                  ry="0"
                  fill="rgb(16 27 53)"
                />
                <rect
                  x="10"
                  y="150"
                  width="50"
                  height="50"
                  rx="0"
                  ry="0"
                  fill="rgb(255 255 255)"
                />
                <rect
                  x="20"
                  y="160"
                  width="30"
                  height="30"
                  rx="0"
                  ry="0"
                  fill="rgb(16 27 53)"
                />
                <rect
                  x="80"
                  y="0"
                  width="10"
                  height="20"
                  rx="0"
                  ry="0"
                  fill="rgb(16 27 53)"
                />
                <rect
                  x="100"
                  y="10"
                  width="20"
                  height="10"
                  rx="0"
                  ry="0"
                  fill="rgb(16 27 53)"
                />
                <rect
                  x="90"
                  y="30"
                  width="10"
                  height="30"
                  rx="0"
                  ry="0"
                  fill="rgb(16 27 53)"
                />
                <rect
                  x="110"
                  y="40"
                  width="20"
                  height="10"
                  rx="0"
                  ry="0"
                  fill="rgb(16 27 53)"
                />
                <rect
                  x="80"
                  y="80"
                  width="50"
                  height="50"
                  rx="0"
                  ry="0"
                  fill="rgb(37 99 235)"
                />
                <rect
                  x="90"
                  y="90"
                  width="30"
                  height="30"
                  rx="0"
                  ry="0"
                  fill="rgb(255 255 255)"
                />
                <rect
                  x="100"
                  y="100"
                  width="10"
                  height="10"
                  rx="0"
                  ry="0"
                  fill="rgb(16 27 53)"
                />
                <rect
                  x="150"
                  y="80"
                  width="20"
                  height="10"
                  rx="0"
                  ry="0"
                  fill="rgb(16 27 53)"
                />
                <rect
                  x="180"
                  y="90"
                  width="30"
                  height="10"
                  rx="0"
                  ry="0"
                  fill="rgb(16 27 53)"
                />
                <rect
                  x="140"
                  y="110"
                  width="10"
                  height="20"
                  rx="0"
                  ry="0"
                  fill="rgb(16 27 53)"
                />
                <rect
                  x="170"
                  y="110"
                  width="20"
                  height="20"
                  rx="0"
                  ry="0"
                  fill="rgb(16 27 53)"
                />
                <rect
                  x="80"
                  y="150"
                  width="10"
                  height="30"
                  rx="0"
                  ry="0"
                  fill="rgb(16 27 53)"
                />
                <rect
                  x="100"
                  y="150"
                  width="30"
                  height="10"
                  rx="0"
                  ry="0"
                  fill="rgb(16 27 53)"
                />
                <rect
                  x="90"
                  y="180"
                  width="20"
                  height="20"
                  rx="0"
                  ry="0"
                  fill="rgb(16 27 53)"
                />
                <rect
                  x="120"
                  y="170"
                  width="10"
                  height="30"
                  rx="0"
                  ry="0"
                  fill="rgb(16 27 53)"
                />
                <rect
                  x="140"
                  y="150"
                  width="10"
                  height="10"
                  rx="0"
                  ry="0"
                  fill="rgb(16 27 53)"
                />
                <rect
                  x="160"
                  y="150"
                  width="20"
                  height="20"
                  rx="0"
                  ry="0"
                  fill="rgb(16 27 53)"
                />
                <rect
                  x="190"
                  y="150"
                  width="20"
                  height="10"
                  rx="0"
                  ry="0"
                  fill="rgb(16 27 53)"
                />
                <rect
                  x="150"
                  y="180"
                  width="30"
                  height="10"
                  rx="0"
                  ry="0"
                  fill="rgb(16 27 53)"
                />
                <rect
                  x="190"
                  y="180"
                  width="20"
                  height="30"
                  rx="0"
                  ry="0"
                  fill="rgb(16 27 53)"
                />
                <rect
                  x="10"
                  y="80"
                  width="20"
                  height="10"
                  rx="0"
                  ry="0"
                  fill="rgb(16 27 53)"
                />
                <rect
                  x="40"
                  y="90"
                  width="20"
                  height="20"
                  rx="0"
                  ry="0"
                  fill="rgb(16 27 53)"
                />
                <rect
                  x="10"
                  y="110"
                  width="20"
                  height="10"
                  rx="0"
                  ry="0"
                  fill="rgb(16 27 53)"
                />
                <rect
                  x="50"
                  y="120"
                  width="20"
                  height="10"
                  rx="0"
                  ry="0"
                  fill="rgb(16 27 53)"
                />
              </svg>
            </div>
            <div
              className="flex w-full items-center justify-between rounded-xl bg-neutral-50 px-4 py-3"
            >
              <span
                className="font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[20px] text-neutral-900"
              >
                Mã sẽ làm mới sau
              </span>
              <span
                className="font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-brand-700"
              >
                00:45
              </span>
            </div>
            <p
              className="w-full font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[18px] text-neutral-600"
            >
              Giữ màn hình này sáng để thành viên quét mã nhanh chóng.
            </p>
          </div>
          <div
            className="flex flex-col items-start gap-5 rounded-3xl border border-solid border-neutral-200 bg-white px-6 py-6"
          >
            <div
              className="flex w-full flex-wrap items-end justify-between gap-3"
            >
              <div
                className="flex flex-col items-start gap-1"
              >
                <h2
                  className="text-heading-3 font-heading-3 text-neutral-900"
                >
                  Danh sách điểm danh
                </h2>
                <p
                  className="font-['Be_Vietnam_Pro'] text-[13px] font-[400] leading-[20px] text-neutral-600"
                >
                  Trạng thái của các thành viên trong đội.
                </p>
              </div>
              <span
                className="font-['Be_Vietnam_Pro'] text-[13px] font-[600] leading-[20px] text-neutral-700"
              >
                4 thành viên
              </span>
            </div>
            <div
              className="w-full gap-3 grid grid-cols-3 items-stretch mobile:grid-cols-1 mobile:items-stretch"
            >
              <div
                className="flex flex-col items-start gap-1 rounded-xl bg-success-50 px-4 py-4"
              >
                <span
                  className="font-['Be_Vietnam_Pro'] text-[24px] font-[700] leading-[32px] text-success-800"
                >
                  2
                </span>
                <span
                  className="font-['Be_Vietnam_Pro'] text-[12px] font-[500] leading-[18px] text-success-800"
                >
                  Đã có mặt
                </span>
              </div>
              <div
                className="flex flex-col items-start gap-1 rounded-xl bg-warning-50 px-4 py-4"
              >
                <span
                  className="font-['Be_Vietnam_Pro'] text-[24px] font-[700] leading-[32px] text-warning-800"
                >
                  1
                </span>
                <span
                  className="font-['Be_Vietnam_Pro'] text-[12px] font-[500] leading-[18px] text-warning-800"
                >
                  Đang xác nhận
                </span>
              </div>
              <div
                className="flex flex-col items-start gap-1 rounded-xl bg-neutral-100 px-4 py-4"
              >
                <span
                  className="font-['Be_Vietnam_Pro'] text-[24px] font-[700] leading-[32px] text-neutral-900"
                >
                  1
                </span>
                <span
                  className="font-['Be_Vietnam_Pro'] text-[12px] font-[500] leading-[18px] text-neutral-700"
                >
                  Chưa điểm danh
                </span>
              </div>
            </div>
            <div
              className="flex w-full flex-col items-start gap-1"
            >
              <div
                className="flex w-full items-center gap-3 border-b border-solid border-neutral-200 py-3"
              >
                <Avatar
                  size="medium"
                  image="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&q=80&auto=format&fit=crop"
                />
                <div
                  className="flex grow shrink-0 basis-0 flex-col items-start"
                >
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    Minh Trần · Đội trưởng
                  </span>
                  <span
                    className="text-caption font-caption text-subtext-color"
                  >
                    Có mặt lúc 18:48
                  </span>
                </div>
                <Badge variant="success">
                  Đã có mặt
                </Badge>
              </div>
              <div
                className="flex w-full items-center gap-3 border-b border-solid border-neutral-200 py-3"
              >
                <Avatar
                  size="medium"
                  image="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80&auto=format&fit=crop"
                />
                <div
                  className="flex grow shrink-0 basis-0 flex-col items-start"
                >
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    Thu Hà
                  </span>
                  <span
                    className="text-caption font-caption text-subtext-color"
                  >
                    Có mặt lúc 18:56
                  </span>
                </div>
                <Badge variant="success">
                  Đã có mặt
                </Badge>
              </div>
              <div
                className="flex w-full items-center gap-3 border-b border-solid border-neutral-200 py-3"
              >
                <Avatar
                  size="medium"
                  image="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80&auto=format&fit=crop"
                />
                <div
                  className="flex grow shrink-0 basis-0 flex-col items-start"
                >
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    Đức Lê
                  </span>
                  <span
                    className="text-caption font-caption text-subtext-color"
                  >
                    Quét mã lúc 18:59
                  </span>
                </div>
                <Badge variant="warning">
                  Đang xác nhận
                </Badge>
              </div>
              <div
                className="flex w-full items-center gap-3 py-3"
              >
                <Avatar
                  size="medium"
                  image="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&q=80&auto=format&fit=crop"
                />
                <div
                  className="flex grow shrink-0 basis-0 flex-col items-start"
                >
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    Quang Huy
                  </span>
                  <span
                    className="text-caption font-caption text-subtext-color"
                  >
                    Chưa quét mã
                  </span>
                </div>
                <Badge variant="neutral">
                  Chưa điểm danh
                </Badge>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default HostCheckinQrCode;
