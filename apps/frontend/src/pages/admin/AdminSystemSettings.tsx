"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { BrandLogo } from "@/ui/components/BrandLogo";
import { AdminNotificationMenu } from "@/ui/components/AdminNotificationMenu";
import { Button } from "@/ui/components/Button";
import * as SubframeCore from "@subframe/core";

function AdminSystemSettings() {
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
            className="flex min-h-[36px] w-full items-center rounded-md bg-brand-50 px-3 py-1.5 cursor-pointer hover:bg-neutral-50 mobile:w-auto mobile:flex-none"
          >
            <span
              className="self-stretch text-body-bold font-body-bold text-brand-700"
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
          Cài đặt hệ thống
        </h1>
        <p
          className="w-full text-body font-body text-subtext-color"
        >
          Thông tin chung, bảo trì và chính sách vận hành SportSync. Thay đổi
          chỉ áp dụng sau khi được xác nhận.
        </p>
        <section
          className="flex w-full max-w-[960px] flex-col items-start gap-5"
          data-layer-name="Settings sections"
        >
          <section
            className="flex w-full flex-col items-start gap-4 rounded-lg border border-solid border-neutral-border bg-white px-5 py-5"
          >
            <h2
              className="w-full text-heading-3 font-heading-3 text-default-font"
            >
              Thông tin chung
            </h2>
            <p
              className="w-full text-caption font-caption text-subtext-color"
            >
              Thông tin hiển thị trên website và kênh hỗ trợ người dùng.
            </p>
            <div
              className="w-full items-center gap-4 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] mobile:gap-2 mobile:grid-cols-1"
            >
              <span
                className="text-body-bold font-body-bold text-default-font"
              >
                Tên hệ thống
              </span>
              <input
                className="min-w-[0px] grow shrink-0 basis-0 rounded-md border border-solid border-neutral-border px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-neutral-500"
                placeholder="Tên hiển thị"
                defaultValue="SportSync"
                type="text"
              />
            </div>
            <div
              className="w-full items-center gap-4 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] mobile:gap-2 mobile:grid-cols-1"
            >
              <span
                className="text-body-bold font-body-bold text-default-font"
              >
                Email hỗ trợ
              </span>
              <input
                className="min-w-[0px] grow shrink-0 basis-0 rounded-md border border-solid border-neutral-border px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-neutral-500"
                placeholder="Nhập email hỗ trợ đã xác nhận"
                defaultValue=""
                type="email"
              />
            </div>
            <div
              className="w-full items-center gap-4 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] mobile:gap-2 mobile:grid-cols-1"
            >
              <span
                className="text-body-bold font-body-bold text-default-font"
              >
                Số điện thoại hỗ trợ
              </span>
              <input
                className="min-w-[0px] grow shrink-0 basis-0 rounded-md border border-solid border-neutral-border px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-neutral-500"
                placeholder="Nhập số điện thoại hỗ trợ"
                defaultValue=""
                type="tel"
              />
            </div>
            <p
              className="text-caption font-caption text-subtext-color"
            >
              Phạm vi: Đà Nẵng · Múi giờ: Asia/Ho_Chi_Minh · Bóng đá, Cầu lông,
              Pickleball.
            </p>
          </section>
          <section
            className="flex w-full flex-col items-start gap-4 rounded-lg border border-solid border-neutral-border bg-white px-5 py-5"
          >
            <h2
              className="w-full text-heading-3 font-heading-3 text-default-font"
            >
              Bảo trì hệ thống
            </h2>
            <p
              className="w-full text-caption font-caption text-subtext-color"
            >
              Lập nội dung và thời gian thông báo trước khi bảo trì. Không tự
              hủy đội hoặc lượt đặt đã xác nhận.
            </p>
            <div
              className="w-full items-center gap-4 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] mobile:gap-2 mobile:grid-cols-1"
            >
              <span
                className="text-body-bold font-body-bold text-default-font"
              >
                Thời gian bắt đầu dự kiến
              </span>
              <input
                className="min-w-[0px] grow shrink-0 basis-0 rounded-md border border-solid border-neutral-border px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-neutral-500"
                placeholder="Ngày, giờ · Asia/Ho_Chi_Minh"
                defaultValue=""
                type="text"
              />
            </div>
            <div
              className="w-full items-center gap-4 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] mobile:gap-2 mobile:grid-cols-1"
            >
              <span
                className="text-body-bold font-body-bold text-default-font"
              >
                Thời gian kết thúc dự kiến
              </span>
              <input
                className="min-w-[0px] grow shrink-0 basis-0 rounded-md border border-solid border-neutral-border px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-neutral-500"
                placeholder="Ngày, giờ · Asia/Ho_Chi_Minh"
                defaultValue=""
                type="text"
              />
            </div>
            <div
              className="flex w-full flex-col items-start gap-2"
            >
              <span
                className="w-full text-caption-bold font-caption-bold text-default-font"
              >
                Chưa lên lịch bảo trì
              </span>
              <span
                className="w-full text-body-bold font-body-bold text-default-font"
              >
                Thông báo hiển thị cho người dùng
              </span>
              <textarea
                className="min-h-[100px] w-full rounded-md border border-solid border-neutral-border px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-neutral-500"
                placeholder="Nhập lý do bảo trì và hướng dẫn liên hệ"
                defaultValue=""
              />
              <p
                className="w-full text-caption font-caption text-subtext-color"
              >
                Cần xác nhận riêng trước khi kích hoạt. Các lịch đã xác nhận và
                giao dịch đang xử lý phải được bảo toàn.
              </p>
              <SubframeCore.Popover.Root>
                <SubframeCore.Popover.Trigger asChild={true}>
                  <Button
                    variant="secondary"
                    onClick={() => {}}
                  >
                    Xác nhận kích hoạt lịch bảo trì
                  </Button>
                </SubframeCore.Popover.Trigger>
                <SubframeCore.Popover.Portal>
                  <SubframeCore.Popover.Content
                    side="top"
                    align="start"
                    sideOffset={8}
                    asChild={true}
                  >
                    <div
                      className="flex flex-col items-start gap-3 rounded-lg border border-solid border-neutral-border bg-white px-4 py-4 shadow-lg w-[320px] flex-none shrink"
                    >
                      <h3
                        className="w-full text-heading-3 font-heading-3 text-default-font"
                      >
                        Xác nhận kích hoạt bảo trì
                      </h3>
                      <p
                        className="w-full text-caption font-caption text-neutral-700"
                      >
                        Thông báo bảo trì sẽ hiển thị theo khung giờ đã nhập.
                        Không tự hủy đội hoặc lượt đặt đã xác nhận.
                      </p>
                      <input
                        className="w-full rounded-md border border-solid border-neutral-300 px-2 py-2 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
                        placeholder="Ghi chú xác nhận bảo trì"
                        defaultValue="Đã kiểm tra khung giờ và nội dung thông báo"
                        type="text"
                      />
                      <Button
                        className="h-10 w-full flex-none"
                        onClick={() => {}}
                      >
                        Kích hoạt lịch bảo trì
                      </Button>
                    </div>
                  </SubframeCore.Popover.Content>
                </SubframeCore.Popover.Portal>
              </SubframeCore.Popover.Root>
            </div>
          </section>
          <section
            className="flex w-full flex-col items-start gap-4 rounded-lg border border-solid border-neutral-border bg-white px-5 py-5"
          >
            <h2
              className="w-full text-heading-3 font-heading-3 text-default-font"
            >
              Quy tắc đặt sân &amp; đội
            </h2>
            <p
              className="w-full text-caption font-caption text-subtext-color"
            >
              Các thời hạn dưới đây chưa được chốt. Để trống nghĩa là chưa cấu
              hình, không phải giá trị bằng 0.
            </p>
            <div
              className="w-full items-center gap-4 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] mobile:gap-2 mobile:grid-cols-1"
            >
              <span
                className="text-body-bold font-body-bold text-default-font"
              >
                Thời hạn thanh toán (phút)
              </span>
              <input
                className="min-w-[0px] grow shrink-0 basis-0 rounded-md border border-solid border-neutral-border px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-neutral-500"
                placeholder="Chưa cấu hình"
                defaultValue=""
                type="number"
              />
            </div>
            <div
              className="w-full items-center gap-4 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] mobile:gap-2 mobile:grid-cols-1"
            >
              <span
                className="text-body-bold font-body-bold text-default-font"
              >
                Hạn rút lui trước giờ đội (giờ)
              </span>
              <input
                className="min-w-[0px] grow shrink-0 basis-0 rounded-md border border-solid border-neutral-border px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-neutral-500"
                placeholder="Chưa cấu hình"
                defaultValue=""
                type="number"
              />
            </div>
            <div
              className="w-full items-center gap-4 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] mobile:gap-2 mobile:grid-cols-1"
            >
              <span
                className="text-body-bold font-body-bold text-default-font"
              >
                Hạn hủy đặt sân trước giờ bắt đầu (giờ)
              </span>
              <input
                className="min-w-[0px] grow shrink-0 basis-0 rounded-md border border-solid border-neutral-border px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-neutral-500"
                placeholder="Chưa cấu hình"
                defaultValue=""
                type="number"
              />
            </div>
            <div
              className="flex w-full flex-col items-start gap-2"
            >
              <span
                className="w-full text-body-bold font-body-bold text-default-font"
              >
                Chính sách hủy đội &amp; hoàn tiền
              </span>
              <textarea
                className="min-h-[100px] w-full rounded-md border border-solid border-neutral-border px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-neutral-500"
                placeholder="Nhập điều kiện, thời hạn, cách tính và các ngoại lệ đã được phê duyệt"
                defaultValue=""
              />
              <p
                className="w-full text-caption font-caption text-subtext-color"
              >
                Hoàn tiền theo từng khoản thực đóng. Không ghi nhận thành công
                trước xác nhận của đối tác thanh toán; không áp dụng ngược chính
                sách mới cho giao dịch cũ.
              </p>
            </div>
          </section>
          <div
            className="flex w-full flex-col items-start gap-3 rounded-lg border border-solid border-neutral-border bg-white px-5 py-5"
          >
            <h2
              className="text-heading-3 font-heading-3 text-default-font"
            >
              Lưu thay đổi
            </h2>
            <p
              className="text-caption font-caption text-subtext-color"
            >
              Lưu bản nháp không thay đổi hoạt động hệ thống. Bảo trì và chính
              sách mới cần kiểm tra hợp lệ, ngày hiệu lực và xác nhận trước khi
              áp dụng.
            </p>
            <div
              className="flex w-full flex-wrap items-center gap-3"
            >
              <SubframeCore.Popover.Root>
                <SubframeCore.Popover.Trigger asChild={true}>
                  <Button
                    variant="secondary"
                    onClick={() => {}}
                  >
                    Lưu bản nháp
                  </Button>
                </SubframeCore.Popover.Trigger>
                <SubframeCore.Popover.Portal>
                  <SubframeCore.Popover.Content
                    side="top"
                    align="start"
                    sideOffset={8}
                    asChild={true}
                  >
                    <div
                      className="flex w-72 flex-none flex-col items-start gap-2 rounded-lg border border-solid border-neutral-border bg-white px-4 py-4 shadow-lg"
                    >
                      <span
                        className="w-full text-body-bold font-body-bold text-default-font"
                      >
                        Bản nháp đã ghi nhận · Minh họa
                      </span>
                      <p
                        className="w-full text-caption font-caption text-subtext-color"
                      >
                        Đây là phản hồi trong prototype. Chưa lưu dữ liệu hoặc
                        áp dụng cấu hình thật.
                      </p>
                    </div>
                  </SubframeCore.Popover.Content>
                </SubframeCore.Popover.Portal>
              </SubframeCore.Popover.Root>
              <SubframeCore.Popover.Root>
                <SubframeCore.Popover.Trigger asChild={true}>
                  <Button
                    onClick={() => {}}
                  >
                    Xác nhận &amp; áp dụng cấu hình
                  </Button>
                </SubframeCore.Popover.Trigger>
                <SubframeCore.Popover.Portal>
                  <SubframeCore.Popover.Content
                    side="top"
                    align="start"
                    sideOffset={8}
                    asChild={true}
                  >
                    <div
                      className="flex flex-col items-start gap-3 rounded-lg border border-solid border-neutral-border bg-white px-4 py-4 shadow-lg w-[320px] flex-none shrink"
                    >
                      <h3
                        className="w-full text-heading-3 font-heading-3 text-default-font"
                      >
                        Xác nhận áp dụng cấu hình
                      </h3>
                      <p
                        className="w-full text-caption font-caption text-neutral-700"
                      >
                        Kiểm tra thời hạn thanh toán, hạn rút lui và chính sách
                        hoàn tiền trước khi áp dụng. Không áp dụng ngược cho
                        giao dịch cũ.
                      </p>
                      <input
                        className="w-full rounded-md border border-solid border-neutral-300 px-2 py-2 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
                        placeholder="Ghi chú xác nhận áp dụng"
                        defaultValue="Đã kiểm tra thông số và ngày hiệu lực"
                        type="text"
                      />
                      <Button
                        className="h-10 w-full flex-none"
                        onClick={() => {}}
                      >
                        Xác nhận áp dụng
                      </Button>
                    </div>
                  </SubframeCore.Popover.Content>
                </SubframeCore.Popover.Portal>
              </SubframeCore.Popover.Root>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default AdminSystemSettings;
