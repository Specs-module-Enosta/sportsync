"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";

function PlayerRatePlayers() {
  const navigate = useNavigate();
  return (
    <div
      className="flex w-full flex-col items-start bg-page-background min-h-full"
    >
      <AppHeader mode="player" />
      <main
        className="flex w-full max-w-[1040px] flex-col items-start gap-6 px-6 py-10 mx-auto mobile:gap-4 mobile:px-4 mobile:pt-6 mobile:pb-24"
      >
        <header
          className="flex w-full flex-col items-start gap-2"
        >
          <h1
            className="text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2"
          >
            Đánh giá người chơi
          </h1>
          <p
            className="max-w-[672px] text-body font-body text-subtext-color"
          >
            Chỉ người có tên trong danh sách trận đã hoàn thành mới có thể đánh
            giá thành viên khác. Người nhận không thấy tên hay ảnh của người
            gửi.
          </p>
        </header>
        <Badge
          className="h-6 w-full flex-none"
          variant="warning"
        >
          Bản xem trước · dữ liệu và thao tác chỉ lưu trong phiên demo
        </Badge>
        <section
          className="w-full items-start gap-5 grid grid-cols-[0.85fr_1.15fr] mobile:grid-cols-1"
        >
          <div
            className="flex grow shrink-0 basis-0 flex-col items-start gap-4"
          >
            <article
              className="flex w-full flex-col items-start gap-2 rounded-xl border border-solid border-neutral-border bg-default-background px-5 py-5"
            >
              <div className="flex items-center gap-2">
                <Badge variant="brand">
                  Bóng đá
                </Badge>
                <Badge variant="success">
                  Đã hoàn thành
                </Badge>
              </div>
              <h2
                className="text-heading-3 font-heading-3 text-default-font"
              >
                Bóng đá giao lưu sau giờ làm
              </h2>
              <p
                className="text-body font-body text-subtext-color"
              >
                15/12 · 19:00–20:30 · Cẩm Lệ, Đà Nẵng
              </p>
            </article>
            <h2
              className="text-heading-3 font-heading-3 text-default-font"
            >
              Thành viên cùng trận
            </h2>
            <Button
              className="h-10 w-full flex-none justify-start"
              variant="secondary"
              onClick={() => {}}
            >
              Linh Nguyễn · Chưa đánh giá
            </Button>
            <Button
              className="h-10 w-full flex-none justify-start"
              variant="secondary"
              onClick={() => {}}
            >
              Minh Phạm · Chưa đánh giá
            </Button>
            <Button
              className="h-10 w-full flex-none justify-start"
              variant="secondary"
              onClick={() => {}}
            >
              Quốc Anh · Chưa đánh giá
            </Button>
            <p
              className="text-caption font-caption text-subtext-color"
            >
              Bạn không thể tự đánh giá mình. Mỗi người chỉ gửi một đánh giá cho
              mỗi trận.
            </p>
          </div>
          <section
            className="flex grow shrink-0 basis-0 flex-col items-start gap-4 rounded-xl border border-solid border-neutral-border bg-default-background px-5 py-5 mobile:px-4 mobile:py-4"
          >
            <div className="flex flex-col items-start">
              <p
                className="grow shrink-0 basis-0 text-caption font-caption text-subtext-color"
              >
                Đang đánh giá
              </p>
              <h2
                className="grow shrink-0 basis-0 text-heading-3 font-heading-3 text-default-font mt-1"
              >
                Linh Nguyễn
              </h2>
            </div>
            <div
              className="flex w-full flex-col items-start gap-4"
            >
              <div
                className="flex w-full flex-wrap items-center justify-between border-b border-solid border-neutral-border pb-3 gap-2"
              >
                <span
                  className="text-body font-body text-default-font"
                >
                  Thái độ và tinh thần thể thao
                </span>
                <span
                  className="text-heading-3 font-heading-3 text-neutral-400"
                >
                  ☆ ☆ ☆ ☆ ☆
                </span>
              </div>
              <div
                className="flex w-full flex-wrap items-center justify-between border-b border-solid border-neutral-border pb-3 gap-2"
              >
                <span
                  className="text-body font-body text-default-font"
                >
                  Đúng giờ
                </span>
                <span
                  className="text-heading-3 font-heading-3 text-neutral-400"
                >
                  ☆ ☆ ☆ ☆ ☆
                </span>
              </div>
              <div
                className="flex w-full flex-wrap items-center justify-between border-b border-solid border-neutral-border pb-3 gap-2"
              >
                <span
                  className="text-body font-body text-default-font"
                >
                  Tinh thần hợp tác
                </span>
                <span
                  className="text-heading-3 font-heading-3 text-neutral-400"
                >
                  ☆ ☆ ☆ ☆ ☆
                </span>
              </div>
              <div
                className="flex w-full flex-wrap items-center justify-between border-b border-solid border-neutral-border pb-3 gap-2"
              >
                <span
                  className="text-body font-body text-default-font"
                >
                  Kỹ năng thi đấu (cập nhật Skill Level)
                </span>
                <span
                  className="text-heading-3 font-heading-3 text-neutral-400"
                >
                  ☆ ☆ ☆ ☆ ☆
                </span>
              </div>
              <div
                className="flex w-full flex-wrap items-center justify-between border-b border-solid border-neutral-border pb-3 gap-2"
              >
                <span
                  className="text-body font-body text-default-font"
                >
                  Ý thức và trách nhiệm
                </span>
                <span
                  className="text-heading-3 font-heading-3 text-neutral-400"
                >
                  ☆ ☆ ☆ ☆ ☆
                </span>
              </div>
            </div>
            <p
              className="text-caption font-caption text-subtext-color"
            >
              Chọn từ 1 đến 5 sao cho từng tiêu chí. Nhận xét là tùy chọn.
            </p>
            <textarea
              className="w-full rounded-lg border border-solid border-neutral-border px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
              placeholder="Chia sẻ góp ý tôn trọng, không thêm thông tin nhận dạng cá nhân"
              defaultValue=""
            />
            <div
              className="flex w-full flex-col items-start gap-2 rounded-lg bg-neutral-50 px-3 py-3"
            >
              <span
                className="text-body-bold font-body-bold text-info-700"
              >
                Ẩn danh
              </span>
              <p
                className="text-caption font-caption text-subtext-color"
              >
                Người nhận không thấy tên hoặc ảnh của bạn. Không thể sửa sau
                khi gửi; quy tắc công bố chưa được cấu hình.
              </p>
            </div>
            <Button
              className="h-10 w-full flex-none"
              variant="primary"
              onClick={(e) => { e.stopPropagation(); navigate("/trang-thai/danh-gia-xac-nhan-gui"); }}
            >
              Tiếp tục gửi đánh giá
            </Button>
          </section>
        </section>
      </main>
    </div>
  );
}

export default PlayerRatePlayers;
