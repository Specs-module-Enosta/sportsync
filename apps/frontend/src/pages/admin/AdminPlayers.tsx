"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { BrandLogo } from "@/ui/components/BrandLogo";
import { AdminNotificationMenu } from "@/ui/components/AdminNotificationMenu";
import { Button } from "@/ui/components/Button";
import * as SubframeCore from "@subframe/core";

function AdminPlayers() {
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
            className="flex min-h-[36px] w-full items-center rounded-md bg-brand-50 px-3 py-1.5 cursor-pointer hover:bg-neutral-50 mobile:w-auto mobile:flex-none"
          >
            <span
              className="self-stretch text-body-bold font-body-bold text-brand-700"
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
            className="flex min-h-[36px] w-full items-center rounded-md px-3 py-1.5 cursor-pointer hover:bg-neutral-50 mobile:w-auto mobile:flex-none" onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/giao-dich-hoan-tien"); }}
          >
            <span
              className="self-stretch text-body font-body text-default-font"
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
        className="flex flex-col items-start gap-5 px-8 py-7 min-w-0 grow mobile:w-full mobile:flex-none mobile:px-4"
      >
        <nav
          className="flex w-full flex-wrap gap-2 items-stretch"
        >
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
        </nav>
        <h1
          className="w-full text-heading-2 font-heading-2 text-default-font"
        >
          Người chơi
        </h1>
        <p
          className="w-full text-body font-body text-neutral-600"
        >
          Phạm vi vận hành: Đà Nẵng
        </p>
        <input
          className="w-full rounded-md border border-solid border-neutral-300 bg-white px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
          placeholder="Tìm theo tên hoặc mã hồ sơ"
          defaultValue=""
          type="search"
        />
        <section
          className="flex w-full flex-col items-start gap-4"
          data-layer-name="Workspace"
        >
          <section
            className="flex w-full flex-col items-start gap-3 rounded-lg border border-solid border-neutral-border bg-white px-5 py-5"
          >
            <h2
              className="w-full text-heading-3 font-heading-3 text-default-font"
            >
              Danh sách tài khoản
            </h2>
            <p
              className="w-full text-body font-body text-default-font"
            >
              Nguyễn Minh · NC-001 · Hải Châu · Đang hoạt động
            </p>
            <p
              className="w-full text-body font-body text-default-font"
            >
              Trần Hoàng · NC-026 · Sơn Trà · Cần rà soát
            </p>
            <p
              className="w-full text-body font-body text-default-font"
            >
              Lê Anh · NC-032 · Thanh Khê · Tạm khóa
            </p>
            <Button
              className="h-10 w-full flex-none"
              variant="secondary"
              onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/bao-cao-vi-pham"); }}
            >
              Xem báo cáo tài khoản
            </Button>
          </section>
          <section
            className="flex w-full flex-col items-start gap-3 rounded-lg border border-solid border-neutral-border bg-white px-5 py-5"
          >
            <h2
              className="w-full text-heading-3 font-heading-3 text-default-font"
            >
              Trần Hoàng · NC-026
            </h2>
            <p
              className="w-full text-body font-body text-default-font"
            >
              12 đội đã tham gia · 2 báo cáo đang xác minh · Tài khoản đã xác
              thực
            </p>
            <p
              className="w-full text-caption font-caption text-neutral-600"
            >
              Chỉ hạn chế tài khoản khi có căn cứ. Không thay đổi hoặc xóa lịch
              sử giao dịch và hoàn tiền.
            </p>
            <input
              className="w-full rounded-md border border-solid border-neutral-300 px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
              placeholder="Lý do xử lý"
              defaultValue="Đang xác minh hành vi điểm danh hộ"
              type="text"
            />
            <div
              className="flex w-full flex-wrap gap-3 items-stretch"
            >
              <SubframeCore.Popover.Root>
                <SubframeCore.Popover.Trigger asChild={true}>
                  <Button
                    onClick={() => {}}
                  >
                    Tạm khóa tài khoản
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
                      className="flex w-[300px] flex-none flex-col items-start gap-3 rounded-lg border border-solid border-neutral-border bg-white px-4 py-4 shadow-lg shrink"
                    >
                      <h3
                        className="w-full text-heading-3 font-heading-3 text-default-font"
                      >
                        Tạm khóa Trần Hoàng
                      </h3>
                      <p
                        className="w-full text-caption font-caption text-neutral-700"
                      >
                        NC-026 · Lý do: đang xác minh hành vi điểm danh hộ.
                        Không xóa dữ liệu hoặc lịch sử giao dịch.
                      </p>
                      <input
                        className="w-full rounded-md border border-solid border-neutral-300 px-2 py-2 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
                        placeholder="Ghi chú / lý do xử lý"
                        defaultValue="Đã kiểm tra thông tin"
                        type="text"
                      />
                      <Button
                        className="h-10 w-full flex-none"
                        onClick={(e) => { e.stopPropagation(); navigate("/trang-thai/quan-tri-tai-khoan-da-tam-khoa"); }}
                      >
                        Xác nhận xử lý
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
                    Mở lại tài khoản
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
                      className="flex w-[300px] flex-none flex-col items-start gap-3 rounded-lg border border-solid border-neutral-border bg-white px-4 py-4 shadow-lg shrink"
                    >
                      <h3
                        className="w-full text-heading-3 font-heading-3 text-default-font"
                      >
                        Mở lại tài khoản NC-032
                      </h3>
                      <p
                        className="w-full text-caption font-caption text-neutral-700"
                      >
                        Lê Anh · Cần đảm bảo đã hoàn tất xác minh lý do tạm
                        khóa.
                      </p>
                      <input
                        className="w-full rounded-md border border-solid border-neutral-300 px-2 py-2 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
                        placeholder="Lý do xử lý"
                        defaultValue="Đã đối chiếu hồ sơ và căn cứ xử lý"
                        type="text"
                      />
                      <Button
                        className="h-10 w-full flex-none"
                        onClick={(e) => { e.stopPropagation(); navigate("/trang-thai/quan-tri-da-mo-lai-tai-khoan"); }}
                      >
                        Xác nhận
                      </Button>
                    </div>
                  </SubframeCore.Popover.Content>
                </SubframeCore.Popover.Portal>
              </SubframeCore.Popover.Root>
            </div>
          </section>
        </section>
      </main>
    </div>
  );
}

export default AdminPlayers;
