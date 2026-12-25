"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Avatar } from "@/ui/components/Avatar";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";

function HostRefundStatus() {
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
              image="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80&auto=format&fit=crop"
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
            className="flex h-8 items-center rounded-sm bg-brand-50 px-3 flex-none cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/doi-cua-toi"); }}
          >
            <span
              className="text-caption-bold font-caption-bold text-brand-700"
            >
              Đội của tôi
            </span>
          </div>
          <div
            className="flex h-8 items-center rounded-sm px-3 flex-none cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/danh-sach-cho-rut-lui"); }}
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
            className="flex flex-col items-start gap-1"
          >
            <span
              className="text-caption-bold font-caption-bold text-brand-700 cursor-pointer hover:underline" onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/quan-ly-doi"); }}
            >
              Đội của tôi / Cầu lông đôi tối thứ Sáu
            </span>
            <h1
              className="text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2"
            >
              Trạng thái hoàn tiền
            </h1>
            <span
              className="text-body font-body text-subtext-color"
            >
              Trạng thái của từng khoản được cập nhật theo kết quả từ đối tác
              thanh toán.
            </span>
            <Button
              className="mt-2"
              variant="secondary"
              onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/quan-ly-doi"); }}
            >
              Quay lại quản lý đội
            </Button>
          </div>
          <div
            className="flex w-full flex-col items-start gap-4 rounded-xl border border-solid border-neutral-border bg-default-background px-5 py-4"
            data-layer-name="Cancelled Summary"
          >
            <div
              className="flex w-full flex-wrap items-center gap-2"
            >
              <Badge variant="error">
                Đã hủy
              </Badge>
              <Badge variant="badminton">
                Cầu lông
              </Badge>
              <span
                className="text-body-bold font-body-bold text-default-font"
              >
                Cầu lông đôi tối thứ Sáu
              </span>
            </div>
            <div
              className="w-full gap-4 grid grid-cols-4 items-stretch mobile:grid-cols-1 mobile:items-stretch"
            >
              <div
                className="flex flex-col items-start gap-1"
              >
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  Lý do hủy
                </span>
                <span
                  className="text-body-bold font-body-bold text-default-font"
                >
                  Không đủ người tham gia
                </span>
              </div>
              <div
                className="flex flex-col items-start gap-1"
              >
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  Thời gian hủy
                </span>
                <span
                  className="text-body-bold font-body-bold text-default-font"
                >
                  15:20, 16/12/2026
                </span>
              </div>
              <div
                className="flex flex-col items-start gap-1"
              >
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  Lịch chơi dự kiến
                </span>
                <span
                  className="text-body-bold font-body-bold text-default-font"
                >
                  19:00, 19/12/2026
                </span>
              </div>
              <div
                className="flex flex-col items-start gap-1"
              >
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  Tổng dự kiến hoàn
                </span>
                <span
                  className="text-body-bold font-body-bold text-default-font"
                >
                  200.000đ · 2 người
                </span>
              </div>
            </div>
          </div>
          <div
            className="flex w-full flex-col items-start overflow-hidden rounded-xl border border-solid border-neutral-border bg-default-background"
            data-layer-name="Refund Table"
          >
            <div
              className="flex w-full items-center justify-between border-b border-solid border-neutral-border px-5 py-4 gap-2 mobile:px-4"
            >
              <span
                className="text-heading-3 font-heading-3 text-default-font"
              >
                Hoàn tiền theo thành viên
              </span>
              <span
                className="text-caption font-caption text-subtext-color"
              >
                Cập nhật lúc 16:05, 16/12/2026
              </span>
            </div>
            <div
              className="flex w-full items-center gap-4 border-b border-solid border-neutral-border bg-neutral-50 px-5 py-3 mobile:hidden"
            >
              <span
                className="grow shrink-0 basis-0 text-caption-bold font-caption-bold text-subtext-color"
              >
                Thành viên
              </span>
              <span
                className="w-40 flex-none text-caption-bold font-caption-bold text-subtext-color"
              >
                Phương thức hoàn
              </span>
              <span
                className="w-28 flex-none text-caption-bold font-caption-bold text-subtext-color text-right"
              >
                Số tiền
              </span>
              <span
                className="w-56 flex-none text-caption-bold font-caption-bold text-subtext-color"
              >
                Trạng thái
              </span>
            </div>
            <div
              className="flex w-full items-center gap-4 border-b border-solid border-neutral-border px-5 py-4 mobile:flex-col mobile:items-start mobile:gap-2 mobile:px-4"
            >
              <div
                className="flex min-w-[0px] grow shrink-0 basis-0 items-center gap-3"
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
                    Minh Trần (bạn)
                  </span>
                  <span
                    className="text-caption font-caption text-subtext-color"
                  >
                    Mã đơn SS-261212-0731
                  </span>
                </div>
              </div>
              <span
                className="w-40 flex-none text-body font-body text-default-font mobile:w-auto mobile:flex-none"
              >
                Về phương thức gốc
              </span>
              <span
                className="w-28 flex-none text-body-bold font-body-bold text-default-font text-right mobile:w-auto mobile:flex-none"
              >
                100.000đ
              </span>
              <div
                className="flex w-56 flex-none flex-col items-start gap-1 mobile:w-auto mobile:flex-none"
              >
                <Badge variant="warning">
                  Chờ đối tác xác nhận
                </Badge>
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  Đối tác đã nhận yêu cầu lúc 15:22
                </span>
              </div>
            </div>
            <div
              className="flex w-full items-center gap-4 border-b border-solid border-neutral-border px-5 py-4 mobile:flex-col mobile:items-start mobile:gap-2 mobile:px-4"
            >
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
                    Mã đơn SS-261213-0904
                  </span>
                </div>
              </div>
              <span
                className="w-40 flex-none text-body font-body text-default-font mobile:w-auto mobile:flex-none"
              >
                Về phương thức gốc
              </span>
              <span
                className="w-28 flex-none text-body-bold font-body-bold text-default-font text-right mobile:w-auto mobile:flex-none"
              >
                100.000đ
              </span>
              <div
                className="flex w-56 flex-none flex-col items-start gap-1 mobile:w-auto mobile:flex-none"
              >
                <Badge variant="error">
                  Thất bại – cần xử lý
                </Badge>
                <span
                  className="text-caption font-caption text-error-700"
                >
                  Lý do từ đối tác: Tài khoản nhận không hợp lệ
                </span>
              </div>
            </div>
            <div
              className="flex w-full items-center gap-4 border-b border-solid border-neutral-border px-5 py-4 mobile:flex-col mobile:items-start mobile:gap-2 mobile:px-4"
            >
              <div
                className="flex min-w-[0px] grow shrink-0 basis-0 items-center gap-3"
              >
                <Avatar
                  image="https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&q=80&auto=format&fit=crop"
                />
                <div
                  className="flex flex-col items-start"
                >
                  <span
                    className="text-body-bold font-body-bold text-default-font"
                  >
                    Đức Lê, Quang Huy
                  </span>
                  <span
                    className="text-caption font-caption text-subtext-color"
                  >
                    Chưa thanh toán trước khi đội bị hủy
                  </span>
                </div>
              </div>
              <span
                className="w-40 flex-none text-body font-body text-subtext-color mobile:hidden"
              >
                —
              </span>
              <span
                className="w-28 flex-none text-body-bold font-body-bold text-subtext-color text-right mobile:w-auto mobile:flex-none"
              >
                0đ
              </span>
              <div
                className="flex w-56 flex-none items-start mobile:w-auto mobile:flex-none"
              >
                <span
                  className="text-body font-body text-subtext-color"
                >
                  Không phát sinh hoàn tiền
                </span>
              </div>
            </div>
            <div
              className="flex w-full flex-wrap items-center bg-neutral-50 px-5 py-3 gap-x-5 gap-y-2 mobile:px-4"
              data-layer-name="Status Legend"
            >
              <span
                className="text-caption-bold font-caption-bold text-subtext-color"
              >
                Các trạng thái:
              </span>
              <span
                className="text-caption font-caption text-default-font"
              >
                Đã gửi yêu cầu → Chờ đối tác xác nhận → Đã hoàn – đối tác xác
                nhận
              </span>
              <span
                className="text-caption font-caption text-error-700"
              >
                hoặc Thất bại – cần xử lý
              </span>
            </div>
          </div>
          <div
            className="flex w-full flex-col items-start gap-4 rounded-xl border border-solid border-neutral-border bg-default-background px-5 py-4 mobile:px-4"
            data-layer-name="Refund Timeline"
          >
            <span
              className="text-heading-3 font-heading-3 text-default-font"
            >
              Lịch sử hoàn tiền
            </span>
            <div
              className="flex w-full items-start gap-3"
            >
              <div
                className="flex h-3 w-3 flex-none items-start rounded-full bg-error-600 mt-1.5"
              />
              <div
                className="flex grow shrink-0 basis-0 flex-col items-start"
              >
                <span
                  className="text-body-bold font-body-bold text-default-font"
                >
                  Thu Hà · Thất bại – cần xử lý
                </span>
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  15:58, 16/12/2026 · Đối tác từ chối: tài khoản nhận không hợp
                  lệ
                </span>
              </div>
            </div>
            <div
              className="flex w-full items-start gap-3"
            >
              <div
                className="flex h-3 w-3 flex-none items-start rounded-full bg-warning-500 mt-1.5"
              />
              <div
                className="flex grow shrink-0 basis-0 flex-col items-start"
              >
                <span
                  className="text-body-bold font-body-bold text-default-font"
                >
                  Minh Trần, Thu Hà · Chờ đối tác xác nhận
                </span>
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  15:22, 16/12/2026 · Đối tác thanh toán đã nhận 2 yêu cầu
                </span>
              </div>
            </div>
            <div
              className="flex w-full items-start gap-3"
            >
              <div
                className="flex h-3 w-3 flex-none items-start rounded-full bg-neutral-400 mt-1.5"
              />
              <div
                className="flex grow shrink-0 basis-0 flex-col items-start"
              >
                <span
                  className="text-body-bold font-body-bold text-default-font"
                >
                  Đã gửi yêu cầu hoàn tiền · 200.000đ
                </span>
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  15:21, 16/12/2026 · Gửi tới đối tác thanh toán cho 2 thành
                  viên đã thanh toán
                </span>
              </div>
            </div>
            <div
              className="flex w-full items-start gap-3"
            >
              <div
                className="flex h-3 w-3 flex-none items-start rounded-full bg-neutral-400 mt-1.5"
              />
              <div
                className="flex grow shrink-0 basis-0 flex-col items-start"
              >
                <span
                  className="text-body-bold font-body-bold text-default-font"
                >
                  Đội trưởng hủy đội
                </span>
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  15:20, 16/12/2026 · Lý do: Không đủ người tham gia
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default HostRefundStatus;
