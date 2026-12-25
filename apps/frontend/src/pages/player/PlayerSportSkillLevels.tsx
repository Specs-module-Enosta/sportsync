"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Avatar } from "@/ui/components/Avatar";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";

function PlayerSportSkillLevel() {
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
              className="flex h-10 w-10 flex-none items-center justify-center rounded-md border border-solid border-neutral-border relative"
              data-layer-name="Bell"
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
            className="flex h-8 items-center rounded-sm px-3 flex-none cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/tong-quan"); }}
          >
            <span
              className="text-caption-bold font-caption-bold text-default-font"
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
          className="flex w-full flex-col items-start gap-5 px-8 py-6 mobile:gap-4 mobile:px-4 mobile:py-4"
          data-layer-name="Content"
        >
          <div
            className="flex w-full items-end justify-between gap-4 mobile:flex-col mobile:items-start"
            data-layer-name="Page Header"
          >
            <div
              className="flex flex-col items-start gap-1"
            >
              <span
                className="text-heading-1 font-heading-1 text-default-font"
              >
                Trình độ thể thao
              </span>
              <span
                className="text-body font-body text-subtext-color"
              >
                Khai báo trình độ cho từng môn để được ghép đội phù hợp. Cộng
                đồng sẽ đánh giá lại sau mỗi trận.
              </span>
            </div>
            <Button
              variant="primary"
              onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/ho-so-ca-nhan"); }}
            >
              Lưu thay đổi
            </Button>
          </div>
          <div
            className="flex w-full items-start gap-3 rounded-md border border-solid border-[#fde68a] bg-warning-50 px-4 py-3"
            data-layer-name="Scale Notice"
          >
            <span
              className="text-body-bold font-body-bold text-warning-800"
            >
              Lưu ý:
            </span>
            <span
              className="grow shrink-0 basis-0 text-body font-body text-warning-800"
            >
              Thang trình độ 4 mức dưới đây là tạm thời, đang chờ SportSync
              công bố tiêu chí chính thức.
            </span>
          </div>
          <div
            className="flex w-full flex-col items-start gap-4 rounded-lg bg-default-background px-6 py-5 border border-solid border-neutral-border border-l-4 border-l-badminton-600 mobile:px-4"
            data-layer-name="Sport Card – Cầu lông"
          >
            <div
              className="flex w-full items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <span
                  className="whitespace-nowrap text-heading-2 font-heading-2 text-default-font"
                >
                  Cầu lông
                </span>
                <Badge variant="badminton">
                  Đã khai báo
                </Badge>
              </div>
              <span
                className="text-caption font-caption text-subtext-color mobile:hidden"
              >
                Cập nhật 02/12
              </span>
            </div>
            <div
              className="flex w-full flex-col items-start gap-2"
            >
              <span
                className="text-caption-bold font-caption-bold text-subtext-color"
              >
                Trình độ tự đánh giá
              </span>
              <div
                className="flex w-full items-center gap-1 rounded-md bg-neutral-100 px-1 py-1"
                data-layer-name="Level Selector"
              >
                <div
                  className="flex grow shrink-0 basis-0 items-center justify-center rounded-sm px-2 py-2"
                >
                  <span
                    className="whitespace-nowrap text-body font-body text-default-font"
                  >
                    Mới chơi
                  </span>
                </div>
                <div
                  className="flex grow shrink-0 basis-0 items-center justify-center rounded-sm px-2 py-2"
                >
                  <span
                    className="whitespace-nowrap text-body font-body text-default-font"
                  >
                    Trung bình
                  </span>
                </div>
                <div
                  className="flex grow shrink-0 basis-0 items-center justify-center rounded-sm bg-default-background px-2 py-2 shadow-sm"
                >
                  <span
                    className="whitespace-nowrap text-body-bold font-body-bold text-badminton-700"
                  >
                    Khá
                  </span>
                </div>
                <div
                  className="flex grow shrink-0 basis-0 items-center justify-center rounded-sm px-2 py-2"
                >
                  <span
                    className="whitespace-nowrap text-body font-body text-default-font"
                  >
                    Giỏi
                  </span>
                </div>
              </div>
              <span
                className="text-body font-body text-subtext-color"
              >
                Khá: đánh đều tay, kiểm soát cầu tốt, nắm được chiến thuật đánh
                đôi cơ bản.
              </span>
            </div>
            <div
              className="flex w-full gap-3 items-stretch mobile:flex-col"
            >
              <div
                className="flex grow shrink-0 basis-0 flex-col items-start gap-1 self-stretch rounded-md bg-neutral-50 px-4 py-3"
              >
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  Tự đánh giá
                </span>
                <span
                  className="text-body-bold font-body-bold text-default-font"
                >
                  Khá
                </span>
              </div>
              <div
                className="flex grow shrink-0 basis-0 flex-col items-start gap-1 self-stretch rounded-md bg-badminton-50 px-4 py-3"
              >
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  Đánh giá từ người chơi
                </span>
                <span
                  className="text-body-bold font-body-bold text-badminton-700"
                >
                  Khá · 18 lượt đánh giá
                </span>
              </div>
            </div>
          </div>
          <div
            className="flex w-full flex-col items-start gap-4 rounded-lg bg-default-background px-6 py-5 border border-solid border-neutral-border border-l-4 border-l-pickleball-600 mobile:px-4"
            data-layer-name="Sport Card – Pickleball"
          >
            <div
              className="flex w-full items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <span
                  className="whitespace-nowrap text-heading-2 font-heading-2 text-default-font"
                >
                  Pickleball
                </span>
                <Badge variant="pickleball">
                  Đã khai báo
                </Badge>
              </div>
              <span
                className="text-caption font-caption text-subtext-color mobile:hidden"
              >
                Cập nhật 20/11
              </span>
            </div>
            <div
              className="flex w-full flex-col items-start gap-2"
            >
              <span
                className="text-caption-bold font-caption-bold text-subtext-color"
              >
                Trình độ tự đánh giá
              </span>
              <div
                className="flex w-full items-center gap-1 rounded-md bg-neutral-100 px-1 py-1"
                data-layer-name="Level Selector"
              >
                <div
                  className="flex grow shrink-0 basis-0 items-center justify-center rounded-sm px-2 py-2"
                >
                  <span
                    className="whitespace-nowrap text-body font-body text-default-font"
                  >
                    Mới chơi
                  </span>
                </div>
                <div
                  className="flex grow shrink-0 basis-0 items-center justify-center rounded-sm bg-default-background px-2 py-2 shadow-sm"
                >
                  <span
                    className="whitespace-nowrap text-body-bold font-body-bold text-pickleball-700"
                  >
                    Trung bình
                  </span>
                </div>
                <div
                  className="flex grow shrink-0 basis-0 items-center justify-center rounded-sm px-2 py-2"
                >
                  <span
                    className="whitespace-nowrap text-body font-body text-default-font"
                  >
                    Khá
                  </span>
                </div>
                <div
                  className="flex grow shrink-0 basis-0 items-center justify-center rounded-sm px-2 py-2"
                >
                  <span
                    className="whitespace-nowrap text-body font-body text-default-font"
                  >
                    Giỏi
                  </span>
                </div>
              </div>
              <span
                className="text-body font-body text-subtext-color"
              >
                Trung bình: giao bóng và đỡ bóng ổn định, đang làm quen với lối
                chơi ở khu bếp (kitchen).
              </span>
            </div>
            <div
              className="flex w-full gap-3 items-stretch mobile:flex-col"
            >
              <div
                className="flex grow shrink-0 basis-0 flex-col items-start gap-1 self-stretch rounded-md bg-neutral-50 px-4 py-3"
              >
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  Tự đánh giá
                </span>
                <span
                  className="text-body-bold font-body-bold text-default-font"
                >
                  Trung bình
                </span>
              </div>
              <div
                className="flex grow shrink-0 basis-0 flex-col items-start gap-1 self-stretch rounded-md bg-neutral-50 px-4 py-3"
              >
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  Đánh giá từ người chơi
                </span>
                <span
                  className="text-body-bold font-body-bold text-default-font"
                >
                  Trung bình · 2 lượt đánh giá
                </span>
              </div>
            </div>
          </div>
          <div
            className="flex w-full flex-col items-start gap-4 rounded-lg bg-default-background px-6 py-5 border border-dashed border-neutral-300 border-l-4 border-l-football-600 mobile:px-4"
            data-layer-name="Sport Card – Bóng đá (trống)"
          >
            <div
              className="flex w-full items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <span
                  className="whitespace-nowrap text-heading-2 font-heading-2 text-default-font"
                >
                  Bóng đá
                </span>
                <Badge variant="neutral">
                  Chưa khai báo
                </Badge>
              </div>
            </div>
            <div
              className="flex w-full items-center justify-between rounded-md bg-football-50 px-4 py-4 gap-4 mobile:flex-col mobile:items-start"
            >
              <div
                className="flex flex-col items-start gap-1"
              >
                <span
                  className="text-body-bold font-body-bold text-default-font"
                >
                  Bạn chưa khai báo trình độ Bóng đá
                </span>
                <span
                  className="text-body font-body text-subtext-color"
                >
                  Khai báo để tham gia các đội Bóng đá phù hợp với khả năng của
                  bạn.
                </span>
              </div>
              <Button
                variant="secondary"
                onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/chinh-sua-ho-so"); }}
              >
                Khai báo trình độ
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PlayerSportSkillLevel;
