"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { BrandLogo } from "@/ui/components/BrandLogo";
import { AdminNotificationMenu } from "@/ui/components/AdminNotificationMenu";
import { Button } from "@/ui/components/Button";
import * as SubframeCore from "@subframe/core";

function AdminTransactionsRefunds() {
  const navigate = useNavigate();
  return (
    <div
      className="flex h-full w-full gap-2 bg-page-background items-stretch mobile:flex-col"
    >
      <aside
        className="flex w-64 flex-none flex-col items-start gap-6 border-r border-solid border-neutral-border bg-default-background px-4 py-5 mobile:w-full mobile:flex-none mobile:flex-row mobile:items-center mobile:gap-3 mobile:py-3 mobile:overflow-x-auto mobile:border-r-0 mobile:border-b"
      >
        <div className="flex w-full items-center px-2 mobile:hidden">
          <BrandLogo badge="Quản trị" onClick={() => navigate("/quan-tri/tong-quan")} />
        </div>
        <div
          className="flex w-full flex-col items-start gap-1 flex-1 mobile:flex-row mobile:items-center mobile:flex-none mobile:overflow-x-auto mobile:whitespace-nowrap"
        >
          <span
            className="w-full text-caption-bold font-caption-bold text-subtext-color px-3 pb-2 mobile:hidden"
          >
            Vận hành
          </span>
          <div
            className="flex min-h-[36px] w-full items-center rounded-md px-3 py-1.5 cursor-pointer hover:bg-neutral-50 mobile:w-auto mobile:flex-none" onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/tong-quan"); }}
          >
            <span
              className="self-stretch text-body font-body text-default-font"
            >
              Tổng quan
            </span>
          </div>
          <div
            className="flex min-h-[36px] w-full items-center rounded-md px-3 py-1.5 cursor-pointer hover:bg-neutral-50 mobile:w-auto mobile:flex-none" onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/nguoi-choi"); }}
          >
            <span
              className="self-stretch text-body font-body text-default-font"
            >
              Người chơi
            </span>
          </div>
          <div
            className="flex min-h-[36px] w-full items-center rounded-md px-3 py-1.5 cursor-pointer hover:bg-neutral-50 mobile:w-auto mobile:flex-none" onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/doi"); }}
          >
            <span
              className="self-stretch text-body font-body text-default-font"
            >
              Đội
            </span>
          </div>
          <div
            className="flex min-h-[36px] w-full items-center rounded-md bg-brand-50 px-3 py-1.5 cursor-pointer hover:bg-neutral-50 mobile:w-auto mobile:flex-none"
          >
            <span
              className="self-stretch text-body-bold font-body-bold text-brand-700"
            >
              Giao dịch &amp; hoàn tiền
            </span>
          </div>
          <div
            className="flex min-h-[36px] w-full items-center rounded-md px-3 py-1.5 cursor-pointer hover:bg-neutral-50 mobile:w-auto mobile:flex-none" onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/san-doi-tac"); }}
          >
            <span
              className="self-stretch text-body font-body text-default-font"
            >
              Sân đối tác
            </span>
          </div>
          <div
            className="flex min-h-[36px] w-full items-center rounded-md px-3 py-1.5 cursor-pointer hover:bg-neutral-50 mobile:w-auto mobile:flex-none" onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/doi-soat-doanh-thu"); }}
          >
            <span
              className="self-stretch text-body font-body text-default-font"
            >
              Đối soát doanh thu
            </span>
          </div>
          <span
            className="w-full text-caption-bold font-caption-bold text-subtext-color px-3 pt-5 pb-2 mobile:hidden"
          >
            An toàn &amp; kiểm duyệt
          </span>
          <div
            className="flex min-h-[36px] w-full items-center rounded-md px-3 py-1.5 cursor-pointer hover:bg-neutral-50 mobile:w-auto mobile:flex-none" onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/trust-score"); }}
          >
            <span
              className="self-stretch text-body font-body text-default-font"
            >
              Trust Score
            </span>
          </div>
          <div
            className="flex min-h-[36px] w-full items-center rounded-md px-3 py-1.5 cursor-pointer hover:bg-neutral-50 mobile:w-auto mobile:flex-none" onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/danh-gia"); }}
          >
            <span
              className="self-stretch text-body font-body text-default-font"
            >
              Đánh giá
            </span>
          </div>
          <div
            className="flex min-h-[36px] w-full items-center rounded-md px-3 py-1.5 hover:bg-neutral-50 cursor-pointer mobile:w-auto mobile:flex-none" onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/bao-cao-vi-pham"); }}
          >
            <span
              className="self-stretch text-body font-body text-default-font"
            >
              Báo cáo vi phạm
            </span>
          </div>
          <div
            className="flex min-h-[36px] w-full items-center rounded-md px-3 py-1.5 hover:bg-neutral-50 cursor-pointer mobile:w-auto mobile:flex-none" onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/duyet-doi-tac"); }}
          >
            <span
              className="self-stretch text-body font-body text-default-font"
            >
              Duyệt hồ sơ đối tác
            </span>
          </div>
          <span
            className="w-full text-caption-bold font-caption-bold text-subtext-color px-3 pt-5 pb-2 mobile:hidden"
          >
            Hệ thống
          </span>
          <div
            className="flex min-h-[36px] w-full items-center rounded-md px-3 py-1.5 hover:bg-neutral-50 cursor-pointer mobile:w-auto mobile:flex-none" onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/thong-bao"); }}
          >
            <span
              className="self-stretch text-body font-body text-default-font"
            >
              Thông báo
            </span>
          </div>
          <div
            className="flex min-h-[36px] w-full items-center rounded-md px-3 py-1.5 hover:bg-neutral-50 cursor-pointer mobile:w-auto mobile:flex-none" onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/cai-dat-he-thong"); }}
          >
            <span
              className="self-stretch text-body font-body text-default-font"
            >
              Cài đặt hệ thống
            </span>
          </div>
          <div
            className="flex min-h-[40px] w-full items-center gap-3 border-t border-solid border-neutral-border px-3 py-3 mt-auto cursor-pointer hover:bg-error-50 mobile:w-auto mobile:flex-none mobile:mt-0 mobile:border-t-0 mobile:border-l" onClick={(e) => { e.stopPropagation(); navigate("/"); }}
          >
            <svg
              className="text-body font-body text-error-700 flex-none"
              width="1em"
              height="1em"
              viewBox="0 0 24 24"
            >
              <path
                d="M10 17v3H3V4h7v3m-2 5h13m-5-5 5 5-5 5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeOpacity="1"
              />
            </svg>
            <span
              className="whitespace-nowrap text-body font-body text-error-700"
            >
              Đăng xuất
            </span>
          </div>
        </div>
      </aside>
      <main
        className="flex min-w-[0px] flex-col items-start gap-6 px-8 py-7 grow mobile:px-4 mobile:py-5"
      >
        <header
          className="flex w-full items-center justify-between border-b border-solid border-neutral-border pb-5 gap-4 mobile:flex-col mobile:items-start"
        >
          <div
            className="flex flex-col items-start gap-1"
          >
            <nav
              className="flex w-full flex-wrap gap-2 items-stretch"
            />
            <h1
              className="text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2"
            >
              Giao dịch &amp; hoàn tiền
            </h1>
            <p
              className="text-body font-body text-subtext-color"
            >
              Theo dõi đối soát và các yêu cầu hoàn tiền tại Đà Nẵng
            </p>
          </div>
          <span
            className="text-caption-bold font-caption-bold text-default-font rounded-md border border-solid border-neutral-border bg-default-background px-3 py-2"
          >
            Đà Nẵng · Phạm vi vận hành
          </span>
          <AdminNotificationMenu className="ml-auto">
            <div
              className="flex w-full flex-col items-start gap-2"
            >
              <div
                className="flex w-full flex-col items-start gap-1 rounded-md bg-brand-50 px-3 py-3 cursor-pointer hover:bg-brand-100"
                data-layer-name="Partner alert" onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/duyet-doi-tac"); }}
              >
                <span
                  className="w-full text-caption-bold font-caption-bold text-brand-700"
                >
                  Hồ sơ đối tác chờ duyệt
                </span>
                <span
                  className="w-full text-caption font-caption text-default-font"
                >
                  DT-018 · CLB Pickleball Sơn Trà
                </span>
              </div>
              <div
                className="flex w-full flex-col items-start gap-1 rounded-md border border-solid border-neutral-border px-3 py-3 cursor-pointer hover:bg-neutral-50"
                data-layer-name="Report alert" onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/bao-cao-vi-pham"); }}
              >
                <span
                  className="w-full text-caption-bold font-caption-bold text-default-font"
                >
                  Báo cáo cần xác minh
                </span>
                <span
                  className="w-full text-caption font-caption text-subtext-color"
                >
                  BC-026 · Cần đối chiếu nhật ký điểm danh
                </span>
              </div>
              <div
                className="flex w-full flex-col items-start gap-1 rounded-md border border-solid border-neutral-border px-3 py-3 cursor-pointer hover:bg-neutral-50"
                data-layer-name="Refund alert" onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/chi-tiet-hoan-tien"); }}
              >
                <span
                  className="w-full text-caption-bold font-caption-bold text-error-700"
                >
                  Hoàn tiền cần đối soát
                </span>
                <span
                  className="w-full text-caption font-caption text-subtext-color"
                >
                  HT-010 · 10.000đ · Chưa hoàn thành
                </span>
              </div>
            </div>
          </AdminNotificationMenu>
        </header>
        <section
          className="w-full gap-4 grid grid-cols-3 items-stretch mobile:grid-cols-1 mobile:items-stretch"
        >
          <div
            className="flex flex-col items-start gap-2 rounded-xl border border-solid border-neutral-border bg-default-background px-5 py-5"
          >
            <span
              className="w-full text-caption font-caption text-subtext-color"
            >
              Giao dịch hôm nay
            </span>
            <span
              className="w-full text-body-bold font-body-bold text-default-font"
            >
              10 giao dịch
            </span>
          </div>
          <div
            className="flex flex-col items-start gap-2 rounded-xl border border-solid border-neutral-border bg-default-background px-5 py-5"
          >
            <span
              className="w-full text-caption font-caption text-subtext-color"
            >
              Đang đối soát
            </span>
            <span
              className="w-full text-body-bold font-body-bold text-default-font"
            >
              2 giao dịch
            </span>
          </div>
          <div
            className="flex flex-col items-start gap-2 rounded-xl border border-solid border-neutral-border bg-default-background px-5 py-5"
          >
            <span
              className="w-full text-caption font-caption text-subtext-color"
            >
              Hoàn tiền cần xử lý
            </span>
            <span
              className="w-full text-body-bold font-body-bold text-default-font"
            >
              20.000đ · 2 giao dịch
            </span>
          </div>
        </section>
        <section
          className="flex w-full flex-wrap items-center gap-3 rounded-xl border border-solid border-neutral-border bg-default-background px-4 py-4 mobile:flex-col mobile:flex-nowrap"
        >
          <input
            className="h-10 w-44 flex-none rounded-md border border-solid border-neutral-border px-3 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3] min-w-[240px] grow mobile:w-full"
            placeholder="Tìm theo tên hoặc mã"
            defaultValue=""
            type="search"
          />
          <SubframeCore.Popover.Root>
            <SubframeCore.Popover.Trigger asChild={true}>
              <Button
                onClick={() => {}}
              >
                Tất cả giao dịch
              </Button>
            </SubframeCore.Popover.Trigger>
            <SubframeCore.Popover.Portal>
              <SubframeCore.Popover.Content
                side="bottom"
                align="start"
                sideOffset={4}
                asChild={true}
              >
                <div
                  className="flex flex-col items-start gap-2 rounded-lg border border-solid border-neutral-border bg-white px-4 py-3 shadow-lg w-[280px] flex-none shrink"
                >
                  <span
                    className="w-full text-caption-bold font-caption-bold text-brand-700"
                  >
                    Bộ lọc đang chọn: Tất cả giao dịch
                  </span>
                  <p
                    className="w-full text-caption font-caption text-subtext-color"
                  >
                    Hiển thị toàn bộ 10 giao dịch hôm nay (200.000đ).
                  </p>
                </div>
              </SubframeCore.Popover.Content>
            </SubframeCore.Popover.Portal>
          </SubframeCore.Popover.Root>
          <SubframeCore.Popover.Root>
            <SubframeCore.Popover.Trigger asChild={true}>
              <Button
                variant="secondary"
                onClick={() => {}}
              >
                Thanh toán
              </Button>
            </SubframeCore.Popover.Trigger>
            <SubframeCore.Popover.Portal>
              <SubframeCore.Popover.Content
                side="bottom"
                align="start"
                sideOffset={4}
                asChild={true}
              >
                <div
                  className="flex flex-col items-start gap-2 rounded-lg border border-solid border-neutral-border bg-white px-4 py-3 shadow-lg w-[280px] flex-none shrink"
                >
                  <span
                    className="w-full text-caption-bold font-caption-bold text-default-font"
                  >
                    Lọc: Thanh toán · 8 giao dịch
                  </span>
                  <p
                    className="w-full text-caption font-caption text-subtext-color"
                  >
                    8 giao dịch thanh toán đã xác nhận trong ngày 17/12/2026.
                  </p>
                </div>
              </SubframeCore.Popover.Content>
            </SubframeCore.Popover.Portal>
          </SubframeCore.Popover.Root>
          <SubframeCore.Popover.Root>
            <SubframeCore.Popover.Trigger asChild={true}>
              <Button
                variant="secondary"
                onClick={() => {}}
              >
                Hoàn tiền
              </Button>
            </SubframeCore.Popover.Trigger>
            <SubframeCore.Popover.Portal>
              <SubframeCore.Popover.Content
                side="bottom"
                align="start"
                sideOffset={4}
                asChild={true}
              >
                <div
                  className="flex flex-col items-start gap-2 rounded-lg border border-solid border-neutral-border bg-white px-4 py-3 shadow-lg w-[280px] flex-none shrink"
                >
                  <span
                    className="w-full text-caption-bold font-caption-bold text-default-font"
                  >
                    Lọc: Hoàn tiền · HT-2012-018
                  </span>
                  <p
                    className="w-full text-caption font-caption text-subtext-color"
                  >
                    Đã hoàn 180.000đ / 200.000đ (8 thành công, 1 đang xử lý, 1
                    thất bại).
                  </p>
                  <Button
                    className="h-9 w-full flex-none"
                    variant="secondary"
                    onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/chi-tiet-hoan-tien"); }}
                  >
                    Xem chi tiết hoàn tiền
                  </Button>
                </div>
              </SubframeCore.Popover.Content>
            </SubframeCore.Popover.Portal>
          </SubframeCore.Popover.Root>
          <SubframeCore.Popover.Root>
            <SubframeCore.Popover.Trigger asChild={true}>
              <Button
                variant="secondary"
                onClick={() => {}}
              >
                Cần đối soát
              </Button>
            </SubframeCore.Popover.Trigger>
            <SubframeCore.Popover.Portal>
              <SubframeCore.Popover.Content
                side="bottom"
                align="start"
                sideOffset={4}
                asChild={true}
              >
                <div
                  className="flex flex-col items-start gap-2 rounded-lg border border-solid border-neutral-border bg-white px-4 py-3 shadow-lg w-[280px] flex-none shrink"
                >
                  <span
                    className="w-full text-caption-bold font-caption-bold text-error-700"
                  >
                    Lọc: Cần đối soát · 2 giao dịch (20.000đ)
                  </span>
                  <p
                    className="w-full text-caption font-caption text-subtext-color"
                  >
                    HT-009 (10.000đ · Đang xử lý) và HT-010 (10.000đ · Thất
                    bại).
                  </p>
                  <Button
                    className="h-9 w-full flex-none"
                    onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/chi-tiet-hoan-tien"); }}
                  >
                    Mở hồ sơ đối soát HT-2012-018
                  </Button>
                </div>
              </SubframeCore.Popover.Content>
            </SubframeCore.Popover.Portal>
          </SubframeCore.Popover.Root>
        </section>
        <section
          className="flex w-full flex-col items-start gap-3 rounded-xl border border-solid border-neutral-border bg-default-background px-6 py-6"
        >
          <h2
            className="w-full text-heading-3 font-heading-3 text-default-font"
          >
            Danh sách
          </h2>
          <p
            className="w-full text-body font-body text-subtext-color"
          >
            HT-2012-018 · Đội bóng đá giao lưu Hải Châu · Đã hoàn 180.000đ /
            200.000đ. Còn 1 giao dịch đang xử lý và 1 giao dịch thất bại.
          </p>
          <Button
            variant="secondary"
            onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/chi-tiet-hoan-tien"); }}
          >
            Xem hồ sơ HT-2012-018
          </Button>
        </section>
      </main>
    </div>
  );
}

export default AdminTransactionsRefunds;
