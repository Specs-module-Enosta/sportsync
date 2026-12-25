"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";

function PlayerMyMatches() {
  const navigate = useNavigate();
  return (
    <div
      className="flex w-full flex-col items-start bg-page-background min-h-full"
    >
      <AppHeader mode="player" />
      <main
        className="flex w-full max-w-[1120px] flex-col items-start gap-7 px-6 py-10 mx-auto mobile:gap-5 mobile:px-4 mobile:pt-6 mobile:pb-24"
      >
        <header
          className="flex w-full flex-wrap items-end gap-4"
        >
          <div
            className="flex flex-col items-start mr-auto"
          >
            <h1
              className="grow shrink-0 basis-0 text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2"
            >
              Đội của tôi
            </h1>
            <p
              className="grow shrink-0 basis-0 text-body font-body text-subtext-color mt-2"
            >
              Lịch ra sân, đội bạn tổ chức và việc cần làm sau trận.
            </p>
          </div>
          <Button
            variant="primary"
            onClick={(e) => { e.stopPropagation(); navigate("/tao-doi-1-thong-tin-doi"); }}
          >
            Tạo đội mới
          </Button>
        </header>
        <section
          className="flex w-full flex-col items-start gap-4"
        >
          <nav
            className="flex w-full items-center gap-2 overflow-x-auto mobile:px-0 mobile:pt-0 mobile:pb-2"
          >
            <div
              className="flex h-9 items-center rounded-md bg-brand-600 px-3 flex-none"
            >
              <span
                className="text-caption-bold font-caption-bold text-white"
              >
                Sắp diễn ra · 1
              </span>
            </div>
            <div
              className="flex h-9 items-center rounded-md border border-solid border-neutral-border bg-default-background px-3 flex-none"
            >
              <span
                className="text-caption-bold font-caption-bold text-default-font"
              >
                Đã tham gia · 1
              </span>
            </div>
            <div
              className="flex h-9 items-center rounded-md border border-solid border-neutral-border bg-default-background px-3 flex-none"
            >
              <span
                className="text-caption-bold font-caption-bold text-default-font"
              >
                Đang chờ thanh toán · 1
              </span>
            </div>
            <div
              className="flex h-9 items-center rounded-md border border-solid border-neutral-border bg-default-background px-3 flex-none cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/quan-ly-doi"); }}
            >
              <span
                className="text-caption-bold font-caption-bold text-default-font"
              >
                Đã tạo · 1
              </span>
            </div>
            <div
              className="flex h-9 items-center rounded-md border border-solid border-neutral-border bg-default-background px-3 flex-none"
            >
              <span
                className="text-caption-bold font-caption-bold text-default-font"
              >
                Cần đánh giá · 1
              </span>
            </div>
            <div
              className="flex h-9 items-center rounded-md border border-solid border-neutral-border bg-default-background px-3 flex-none"
            >
              <span
                className="text-caption-bold font-caption-bold text-default-font"
              >
                Đã hoàn thành · 1
              </span>
            </div>
            <div
              className="flex h-9 items-center rounded-md border border-solid border-neutral-border bg-default-background px-3 flex-none"
            >
              <span
                className="text-caption-bold font-caption-bold text-default-font"
              >
                Đã hủy · 1
              </span>
            </div>
          </nav>
          <div
            className="flex w-full flex-wrap items-center gap-2"
          >
            <span
              className="text-caption font-caption text-subtext-color"
            >
              Đang xem:
            </span>
            <Badge variant="brand">
              Sắp diễn ra
            </Badge>
          </div>
        </section>
        <article
          className="flex w-full flex-col items-start overflow-hidden rounded-xl border border-solid border-neutral-border bg-default-background"
        >
          <div
            className="flex w-full items-center justify-between bg-neutral-50 px-5 py-3 gap-3 mobile:flex-wrap mobile:px-4"
          >
            <span
              className="text-caption-bold font-caption-bold text-subtext-color"
            >
              BUỔI CHƠI TIẾP THEO · DỮ LIỆU MẪU
            </span>
            <Badge variant="success">
              Đã xác nhận
            </Badge>
          </div>
          <div
            className="w-full gap-6 px-6 py-6 grid grid-cols-[1fr_300px] items-stretch mobile:gap-4 mobile:px-4 mobile:py-4 mobile:grid-cols-1 mobile:items-stretch"
          >
            <div
              className="flex flex-col items-start gap-4"
            >
              <div
                className="flex w-full items-start gap-4"
              >
                <div
                  className="flex h-14 w-14 flex-none items-center justify-center rounded-lg bg-brand-100"
                >
                  <span
                    className="text-body-bold font-body-bold text-brand-700"
                  >
                    PK
                  </span>
                </div>
                <div
                  className="flex min-w-[0px] flex-col items-start gap-1"
                >
                  <Badge variant="brand">
                    Pickleball
                  </Badge>
                  <h2
                    className="text-heading-3 font-heading-3 text-default-font"
                  >
                    Pickleball giao lưu cuối tuần
                  </h2>
                  <p
                    className="text-body font-body text-subtext-color"
                  >
                    CN, 20/12 · 08:00–10:00
                  </p>
                </div>
              </div>
              <p
                className="text-body font-body text-subtext-color"
              >
                Cụm sân Hải Châu · Đà Nẵng
              </p>
              <div
                className="flex flex-wrap items-center gap-3"
              >
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  Bạn sẽ nhận cập nhật nếu thời gian hoặc trạng thái đội thay
                  đổi.
                </span>
              </div>
            </div>
            <aside
              className="flex flex-col items-start gap-3 rounded-lg bg-neutral-50 px-4 py-4"
            >
              <span
                className="text-caption font-caption text-subtext-color"
              >
                Tình trạng tham gia
              </span>
              <span
                className="text-body-bold font-body-bold text-default-font"
              >
                Đã xác nhận
              </span>
              <div
                className="flex w-full flex-col items-start gap-2"
              >
                <Button
                  className="h-10 w-full flex-none"
                  variant="primary"
                  onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/chi-tiet-doi-cua-toi"); }}
                >
                  Xem chi tiết đội
                </Button>
                <Button
                  className="h-10 w-full flex-none"
                  variant="secondary"
                  onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/giao-dich-cua-toi"); }}
                >
                  Lịch sử giao dịch
                </Button>
              </div>
            </aside>
          </div>
        </article>
        <section
          className="flex w-full flex-wrap items-center justify-between rounded-xl bg-neutral-900 px-6 py-5 gap-4 text-white mobile:px-4"
        >
          <div
            className="flex flex-col items-start gap-1"
          >
            <h2
              className="text-heading-3 font-heading-3 text-white"
            >
              Lịch sử ghép trận của bạn
            </h2>
            <p
              className="text-body font-body text-neutral-300"
            >
              Xem lại các trận đã tham gia, kết quả điểm danh và đánh giá đồng
              đội sau mỗi buổi chơi.
            </p>
          </div>
          <Button
            variant="inverse"
            onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/lich-su-ghep-tran"); }}
          >
            Xem lịch sử ghép trận
          </Button>
        </section>
      </main>
    </div>
  );
}

export default PlayerMyMatches;
