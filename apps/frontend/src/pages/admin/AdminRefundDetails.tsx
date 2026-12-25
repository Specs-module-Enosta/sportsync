"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { BrandLogo } from "@/ui/components/BrandLogo";
import { AdminNotificationMenu } from "@/ui/components/AdminNotificationMenu";
import { Button } from "@/ui/components/Button";
import * as SubframeCore from "@subframe/core";

function AdminRefundDetail() {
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
        className="flex flex-col items-start gap-5 px-8 py-7 min-w-0 grow mobile:w-full mobile:flex-none mobile:px-4"
      >
        <div
          className="flex w-full flex-wrap items-center justify-between gap-3"
        >
          <div
            className="flex flex-col items-start gap-1"
          >
            <p
              className="w-full text-caption font-caption text-neutral-600"
            >
              Giao dịch &amp; hoàn tiền / HT-2012-018
            </p>
            <nav
              className="flex w-full flex-wrap gap-2 items-stretch"
            >
              <AdminNotificationMenu
                className="ml-auto"
              >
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
                    className="flex w-full flex-col items-start gap-1 rounded-md border border-solid border-neutral-border bg-neutral-50 px-3 py-3"
                    data-layer-name="Refund alert"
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
              Chi tiết hoàn tiền
            </h1>
          </div>
          <Button
            variant="secondary"
            onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/giao-dich-hoan-tien"); }}
          >
            Về danh sách giao dịch
          </Button>
        </div>
        <section
          className="flex w-full flex-col items-start gap-2 rounded-lg border border-solid border-warning-100 bg-warning-50 px-5 py-5"
        >
          <h2
            className="w-full text-heading-3 font-heading-3 text-warning-800"
          >
            Hoàn tiền chưa hoàn tất · 8/10 giao dịch
          </h2>
          <p
            className="w-full text-body font-body text-warning-800"
          >
            Đã hoàn 180.000đ / 200.000đ. Còn 1 giao dịch đang xử lý và 1 giao
            dịch thất bại cần đối soát.
          </p>
        </section>
        <div
          className="w-full gap-5 grid grid-cols-[minmax(0,1fr)_300px] items-stretch mobile:grid-cols-1 mobile:items-stretch"
        >
          <section
            className="flex min-w-[0px] flex-col items-start gap-4"
            data-layer-name="Refund ledger"
          >
            <section
              className="flex w-full flex-col items-start gap-3 rounded-lg border border-solid border-neutral-border bg-white px-5 py-5"
            >
              <h2
                className="w-full text-heading-3 font-heading-3 text-default-font"
              >
                Đội bóng đá giao lưu Hải Châu
              </h2>
              <p
                className="w-full text-body font-body text-neutral-700"
              >
                DOI-2012-HC · Sân bóng đá Tuyên Sơn, Hải Châu, Đà Nẵng
              </p>
              <p
                className="w-full text-body font-body text-neutral-700"
              >
                Đội trưởng: Minh Phạm · Đã hủy lúc 14:00, 17/12/2026
              </p>
              <p
                className="w-full text-caption font-caption text-neutral-600"
              >
                Lý do: Không thể tổ chức theo lịch. Hoàn 100% số tiền thực tế
                từng người đã đóng, không chia đều tổng quỹ.
              </p>
            </section>
            <section
              className="flex w-full flex-col items-start gap-3 rounded-lg border border-solid border-neutral-border bg-white px-5 py-5"
            >
              <h2
                className="w-full text-heading-3 font-heading-3 text-default-font"
              >
                Chi tiết theo người nhận
              </h2>
              <div
                className="flex w-full flex-col items-start"
                data-layer-name="Refund rows"
              >
                <div
                  className="flex w-full flex-wrap items-center gap-3 border-b border-solid border-neutral-100 py-3"
                >
                  <div
                    className="flex flex-col items-start gap-1 grow"
                  >
                    <span
                      className="w-full text-body-bold font-body-bold text-default-font"
                    >
                      Minh Phạm
                    </span>
                    <span
                      className="w-full text-caption font-caption text-neutral-600"
                    >
                      HT-001 · Đội trưởng
                    </span>
                  </div>
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    110.000đ
                  </span>
                  <span
                    className="text-caption-bold font-caption-bold text-success-800"
                  >
                    Đã hoàn tiền
                  </span>
                </div>
                <div
                  className="flex w-full flex-wrap items-center gap-3 border-b border-solid border-neutral-100 py-3"
                >
                  <div
                    className="flex flex-col items-start gap-1 grow"
                  >
                    <span
                      className="w-full text-body-bold font-body-bold text-default-font"
                    >
                      Nguyễn Văn An
                    </span>
                    <span
                      className="w-full text-caption font-caption text-neutral-600"
                    >
                      HT-002 · Tiền cọc tham gia
                    </span>
                  </div>
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    10.000đ
                  </span>
                  <span
                    className="text-caption-bold font-caption-bold text-success-800"
                  >
                    Đã hoàn tiền
                  </span>
                </div>
                <div
                  className="flex w-full flex-wrap items-center gap-3 border-b border-solid border-neutral-100 py-3"
                >
                  <div
                    className="flex flex-col items-start gap-1 grow"
                  >
                    <span
                      className="w-full text-body-bold font-body-bold text-default-font"
                    >
                      Trần Minh Bình
                    </span>
                    <span
                      className="w-full text-caption font-caption text-neutral-600"
                    >
                      HT-003 · Tiền cọc tham gia
                    </span>
                  </div>
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    10.000đ
                  </span>
                  <span
                    className="text-caption-bold font-caption-bold text-success-800"
                  >
                    Đã hoàn tiền
                  </span>
                </div>
                <div
                  className="flex w-full flex-wrap items-center gap-3 border-b border-solid border-neutral-100 py-3"
                >
                  <div
                    className="flex flex-col items-start gap-1 grow"
                  >
                    <span
                      className="w-full text-body-bold font-body-bold text-default-font"
                    >
                      Lê Quốc Cường
                    </span>
                    <span
                      className="w-full text-caption font-caption text-neutral-600"
                    >
                      HT-004 · Tiền cọc tham gia
                    </span>
                  </div>
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    10.000đ
                  </span>
                  <span
                    className="text-caption-bold font-caption-bold text-success-800"
                  >
                    Đã hoàn tiền
                  </span>
                </div>
                <div
                  className="flex w-full flex-wrap items-center gap-3 border-b border-solid border-neutral-100 py-3"
                >
                  <div
                    className="flex flex-col items-start gap-1 grow"
                  >
                    <span
                      className="w-full text-body-bold font-body-bold text-default-font"
                    >
                      Phạm Hải Dương
                    </span>
                    <span
                      className="w-full text-caption font-caption text-neutral-600"
                    >
                      HT-005 · Tiền cọc tham gia
                    </span>
                  </div>
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    10.000đ
                  </span>
                  <span
                    className="text-caption-bold font-caption-bold text-success-800"
                  >
                    Đã hoàn tiền
                  </span>
                </div>
                <div
                  className="flex w-full flex-wrap items-center gap-3 border-b border-solid border-neutral-100 py-3"
                >
                  <div
                    className="flex flex-col items-start gap-1 grow"
                  >
                    <span
                      className="w-full text-body-bold font-body-bold text-default-font"
                    >
                      Nguyễn Đức Huy
                    </span>
                    <span
                      className="w-full text-caption font-caption text-neutral-600"
                    >
                      HT-006 · Tiền cọc tham gia
                    </span>
                  </div>
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    10.000đ
                  </span>
                  <span
                    className="text-caption-bold font-caption-bold text-success-800"
                  >
                    Đã hoàn tiền
                  </span>
                </div>
                <div
                  className="flex w-full flex-wrap items-center gap-3 border-b border-solid border-neutral-100 py-3"
                >
                  <div
                    className="flex flex-col items-start gap-1 grow"
                  >
                    <span
                      className="w-full text-body-bold font-body-bold text-default-font"
                    >
                      Võ Thành Long
                    </span>
                    <span
                      className="w-full text-caption font-caption text-neutral-600"
                    >
                      HT-007 · Tiền cọc tham gia
                    </span>
                  </div>
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    10.000đ
                  </span>
                  <span
                    className="text-caption-bold font-caption-bold text-success-800"
                  >
                    Đã hoàn tiền
                  </span>
                </div>
                <div
                  className="flex w-full flex-wrap items-center gap-3 border-b border-solid border-neutral-100 py-3"
                >
                  <div
                    className="flex flex-col items-start gap-1 grow"
                  >
                    <span
                      className="w-full text-body-bold font-body-bold text-default-font"
                    >
                      Đặng Hoàng Nam
                    </span>
                    <span
                      className="w-full text-caption font-caption text-neutral-600"
                    >
                      HT-008 · Tiền cọc tham gia
                    </span>
                  </div>
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    10.000đ
                  </span>
                  <span
                    className="text-caption-bold font-caption-bold text-success-800"
                  >
                    Đã hoàn tiền
                  </span>
                </div>
                <div
                  className="flex w-full flex-wrap items-center gap-3 border-b border-solid border-neutral-100 py-3"
                >
                  <div
                    className="flex flex-col items-start gap-1 grow"
                  >
                    <span
                      className="w-full text-body-bold font-body-bold text-default-font"
                    >
                      Bùi Anh Quân
                    </span>
                    <span
                      className="w-full text-caption font-caption text-neutral-600"
                    >
                      HT-009 · Tiền cọc tham gia
                    </span>
                  </div>
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    10.000đ
                  </span>
                  <span
                    className="text-caption-bold font-caption-bold text-warning-800"
                  >
                    Đang xử lý
                  </span>
                </div>
                <div
                  className="flex w-full flex-wrap items-center gap-3 border-b border-solid border-neutral-100 py-3"
                >
                  <div
                    className="flex flex-col items-start gap-1 grow"
                  >
                    <span
                      className="w-full text-body-bold font-body-bold text-default-font"
                    >
                      Trần Ngọc Sơn
                    </span>
                    <span
                      className="w-full text-caption font-caption text-neutral-600"
                    >
                      HT-010 · Tiền cọc tham gia
                    </span>
                  </div>
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    10.000đ
                  </span>
                  <span
                    className="text-caption-bold font-caption-bold text-error-700"
                  >
                    Thất bại
                  </span>
                </div>
              </div>
            </section>
          </section>
          <aside
            className="flex min-w-[0px] flex-col items-start gap-4"
            data-layer-name="Refund investigation"
          >
            <section
              className="flex w-full flex-col items-start gap-3 rounded-lg border border-solid border-neutral-border bg-white px-5 py-5"
            >
              <h2
                className="w-full text-heading-3 font-heading-3 text-default-font"
              >
                Giao dịch cần xử lý
              </h2>
              <span
                className="w-full text-body-bold font-body-bold text-error-700"
              >
                HT-010 · Trần Ngọc Sơn
              </span>
              <p
                className="w-full text-body font-body text-default-font"
              >
                10.000đ · Hoàn tiền thất bại
              </p>
              <p
                className="w-full text-caption font-caption text-neutral-600"
              >
                Đối tác thanh toán trả về: tạm thời không xử lý được. Chưa ghi
                nhận hoàn tiền thành công.
              </p>
              <SubframeCore.Popover.Root>
                <SubframeCore.Popover.Trigger asChild={true}>
                  <Button
                    onClick={() => {}}
                  >
                    Yêu cầu đối soát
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
                        Đối soát HT-010
                      </h3>
                      <p
                        className="w-full text-caption font-caption text-neutral-700"
                      >
                        10.000đ · Trần Ngọc Sơn. Kiểm tra giao dịch cũ với đối
                        tác; không tạo lệnh hoàn mới.
                      </p>
                      <input
                        className="w-full rounded-md border border-solid border-neutral-300 px-2 py-2 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
                        placeholder="Ghi chú / lý do xử lý"
                        defaultValue="Đã kiểm tra thông tin"
                        type="text"
                      />
                      <Button
                        className="h-10 w-full flex-none"
                        onClick={(e) => { e.stopPropagation(); navigate("/trang-thai/quan-tri-da-gui-yeu-cau-doi-soat"); }}
                      >
                        Xác nhận xử lý
                      </Button>
                    </div>
                  </SubframeCore.Popover.Content>
                </SubframeCore.Popover.Portal>
              </SubframeCore.Popover.Root>
              <p
                className="w-full text-caption font-caption text-neutral-600"
              >
                Không tạo lệnh hoàn mới khi giao dịch cũ chưa được đối soát,
                tránh hoàn tiền hai lần.
              </p>
            </section>
            <section
              className="flex w-full flex-col items-start gap-3 rounded-lg border border-solid border-neutral-border bg-white px-5 py-5"
            >
              <h2
                className="w-full text-heading-3 font-heading-3 text-default-font"
              >
                Nhật ký xử lý
              </h2>
              <p
                className="w-full text-caption font-caption text-neutral-700"
              >
                14:00 · Minh Phạm xác nhận hủy đội
              </p>
              <p
                className="w-full text-caption font-caption text-neutral-700"
              >
                14:01 · Tạo 10 yêu cầu hoàn tiền riêng
              </p>
              <p
                className="w-full text-caption font-caption text-neutral-700"
              >
                14:05 · Đối tác xác nhận 8 giao dịch thành công
              </p>
              <p
                className="w-full text-caption font-caption text-error-700"
              >
                14:06 · HT-010 thất bại, cần đối soát
              </p>
              <p
                className="w-full text-caption font-caption text-neutral-600"
              >
                Cập nhật gần nhất: 17/12/2026 · 14:06
              </p>
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}

export default AdminRefundDetail;
