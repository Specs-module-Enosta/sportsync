"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";

function BookingStatus() {
  const navigate = useNavigate();
  return (
    <div
      className="flex w-full flex-col items-start bg-neutral-50"
    >
      <AppHeader mode="player" />
      <div
        className="flex w-full flex-col items-center gap-6 px-12 py-10 mobile:px-4 mobile:py-6"
        data-layer-name="Content"
      >
        <div
          className="flex w-full max-w-[768px] flex-col items-start gap-2"
        >
          <span
            className="text-caption font-caption text-subtext-color"
          >
            Sân đối tác / Sân bóng đá Tuyên Sơn / Trạng thái yêu cầu
          </span>
          <span
            className="text-heading-1 font-heading-1 text-default-font"
          >
            Yêu cầu đặt sân
          </span>
        </div>
        <div
          className="flex w-full max-w-[768px] flex-col items-start gap-6 rounded-xl border border-solid border-neutral-border bg-default-background px-8 py-8 shadow-md mobile:px-4 mobile:py-6"
          data-layer-name="Status Card"
        >
          <div
            className="flex w-full items-start justify-between gap-4 mobile:flex-col"
          >
            <div
              className="flex flex-col items-start gap-2"
            >
              <Badge variant="warning">
                Đang chờ xác nhận
              </Badge>
              <span
                className="text-heading-2 font-heading-2 text-default-font"
              >
                Đang chờ sân xác nhận
              </span>
              <span
                className="text-body font-body text-subtext-color"
              >
                Yêu cầu đã được gửi tới Sân bóng đá Tuyên Sơn (Hải Châu, Đà
                Nẵng). Khung giờ chỉ được giữ cho bạn khi sân xác nhận.
              </span>
            </div>
            <div
              className="flex flex-col items-end gap-0.5 flex-none mobile:items-start"
            >
              <span
                className="text-caption font-caption text-subtext-color"
              >
                Mã yêu cầu
              </span>
              <span
                className="text-body-bold font-body-bold text-default-font"
              >
                YC-241216-0381
              </span>
            </div>
          </div>
          <div
            className="flex w-full items-start gap-2 mobile:flex-col mobile:gap-3"
            data-layer-name="Timeline"
          >
            <div
              className="flex grow shrink-0 basis-0 items-center gap-2"
            >
              <div
                className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-success-600"
              >
                <svg
                  className="text-caption font-caption text-white"
                  width="1em"
                  height="1em"
                  viewBox="0 0 24 24"
                >
                  <path
                    d="M9.5 16.2 5.3 12l-1.4 1.4L9.5 19l11-11-1.4-1.4z"
                    fill="currentColor"
                    fillOpacity="1"
                  />
                </svg>
              </div>
              <div
                className="flex flex-col items-start"
              >
                <span
                  className="text-caption-bold font-caption-bold text-default-font"
                >
                  Đã gửi yêu cầu
                </span>
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  14:32
                </span>
              </div>
            </div>
            <div
              className="flex grow shrink-0 basis-0 items-center gap-2"
            >
              <div
                className="flex h-7 w-7 flex-none items-center justify-center rounded-full border-2 border-solid border-warning-500 bg-warning-50"
              >
                <div
                  className="flex h-2.5 w-2.5 flex-none items-start rounded-full bg-warning-500"
                />
              </div>
              <div
                className="flex flex-col items-start"
              >
                <span
                  className="text-caption-bold font-caption-bold text-default-font"
                >
                  Sân đang xác nhận
                </span>
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  Đang chờ phản hồi
                </span>
              </div>
            </div>
            <div
              className="flex grow shrink-0 basis-0 items-center gap-2"
            >
              <div
                className="flex h-7 w-7 flex-none items-center justify-center rounded-full border border-solid border-neutral-300 bg-default-background"
              >
                <span
                  className="text-caption-bold font-caption-bold text-subtext-color"
                >
                  3
                </span>
              </div>
              <div
                className="flex flex-col items-start"
              >
                <span
                  className="text-caption-bold font-caption-bold text-subtext-color"
                >
                  Đã xác nhận / Bị từ chối
                </span>
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  Kết quả từ sân
                </span>
              </div>
            </div>
          </div>
          <div
            className="flex w-full flex-col items-start gap-3 rounded-lg bg-neutral-50 px-5 py-4"
            data-layer-name="Details"
          >
            <div
              className="flex w-full items-center justify-between gap-4"
            >
              <span
                className="whitespace-nowrap text-body font-body text-subtext-color"
              >
                Sân
              </span>
              <span
                className="text-body-bold font-body-bold text-default-font text-right"
              >
                Sân bóng đá Tuyên Sơn · Sân 7 B
              </span>
            </div>
            <div
              className="flex w-full items-center justify-between gap-4"
            >
              <span
                className="whitespace-nowrap text-body font-body text-subtext-color"
              >
                Thời gian
              </span>
              <span
                className="text-body-bold font-body-bold text-default-font text-right"
              >
                Thứ Tư, 16/12 · 20:00 – 21:00
              </span>
            </div>
            <div
              className="flex w-full items-center justify-between gap-4"
            >
              <span
                className="whitespace-nowrap text-body font-body text-subtext-color"
              >
                Giá thuê
              </span>
              <span
                className="text-body-bold font-body-bold text-default-font"
              >
                450.000đ
              </span>
            </div>
          </div>
          <div
            className="flex w-full items-start gap-3 rounded-lg border border-solid border-neutral-border px-4 py-3"
            data-layer-name="Payment Note"
          >
            <svg
              className="text-body font-body text-brand-600"
              width="1em"
              height="1em"
              viewBox="0 0 24 24"
            >
              <path
                d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20m1 15h-2v-6h2zm0-8h-2V7h2z"
                fill="currentColor"
                fillOpacity="1"
              />
            </svg>
            <span
              className="grow shrink-0 basis-0 text-caption font-caption text-subtext-color"
            >
              Chưa có khoản thanh toán nào được thực hiện. Việc thanh toán tiền
              sân thực hiện theo quy định của sân đối tác sau khi sân xác nhận.
            </span>
          </div>
          <div
            className="flex w-full items-center gap-3 mobile:flex-col mobile:items-stretch"
          >
            <Button
              variant="secondary"
              onClick={(e) => { e.stopPropagation(); navigate("/chi-tiet-san"); }}
            >
              Về trang chi tiết sân
            </Button>
          </div>
        </div>
        <div
          className="flex w-full max-w-[768px] flex-col items-start gap-3"
          data-layer-name="Other States"
        >
          <span
            className="text-caption-bold font-caption-bold text-subtext-color"
          >
            Các kết quả có thể nhận từ sân
          </span>
          <div
            className="flex w-full items-start gap-4 mobile:flex-col mobile:items-stretch"
          >
            <div
              className="flex grow shrink-0 basis-0 flex-col items-start gap-3 rounded-xl border border-solid border-neutral-border bg-default-background px-5 py-5"
              data-layer-name="Confirmed"
            >
              <Badge variant="success">
                Đã xác nhận
              </Badge>
              <span
                className="text-heading-3 font-heading-3 text-default-font"
              >
                Sân đã xác nhận
              </span>
              <span
                className="text-caption font-caption text-subtext-color"
              >
                Khung giờ đã được giữ cho bạn trên hệ thống của sân.
              </span>
              <div
                className="flex w-full items-center justify-between rounded-md bg-success-50 px-3 py-2"
              >
                <span
                  className="text-caption font-caption text-success-800"
                >
                  Mã đặt sân từ sân
                </span>
                <span
                  className="text-body-bold font-body-bold text-success-800"
                >
                  TS-88214
                </span>
              </div>
            </div>
            <div
              className="flex grow shrink-0 basis-0 flex-col items-start gap-3 rounded-xl border border-solid border-neutral-border bg-default-background px-5 py-5"
              data-layer-name="Rejected"
            >
              <Badge variant="error">
                Bị từ chối
              </Badge>
              <span
                className="text-heading-3 font-heading-3 text-default-font"
              >
                Sân từ chối – khung giờ không còn
              </span>
              <span
                className="text-caption font-caption text-subtext-color"
              >
                Khung giờ đã được đặt trước trên hệ thống của sân. Bạn chưa bị
                trừ tiền.
              </span>
              <Button
                variant="primary"
                onClick={(e) => { e.stopPropagation(); navigate("/dat-san-chon-khung-gio"); }}
              >
                Chọn khung giờ khác
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default BookingStatus;
