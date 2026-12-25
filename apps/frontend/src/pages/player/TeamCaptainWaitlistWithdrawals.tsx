"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Avatar } from "@/ui/components/Avatar";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";

function HostWaitlistWithdrawals() {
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
              image="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&q=80&auto=format&fit=crop"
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
            className="flex h-8 items-center rounded-sm bg-brand-50 px-3 flex-none"
          >
            <span
              className="text-caption-bold font-caption-bold text-brand-700"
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
          <span
            className="text-caption font-caption text-subtext-color"
          >
            Đội đã tạo / Danh sách chờ và rút lui
          </span>
          <div
            className="flex w-full items-end justify-between gap-4 mobile:flex-col mobile:items-start"
            data-layer-name="Page Header"
          >
            <div
              className="flex flex-col items-start gap-1"
            >
              <h1
                className="text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2"
              >
                Danh sách chờ và yêu cầu rút lui
              </h1>
              <span
                className="text-body font-body text-subtext-color"
              >
                Theo dõi thành viên tự rút lui và danh sách chờ được hệ thống tự
                động mời vào slot trống (WAIT-01).
              </span>
            </div>
            <Button
              variant="secondary"
              onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/quan-ly-doi"); }}
            >
              Quay lại quản lý đội
            </Button>
          </div>
          <div
            className="flex w-full flex-col items-start gap-4 rounded-xl border border-solid border-neutral-border bg-default-background px-6 py-5 mobile:px-4"
            data-layer-name="Withdraw Request"
          >
            <div
              className="flex w-full items-center justify-between gap-3 mobile:flex-col mobile:items-start"
            >
              <div
                className="flex flex-col items-start gap-1"
              >
                <span
                  className="text-heading-3 font-heading-3 text-default-font"
                >
                  Yêu cầu rút lui
                </span>
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  Đội: Cầu lông đôi tối thứ Sáu · T6, 19/12/2026 · 19:00 – 21:00
                </span>
              </div>
              <Badge variant="success">
                Đã tự động mở lại slot
              </Badge>
            </div>
            <div
              className="flex w-full items-start gap-6 rounded-lg bg-neutral-50 px-4 py-4 mobile:flex-col mobile:gap-3"
              data-layer-name="Request Body"
            >
              <div
                className="flex w-56 flex-none items-center gap-3 mobile:w-auto mobile:flex-none"
              >
                <Avatar
                  image="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&q=80&auto=format&fit=crop"
                />
                <div
                  className="flex flex-col items-start"
                >
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    Quang Huy
                  </span>
                  <span
                    className="text-caption font-caption text-subtext-color"
                  >
                    Trung bình · Trust Score 81
                  </span>
                </div>
              </div>
              <div
                className="flex min-w-[0px] grow shrink-0 basis-0 flex-col items-start gap-1"
              >
                <span
                  className="text-caption-bold font-caption-bold text-subtext-color"
                >
                  Lý do
                </span>
                <span
                  className="text-body font-body text-default-font"
                >
                  Có lịch công tác đột xuất vào tối thứ Sáu nên không thể tham
                  gia.
                </span>
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  Gửi lúc 09:42, T3 16/12/2026
                </span>
              </div>
            </div>
            <div
              className="flex w-full items-start gap-6 mobile:flex-col mobile:gap-3"
              data-layer-name="Payment Refund"
            >
              <div
                className="flex flex-col items-start gap-1"
              >
                <span
                  className="text-caption-bold font-caption-bold text-subtext-color"
                >
                  Thanh toán
                </span>
                <Badge variant="warning">
                  Đang chờ thanh toán
                </Badge>
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  Chưa có khoản được đối tác xác nhận
                </span>
              </div>
              <div
                className="flex min-w-[0px] grow shrink-0 basis-0 flex-col items-start gap-1"
              >
                <span
                  className="text-caption-bold font-caption-bold text-subtext-color"
                >
                  Hoàn tiền
                </span>
                <span
                  className="text-body font-body text-default-font"
                >
                  Nếu đã thanh toán: xử lý theo chính sách của đội – chờ đối tác
                  xác nhận.
                </span>
              </div>
            </div>
            <div
              className="flex w-full items-center justify-between border-t border-solid border-neutral-border pt-4 gap-3 mobile:flex-col mobile:items-start"
              data-layer-name="Actions"
            >
              <span
                className="text-caption font-caption text-subtext-color"
              >
                Thành viên tự rút lui được hệ thống xử lý tự động (WAIT-01). Đội
                hiện chưa có người chờ nên slot đã mở lại công khai.
              </span>
              <Button
                variant="secondary"
                onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/dang-tim-nguoi-gap-sos"); }}
              >
                Đăng tìm người gấp SOS
              </Button>
            </div>
          </div>
          <div
            className="flex w-full flex-col items-start overflow-hidden rounded-xl border border-solid border-neutral-border bg-default-background"
            data-layer-name="Waitlist"
          >
            <div
              className="flex w-full items-center justify-between px-6 py-5 gap-3 mobile:flex-col mobile:items-start mobile:px-4"
            >
              <div
                className="flex flex-col items-start gap-1"
              >
                <span
                  className="text-heading-3 font-heading-3 text-default-font"
                >
                  Danh sách chờ
                </span>
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  Đội: Pickleball đôi tối thứ Ba · T3, 23/12/2026 · 19:30 –
                  21:30 · Đã đủ 4/4
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="pickleball">
                  Pickleball
                </Badge>
                <Badge variant="neutral">
                  3 người chờ
                </Badge>
              </div>
            </div>
            <div
              className="flex w-full items-center gap-4 border-y border-solid border-neutral-border bg-neutral-50 px-6 py-3 mobile:hidden"
            >
              <span
                className="w-10 flex-none text-caption-bold font-caption-bold text-subtext-color"
              >
                STT
              </span>
              <span
                className="grow shrink-0 basis-0 text-caption-bold font-caption-bold text-subtext-color"
              >
                Người chơi
              </span>
              <span
                className="w-28 flex-none text-caption-bold font-caption-bold text-subtext-color"
              >
                Trình độ
              </span>
              <span
                className="w-24 flex-none text-caption-bold font-caption-bold text-subtext-color"
              >
                Trust Score
              </span>
              <span
                className="w-60 flex-none text-caption-bold font-caption-bold text-subtext-color"
              >
                Trạng thái lời mời
              </span>
              <span
                className="w-48 flex-none text-caption-bold font-caption-bold text-subtext-color"
              >
                Thao tác
              </span>
            </div>
            <div
              className="flex w-full items-center gap-4 border-b border-solid border-neutral-border bg-brand-50 px-6 py-3 mobile:flex-col mobile:items-start mobile:gap-2 mobile:px-4"
              data-layer-name="Waitlist Row 1"
            >
              <span
                className="w-10 flex-none text-heading-3 font-heading-3 text-brand-700"
              >
                #1
              </span>
              <div
                className="flex min-w-[0px] grow shrink-0 basis-0 items-center gap-3"
              >
                <Avatar
                  image="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80&auto=format&fit=crop"
                />
                <div
                  className="flex flex-col items-start"
                >
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    Thu Hà
                  </span>
                  <span
                    className="text-caption font-caption text-subtext-color"
                  >
                    Vào danh sách 20:15, T2 15/12
                  </span>
                </div>
              </div>
              <span
                className="w-28 flex-none text-body font-body text-default-font"
              >
                Khá
              </span>
              <span
                className="w-24 flex-none text-body font-body text-default-font"
              >
                92
              </span>
              <div
                className="flex w-60 flex-none flex-col items-start gap-1"
              >
                <Badge variant="brand">
                  Đang mời
                </Badge>
                <span
                  className="text-caption font-caption text-brand-700"
                >
                  Hết hạn sau 00:58:12
                </span>
              </div>
              <div
                className="flex w-48 flex-none items-center gap-2"
              >
                <Button
                  disabled={true}
                  size="small"
                  onClick={() => {}}
                >
                  Mời ngay
                </Button>
                <Button
                  variant="ghost"
                  size="small"
                  onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/ho-so-ca-nhan"); }}
                >
                  Xem hồ sơ
                </Button>
              </div>
            </div>
            <div
              className="flex w-full items-center gap-4 border-b border-solid border-neutral-border px-6 py-3 mobile:flex-col mobile:items-start mobile:gap-2 mobile:px-4"
              data-layer-name="Waitlist Row 2"
            >
              <span
                className="w-10 flex-none text-heading-3 font-heading-3 text-subtext-color"
              >
                #2
              </span>
              <div
                className="flex min-w-[0px] grow shrink-0 basis-0 items-center gap-3"
              >
                <Avatar
                  image="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80&auto=format&fit=crop"
                />
                <div
                  className="flex flex-col items-start"
                >
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    Đức Lê
                  </span>
                  <span
                    className="text-caption font-caption text-subtext-color"
                  >
                    Vào danh sách 21:40, T2 15/12
                  </span>
                </div>
              </div>
              <span
                className="w-28 flex-none text-body font-body text-default-font"
              >
                Trung bình
              </span>
              <span
                className="w-24 flex-none text-body font-body text-default-font"
              >
                88
              </span>
              <div
                className="flex w-60 flex-none flex-col items-start gap-1"
              >
                <Badge variant="neutral">
                  Đang chờ
                </Badge>
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  Được mời khi #1 từ chối hoặc hết hạn
                </span>
              </div>
              <div
                className="flex w-48 flex-none items-center gap-2"
              >
                <Button
                  variant="ghost"
                  size="small"
                  onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/ho-so-ca-nhan"); }}
                >
                  Xem hồ sơ
                </Button>
              </div>
            </div>
            <div
              className="flex w-full items-center gap-4 px-6 py-3 mobile:flex-col mobile:items-start mobile:gap-2 mobile:px-4"
              data-layer-name="Waitlist Row 3"
            >
              <span
                className="w-10 flex-none text-heading-3 font-heading-3 text-subtext-color"
              >
                #3
              </span>
              <div
                className="flex min-w-[0px] grow shrink-0 basis-0 items-center gap-3"
              >
                <Avatar
                  image="https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&q=80&auto=format&fit=crop"
                />
                <div
                  className="flex flex-col items-start"
                >
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    Ngọc Anh
                  </span>
                  <span
                    className="text-caption font-caption text-subtext-color"
                  >
                    Vào danh sách 08:05, T3 16/12
                  </span>
                </div>
              </div>
              <span
                className="w-28 flex-none text-body font-body text-default-font"
              >
                Mới chơi
              </span>
              <span
                className="w-24 flex-none text-body font-body text-default-font"
              >
                76
              </span>
              <div
                className="flex w-60 flex-none flex-col items-start gap-1"
              >
                <Badge variant="error">
                  Đã từ chối
                </Badge>
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  Từ chối lời mời lúc 10:20, T3 16/12
                </span>
              </div>
              <div
                className="flex w-48 flex-none items-center gap-2"
              >
                <Button
                  variant="ghost"
                  size="small"
                  onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/ho-so-ca-nhan"); }}
                >
                  Xem hồ sơ
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default HostWaitlistWithdrawals;
