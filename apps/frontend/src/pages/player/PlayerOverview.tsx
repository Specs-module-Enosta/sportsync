"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Avatar } from "@/ui/components/Avatar";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";

function PlayerOverview() {
  const navigate = useNavigate();
  return (
    <div
      className="flex w-full flex-col items-start bg-page-background min-h-full"
    >
      <AppHeader mode="player" />
      <div
        className="flex w-full flex-col items-start"
        data-layer-name="Main"
      >
        <header
          className="hidden items-start"
          data-layer-name="Topbar"
        >
          <div
            className="flex items-center gap-2 rounded-md border border-solid border-neutral-border px-3 py-2 w-full max-w-[420px] mobile:hidden"
          >
            <svg
              className="text-body font-body text-subtext-color"
              width="1em"
              height="1em"
              viewBox="0 0 24 24"
            >
              <path
                d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14"
                fill="currentColor"
                fillOpacity="1"
              />
            </svg>
            <input
              className="grow shrink-0 basis-0 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
              placeholder="Tìm đội, người chơi"
              defaultValue=""
              type="text"
            />
          </div>
          <div
            className="hidden items-center gap-2 mobile:flex"
          >
            <div
              className="flex h-8 w-8 flex-none items-center justify-center rounded-sm bg-neutral-900"
            >
              <svg
                className="text-heading-3 font-heading-3 text-accent-400"
                width="1em"
                height="1em"
                viewBox="0 0 24 24"
              >
                <path
                  d="M4 15.5C7 9 12 7 20 6.5c-3 1.5-5.2 3.6-6.4 6.3 2.2-.4 4.3-.2 6.4.7-5.3.4-10.6 1.2-16 2"
                  fill="currentColor"
                  fillOpacity="1"
                />
              </svg>
            </div>
            <span
              className="text-heading-3 font-heading-3 text-default-font"
            >
              SportSync
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Button
              className="mobile:hidden"
              onClick={(e) => { e.stopPropagation(); navigate("/tao-doi-1-thong-tin-doi"); }}
            >
              Tạo đội
            </Button>
            <div
              className="flex h-10 w-10 flex-none items-center justify-center rounded-md border border-solid border-neutral-border relative cursor-pointer"
              data-layer-name="Bell" onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/trung-tam-thong-bao"); }}
            >
              <svg
                className="text-heading-3 font-heading-3 text-default-font"
                width="1em"
                height="1em"
                viewBox="0 0 24 24"
              >
                <path
                  d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2m6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1z"
                  fill="currentColor"
                  fillOpacity="1"
                />
              </svg>
              <div
                className="flex h-2.5 w-2.5 flex-none items-start rounded-full bg-error-500 absolute top-2 right-2 shrink"
              />
            </div>
            <Avatar
              image="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80&auto=format&fit=crop" onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/ho-so-ca-nhan"); }}
            />
          </div>
        </header>
        <div
          className="hidden items-start"
          data-layer-name="Mobile Nav"
        >
          <div
            className="flex h-8 items-center rounded-sm bg-brand-50 px-3 flex-none"
          >
            <span
              className="text-caption-bold font-caption-bold text-brand-700"
            >
              Tổng quan
            </span>
          </div>
          <div
            className="flex h-8 items-center rounded-sm px-3 flex-none cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/doi-cua-toi"); }}
          >
            <span
              className="text-caption-bold font-caption-bold text-default-font"
            >
              Đội của tôi
            </span>
          </div>
          <div
            className="flex h-8 items-center rounded-sm px-3 flex-none cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/trang-thai/vao-danh-sach-cho"); }}
          >
            <span
              className="text-caption-bold font-caption-bold text-default-font"
            >
              Danh sách chờ
            </span>
          </div>
          <div
            className="flex h-8 items-center rounded-sm px-3 flex-none cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/giao-dich-cua-toi"); }}
          >
            <span
              className="text-caption-bold font-caption-bold text-default-font"
            >
              Giao dịch
            </span>
          </div>
          <div
            className="flex h-8 items-center rounded-sm px-3 flex-none cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/trust-score"); }}
          >
            <span
              className="text-caption-bold font-caption-bold text-default-font"
            >
              Trust Score
            </span>
          </div>
        </div>
        <div
          className="flex w-full flex-col items-start gap-6 px-8 py-6 mobile:gap-4 mobile:px-4 mobile:py-4"
          data-layer-name="Content"
        >
          <div
            className="flex w-full items-end justify-between gap-4 mobile:flex-col mobile:items-start"
          >
            <div
              className="flex flex-col items-start gap-1"
            >
              <h1
                className="text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2"
              >
                Chào Thu Hà
              </h1>
              <span
                className="text-body font-body text-subtext-color"
              >
                Bạn có 3 đội trong tuần này và 2 việc cần xử lý.
              </span>
            </div>
            <div
              className="flex items-center gap-3 rounded-lg border border-solid border-neutral-border bg-default-background px-4 py-2.5"
              data-layer-name="Availability"
            >
              <div
                className="flex flex-col items-start"
              >
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  Trạng thái của bạn
                </span>
                <span
                  className="text-body-bold font-body-bold text-success-700"
                >
                  Sẵn sàng tham gia
                </span>
              </div>
              <div
                className="flex h-6 w-11 flex-none items-center justify-end rounded-full bg-success-600 px-0.5"
              >
                <div
                  className="flex h-5 w-5 flex-none items-start rounded-full bg-white shadow-sm shrink"
                />
              </div>
            </div>
          </div>
          <div
            className="w-full gap-4 grid grid-cols-2 items-stretch mobile:grid-cols-1 mobile:items-stretch"
            data-layer-name="Action Needed"
          >
            <div
              className="flex items-center gap-4 rounded-xl border border-solid border-warning-500 bg-warning-50 px-5 py-4"
            >
              <div
                className="flex grow shrink-0 basis-0 flex-col items-start gap-1"
              >
                <span
                  className="text-caption-bold font-caption-bold text-warning-800"
                >
                  Cần thanh toán
                </span>
                <span
                  className="text-body-bold font-body-bold text-default-font"
                >
                  Pickleball đôi sau giờ làm · 80.000đ
                </span>
                <span
                  className="text-caption font-caption text-warning-800"
                >
                  Cut Off lúc 12:00, T5 18/12
                </span>
              </div>
              <Button
                size="small"
                onClick={(e) => { e.stopPropagation(); navigate("/thanh-toan"); }}
              >
                Thanh toán
              </Button>
            </div>
            <div
              className="flex items-center gap-4 rounded-xl border border-solid border-success-600 bg-success-50 px-5 py-4"
            >
              <div
                className="flex grow shrink-0 basis-0 flex-col items-start gap-1"
              >
                <span
                  className="text-caption-bold font-caption-bold text-success-800"
                >
                  Lời mời từ danh sách chờ
                </span>
                <span
                  className="text-body-bold font-body-bold text-default-font"
                >
                  Đá sân 7 giao lưu Chủ nhật
                </span>
                <span
                  className="text-caption font-caption text-success-800"
                >
                  Hết hạn sau 00:58:12
                </span>
              </div>
              <Button
                variant="dark"
                size="small"
                onClick={(e) => { e.stopPropagation(); navigate("/trang-thai/loi-moi-thay-the"); }}
              >
                Xem lời mời
              </Button>
            </div>
          </div>
          <div
            className="flex w-full items-start gap-6 mobile:flex-col mobile:gap-4 mobile:items-stretch"
            data-layer-name="Columns"
          >
            <div
              className="flex min-w-[0px] grow shrink-0 basis-0 flex-col items-start gap-4 rounded-xl border border-solid border-neutral-border bg-default-background px-6 py-5 mobile:min-w-0 mobile:flex-none mobile:px-4"
              data-layer-name="Upcoming"
            >
              <div
                className="flex w-full items-center justify-between"
              >
                <span
                  className="text-heading-3 font-heading-3 text-default-font"
                >
                  Đội sắp tới
                </span>
                <span
                  className="text-caption-bold font-caption-bold text-brand-700 cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/doi-cua-toi"); }}
                >
                  Xem tất cả
                </span>
              </div>
              <div
                className="flex w-full items-center gap-4 rounded-lg border border-solid border-neutral-border px-4 py-3 mobile:gap-3 mobile:px-3 cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/chi-tiet-doi-cua-toi"); }}
              >
                <div
                  className="flex w-14 flex-none flex-col items-center rounded-md bg-badminton-50 py-2"
                >
                  <span
                    className="text-caption-bold font-caption-bold text-badminton-700"
                  >
                    T6
                  </span>
                  <span
                    className="text-heading-2 font-heading-2 text-badminton-700"
                  >
                    19
                  </span>
                </div>
                <div
                  className="flex min-w-[0px] grow shrink-0 basis-0 flex-col items-start gap-1"
                >
                  <div
                    className="flex flex-wrap items-center gap-2"
                  >
                    <Badge variant="badminton">
                      Cầu lông
                    </Badge>
                    <Badge variant="success">
                      Đã thanh toán
                    </Badge>
                  </div>
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    Cầu lông đôi tối thứ Sáu
                  </span>
                  <span
                    className="text-caption font-caption text-subtext-color"
                  >
                    19:00 – 21:00 · Sân Cầu lông Tiên Sơn, Hải Châu · Sân 3
                  </span>
                </div>
                <div
                  className="flex flex-col items-end gap-1 mobile:hidden"
                >
                  <span
                    className="text-caption font-caption text-subtext-color"
                  >
                    Đội
                  </span>
                  <span
                    className="text-caption-bold font-caption-bold text-warning-700"
                  >
                    Đang chờ đủ người
                  </span>
                </div>
              </div>
              <div
                className="flex w-full items-center gap-4 rounded-lg border border-solid border-neutral-border px-4 py-3 mobile:gap-3 mobile:px-3"
              >
                <div
                  className="flex w-14 flex-none flex-col items-center rounded-md bg-pickleball-50 py-2"
                >
                  <span
                    className="text-caption-bold font-caption-bold text-pickleball-700"
                  >
                    T6
                  </span>
                  <span
                    className="text-heading-2 font-heading-2 text-pickleball-700"
                  >
                    19
                  </span>
                </div>
                <div
                  className="flex min-w-[0px] grow shrink-0 basis-0 flex-col items-start gap-1"
                >
                  <div
                    className="flex flex-wrap items-center gap-2"
                  >
                    <Badge variant="pickleball">
                      Pickleball
                    </Badge>
                    <Badge variant="warning">
                      Đang chờ thanh toán
                    </Badge>
                  </div>
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    Pickleball đôi sau giờ làm
                  </span>
                  <span
                    className="text-caption font-caption text-subtext-color"
                  >
                    17:30 – 19:00 · CLB Pickleball Sơn Trà, Đà Nẵng · Sân A
                  </span>
                </div>
                <div
                  className="flex flex-col items-end gap-1 mobile:hidden"
                >
                  <span
                    className="text-caption font-caption text-subtext-color"
                  >
                    Đội
                  </span>
                  <span
                    className="text-caption-bold font-caption-bold text-success-700"
                  >
                    Đang mở
                  </span>
                </div>
              </div>
              <div
                className="flex w-full items-center gap-4 rounded-lg border border-solid border-neutral-border px-4 py-3 mobile:gap-3 mobile:px-3"
              >
                <div
                  className="flex w-14 flex-none flex-col items-center rounded-md bg-football-50 py-2"
                >
                  <span
                    className="text-caption-bold font-caption-bold text-football-700"
                  >
                    CN
                  </span>
                  <span
                    className="text-heading-2 font-heading-2 text-football-700"
                  >
                    21
                  </span>
                </div>
                <div
                  className="flex min-w-[0px] grow shrink-0 basis-0 flex-col items-start gap-1"
                >
                  <div
                    className="flex flex-wrap items-center gap-2"
                  >
                    <Badge variant="football">
                      Bóng đá
                    </Badge>
                    <Badge variant="brand">
                      Danh sách chờ #1
                    </Badge>
                  </div>
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    Đá sân 7 giao lưu Chủ nhật
                  </span>
                  <span
                    className="text-caption font-caption text-subtext-color"
                  >
                    17:00 – 18:30 · Sân bóng đá Tuyên Sơn, Hải Châu · Sân 2
                  </span>
                </div>
                <div
                  className="flex flex-col items-end gap-1 mobile:hidden"
                >
                  <span
                    className="text-caption font-caption text-subtext-color"
                  >
                    Đội
                  </span>
                  <span
                    className="text-caption-bold font-caption-bold text-subtext-color"
                  >
                    Hết slot
                  </span>
                </div>
              </div>
            </div>
            <div
              className="flex w-80 flex-none flex-col items-start gap-4 mobile:w-full mobile:flex-none"
              data-layer-name="Side"
            >
              <div
                className="flex w-full flex-col items-start gap-4 rounded-xl bg-neutral-900 px-5 py-5"
                data-layer-name="Trust Card"
              >
                <div
                  className="flex w-full items-center justify-between"
                >
                  <span
                    className="text-body-bold font-body-bold text-white"
                  >
                    Trust Score
                  </span>
                  <span
                    className="text-caption-bold font-caption-bold text-accent-300 cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/trust-score"); }}
                  >
                    Xem chi tiết
                  </span>
                </div>
                <div className="flex items-end gap-2">
                  <span
                    className="text-display font-display text-white"
                  >
                    92
                  </span>
                  <span
                    className="text-caption font-caption text-neutral-300 pb-3"
                  >
                    +2 trong 30 ngày qua
                  </span>
                </div>
                <div
                  className="flex w-full flex-col items-start gap-2 border-t border-solid border-neutral-700 pt-3"
                >
                  <div
                    className="flex w-full items-center justify-between"
                  >
                    <span
                      className="text-caption font-caption text-neutral-300"
                    >
                      Điểm danh đúng giờ
                    </span>
                    <span
                      className="text-caption-bold font-caption-bold text-white"
                    >
                      46/48 đội
                    </span>
                  </div>
                  <div
                    className="flex w-full items-center justify-between"
                  >
                    <span
                      className="text-caption font-caption text-neutral-300"
                    >
                      Rút lui sát giờ
                    </span>
                    <span
                      className="text-caption-bold font-caption-bold text-white"
                    >
                      1 lần
                    </span>
                  </div>
                </div>
              </div>
              <div
                className="flex w-full flex-col items-start gap-3 rounded-xl border border-solid border-neutral-border bg-default-background px-5 py-5"
                data-layer-name="Skills"
              >
                <div
                  className="flex w-full items-center justify-between"
                >
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    Trình độ của bạn
                  </span>
                  <span
                    className="text-caption-bold font-caption-bold text-brand-700 cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/trinh-do-the-thao"); }}
                  >
                    Cập nhật
                  </span>
                </div>
                <div
                  className="flex w-full items-center justify-between"
                >
                  <Badge variant="badminton">
                    Cầu lông
                  </Badge>
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    Khá
                  </span>
                </div>
                <div
                  className="flex w-full items-center justify-between"
                >
                  <Badge variant="pickleball">
                    Pickleball
                  </Badge>
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    Trung bình
                  </span>
                </div>
                <div
                  className="flex w-full items-center justify-between"
                >
                  <Badge variant="football">
                    Bóng đá
                  </Badge>
                  <span
                    className="text-body font-body text-subtext-color"
                  >
                    Chưa khai báo
                  </span>
                </div>
              </div>
              <div
                className="flex w-full flex-col items-start gap-3 rounded-xl border border-solid border-neutral-border bg-default-background px-5 py-5"
                data-layer-name="Reviews Pending"
              >
                <span
                  className="text-body-bold font-body-bold text-default-font"
                >
                  Chờ bạn đánh giá
                </span>
                <div
                  className="flex w-full items-center gap-3"
                >
                  <div
                    className="flex grow shrink-0 basis-0 flex-col items-start"
                  >
                    <span
                      className="text-body font-body text-default-font"
                    >
                      Cầu lông đôi tối thứ Sáu (12/12)
                    </span>
                    <span
                      className="text-caption font-caption text-subtext-color"
                    >
                      5 người chơi cùng
                    </span>
                  </div>
                  <Button
                    variant="secondary"
                    size="small"
                    onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/danh-gia-nguoi-choi"); }}
                  >
                    Đánh giá
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PlayerOverview;
