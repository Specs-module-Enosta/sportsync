"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";

function PaymentFailedState() {
  const navigate = useNavigate();
  return (
    <div
      className="flex h-full w-full flex-col items-start bg-page-background"
    >
      <AppHeader mode="player" />
      <div
        className="flex w-full items-center justify-center gap-3 border-b border-solid border-neutral-border bg-default-background px-12 py-4 mobile:px-4"
        data-layer-name="Stepper"
      >
        <div className="flex items-center gap-2">
          <div
            className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-success-600"
          >
            <svg
              className="text-caption font-caption text-white"
              width="1em"
              height="1em"
              viewBox="0 0 24 24"
            >
              <path
                d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"
                fill="currentColor"
                fillOpacity="1"
              />
            </svg>
          </div>
          <span
            className="whitespace-nowrap text-caption-bold font-caption-bold text-default-font"
          >
            Xác nhận
          </span>
        </div>
        <div
          className="flex h-px w-12 flex-none items-start bg-neutral-300 mobile:w-4"
        />
        <div className="flex items-center gap-2">
          <div
            className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-brand-600"
          >
            <span
              className="text-caption-bold font-caption-bold text-white"
            >
              2
            </span>
          </div>
          <span
            className="whitespace-nowrap text-caption-bold font-caption-bold text-brand-700"
          >
            Thanh toán
          </span>
        </div>
        <div
          className="flex h-px w-12 flex-none items-start bg-neutral-300 mobile:w-4"
        />
        <div className="flex items-center gap-2">
          <div
            className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-neutral-200"
          >
            <span
              className="text-caption-bold font-caption-bold text-subtext-color"
            >
              3
            </span>
          </div>
          <span
            className="whitespace-nowrap text-caption-bold font-caption-bold text-subtext-color"
          >
            Kết quả
          </span>
        </div>
      </div>
      <div
        className="flex w-full items-start justify-center gap-8 px-12 py-10 mobile:flex-col mobile:gap-4 mobile:px-4 mobile:py-4"
        data-layer-name="Body"
      >
        <div
          className="flex flex-col items-center gap-5 rounded-xl border border-solid border-neutral-border bg-default-background px-8 py-10 w-full max-w-[640px] mobile:px-4 mobile:py-8"
          data-layer-name="Status Card"
        >
          <div
            className="flex h-16 w-16 flex-none items-center justify-center rounded-full bg-error-50"
          >
            <svg
              className="text-heading-1 font-heading-1 text-error-600"
              width="1em"
              height="1em"
              viewBox="0 0 24 24"
            >
              <path
                d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"
                fill="currentColor"
                fillOpacity="1"
              />
            </svg>
          </div>
          <div
            className="flex flex-col items-center gap-2"
          >
            <span
              className="text-heading-2 font-heading-2 text-default-font text-center"
            >
              Thanh toán không thành công
            </span>
            <span
              className="text-body font-body text-subtext-color text-center"
            >
              Đối tác thanh toán từ chối giao dịch. Tài khoản của bạn chưa bị
              trừ tiền cho giao dịch này.
            </span>
          </div>
          <div
            className="flex w-full flex-col items-start gap-2 rounded-lg bg-neutral-50 px-4 py-4"
          >
            <div
              className="flex w-full items-center justify-between"
            >
              <span
                className="text-caption font-caption text-subtext-color"
              >
                Mã giao dịch
              </span>
              <span
                className="text-caption-bold font-caption-bold text-default-font"
              >
                Mã do đối tác cấp
              </span>
            </div>
            <div
              className="flex w-full items-center justify-between"
            >
              <span
                className="text-caption font-caption text-subtext-color"
              >
                Lý do từ đối tác
              </span>
              <span
                className="text-caption-bold font-caption-bold text-default-font"
              >
                Hết thời gian quét mã
              </span>
            </div>
            <div
              className="flex w-full items-center justify-between"
            >
              <span
                className="text-caption font-caption text-subtext-color"
              >
                Trạng thái giao dịch
              </span>
              <Badge variant="error">
                Thất bại
              </Badge>
            </div>
            <div
              className="flex w-full items-center justify-between"
            >
              <span
                className="text-caption font-caption text-subtext-color"
              >
                Thời gian
              </span>
              <span
                className="text-caption-bold font-caption-bold text-default-font"
              >
                14:59:51, 16/12/2026
              </span>
            </div>
          </div>
          <div
            className="flex w-full items-start gap-2 rounded-md bg-warning-50 px-4 py-3"
          >
            <span
              className="text-caption font-caption text-warning-800"
            >
              Trạng thái tham gia của bạn vẫn là Đang chờ thanh toán. Hãy thanh
              toán lại trong thời hạn đội quy định.
            </span>
          </div>
          <div
            className="flex w-full items-center gap-2 mobile:flex-col mobile:items-stretch"
          >
            <Button
              className="h-10 grow shrink-0 basis-0"
              onClick={(e) => { e.stopPropagation(); navigate("/thanh-toan"); }}
            >
              Thử thanh toán lại
            </Button>
            <Button
              className="h-10 grow shrink-0 basis-0"
              variant="secondary"
              onClick={(e) => { e.stopPropagation(); navigate("/thanh-toan"); }}
            >
              Đổi phương thức
            </Button>
          </div>
        </div>
        <aside
          className="flex w-96 flex-none flex-col items-start gap-4 rounded-xl border border-solid border-neutral-border bg-default-background px-6 py-6 mobile:px-4 mobile:w-full"
          data-layer-name="Order Summary"
        >
          <span
            className="text-heading-3 font-heading-3 text-default-font"
          >
            Thông tin thanh toán
          </span>
          <div
            className="flex w-full items-center gap-3"
          >
            <div
              className="flex h-12 w-12 flex-none items-start overflow-hidden rounded-md"
            >
              <img
                className="grow shrink-0 basis-0 self-stretch object-cover"
                src="https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=400&q=80&auto=format&fit=crop"
              />
            </div>
            <div
              className="flex grow shrink-0 basis-0 flex-col items-start"
            >
              <span
                className="text-body-bold font-body-bold text-default-font"
              >
                Đội bóng đá giao lưu Hải Châu
              </span>
              <span
                className="text-caption font-caption text-subtext-color"
              >
                CN, 20/12 · 18:00 – 19:00
              </span>
            </div>
          </div>
          <div
            className="flex w-full flex-col items-start gap-2 border-t border-solid border-neutral-border pt-4"
          >
            <div
              className="flex w-full items-center justify-between"
            >
              <span
                className="text-caption font-caption text-subtext-color"
              >
                Mã đơn
              </span>
              <span
                className="text-caption-bold font-caption-bold text-default-font"
              >
                DOI-2012-HC
              </span>
            </div>
            <div
              className="flex w-full items-center justify-between"
            >
              <span
                className="text-caption font-caption text-subtext-color"
              >
                Khoản thanh toán
              </span>
              <span
                className="text-caption-bold font-caption-bold text-default-font"
              >
                Tiền cọc giữ chỗ
              </span>
            </div>
            <div
              className="flex w-full items-center justify-between"
            >
              <span
                className="text-caption font-caption text-subtext-color"
              >
                Cách tính
              </span>
              <span
                className="text-caption-bold font-caption-bold text-default-font"
              >
                Quỹ 200.000đ · dự kiến 20.000đ/người
              </span>
            </div>
            <div
              className="flex w-full items-center justify-between"
            >
              <span
                className="text-caption font-caption text-subtext-color"
              >
                Người nhận
              </span>
              <span
                className="text-caption-bold font-caption-bold text-default-font"
              >
                Đối tác thu hộ PayOS
              </span>
            </div>
          </div>
          <div
            className="flex w-full items-center justify-between border-t border-solid border-neutral-border pt-4"
          >
            <span
              className="text-body-bold font-body-bold text-default-font"
            >
              Tổng thanh toán
            </span>
            <span
              className="text-heading-2 font-heading-2 text-default-font"
            >
              10.000đ
            </span>
          </div>
          <div
            className="flex w-full items-center justify-between rounded-md bg-warning-50 px-3 py-2"
          >
            <span
              className="text-caption font-caption text-warning-800"
            >
              Trạng thái tham gia
            </span>
            <span
              className="text-caption-bold font-caption-bold text-warning-800"
            >
              Đang chờ thanh toán
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default PaymentFailedState;
