"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";

function PostSosMatch() {
  const navigate = useNavigate();
  return (
    <div
      className="flex w-full flex-col items-start bg-default-background"
    >
      <div
        className="flex w-full flex-col items-start gap-5 px-6 py-6"
        data-layer-name="Dialog"
      >
        <div
          className="flex w-full items-start justify-between gap-4"
        >
          <div
            className="flex flex-col items-start gap-1"
          >
            <Badge variant="error">
              SOS
            </Badge>
            <span
              className="text-heading-2 font-heading-2 text-default-font"
            >
              Đăng tìm người gấp SOS
            </span>
            <span
              className="text-body font-body text-subtext-color"
            >
              Tìm người thay thế cho thành viên vắng đột xuất.
            </span>
          </div>
          <div
            className="flex h-8 w-8 flex-none items-center justify-center rounded-md hover:bg-neutral-100 cursor-pointer"
            data-layer-name="Close" onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/quan-ly-doi"); }}
          >
            <svg
              className="text-heading-3 font-heading-3 text-subtext-color"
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
        </div>
        <div
          className="flex w-full flex-col items-start gap-2"
        >
          <span
            className="text-caption-bold font-caption-bold text-default-font"
          >
            Đội cần người
          </span>
          <div
            className="flex w-full items-center justify-between rounded-md border border-solid border-neutral-border px-3 py-2.5"
          >
            <div className="flex flex-col items-start">
              <span
                className="text-body-bold font-body-bold text-default-font"
              >
                Cầu lông đôi tối thứ Sáu
              </span>
              <span
                className="text-caption font-caption text-subtext-color"
              >
                T6, 19/12 · 19:00 – 21:00 · Sân Cầu lông Tiên Sơn, Hải Châu, Đà
                Nẵng
              </span>
            </div>
            <svg
              className="text-body font-body text-subtext-color"
              width="1em"
              height="1em"
              viewBox="0 0 24 24"
            >
              <path d="m7 10 5 5 5-5z" fill="currentColor" fillOpacity="1" />
            </svg>
          </div>
        </div>
        <div
          className="w-full gap-3 grid grid-cols-2 items-stretch"
        >
          <div
            className="flex flex-col items-start gap-2"
          >
            <span
              className="text-caption-bold font-caption-bold text-default-font"
            >
              Số người cần
            </span>
            <div
              className="flex w-full items-center justify-between rounded-md border border-solid border-neutral-border px-2 py-1.5"
            >
              <div
                className="flex h-8 w-8 flex-none items-center justify-center rounded-sm bg-neutral-100 shrink"
              >
                <span
                  className="text-body-bold font-body-bold text-default-font"
                >
                  −
                </span>
              </div>
              <span
                className="text-body-bold font-body-bold text-default-font"
              >
                1
              </span>
              <div
                className="flex h-8 w-8 flex-none items-center justify-center rounded-sm bg-neutral-100 shrink"
              >
                <span
                  className="text-body-bold font-body-bold text-default-font"
                >
                  +
                </span>
              </div>
            </div>
          </div>
          <div
            className="flex flex-col items-start gap-2"
          >
            <span
              className="text-caption-bold font-caption-bold text-default-font"
            >
              Trình độ
            </span>
            <div
              className="flex w-full items-center rounded-md border border-solid border-neutral-border bg-neutral-50 px-3 py-2.5"
            >
              <span
                className="text-body font-body text-default-font"
              >
                Trung bình – Khá
              </span>
            </div>
          </div>
        </div>
        <div
          className="flex w-full flex-col items-start gap-1"
        >
          <span
            className="text-caption-bold font-caption-bold text-default-font"
          >
            Chi phí mỗi người
          </span>
          <div
            className="flex w-full items-center rounded-md border border-solid border-neutral-border bg-neutral-50 px-3 py-2.5"
          >
            <span
              className="text-body-bold font-body-bold text-default-font"
            >
              100.000đ
            </span>
          </div>
          <span
            className="text-caption font-caption text-subtext-color"
          >
            Theo quy tắc chia tiền của đội, không chỉnh sửa tại đây.
          </span>
        </div>
        <div
          className="flex w-full flex-col items-start gap-2"
        >
          <span
            className="text-caption-bold font-caption-bold text-default-font"
          >
            Thông báo tới người chơi trong bán kính
          </span>
          <div className="flex items-center gap-2">
            <div
              className="flex h-8 items-center rounded-sm border border-solid border-neutral-border px-3"
            >
              <span
                className="text-caption-bold font-caption-bold text-default-font"
              >
                2 km
              </span>
            </div>
            <div
              className="flex h-8 items-center rounded-sm border border-solid border-brand-600 bg-brand-50 px-3"
            >
              <span
                className="text-caption-bold font-caption-bold text-brand-700"
              >
                5 km
              </span>
            </div>
            <div
              className="flex h-8 items-center rounded-sm border border-solid border-neutral-border px-3"
            >
              <span
                className="text-caption-bold font-caption-bold text-default-font"
              >
                10 km
              </span>
            </div>
          </div>
        </div>
        <div
          className="flex w-full flex-col items-start gap-2"
          data-layer-name="Preview"
        >
          <span
            className="text-caption-bold font-caption-bold text-default-font"
          >
            Xem trước trên trang Tìm người gấp SOS
          </span>
          <div
            className="flex w-full items-center gap-3 rounded-lg border border-solid border-error-100 bg-error-50 px-3 py-3"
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
              className="flex grow shrink-0 basis-0 flex-col items-start gap-0.5"
            >
              <div className="flex items-center gap-2">
                <Badge variant="error">
                  SOS
                </Badge>
                <Badge variant="badminton">
                  Cầu lông
                </Badge>
              </div>
              <span
                className="text-body-bold font-body-bold text-default-font"
              >
                Cầu lông đôi tối thứ Sáu · cần 1 người
              </span>
              <span
                className="text-caption font-caption text-subtext-color"
              >
                Trung bình – Khá · 100.000đ/người · trong 5 km
              </span>
            </div>
          </div>
        </div>
        <div
          className="flex w-full flex-col gap-2 border-t border-solid border-neutral-border pt-4 items-stretch"
        >
          <Button
            className="h-10 w-full flex-none"
            onClick={(e) => { e.stopPropagation(); navigate("/tim-nguoi-gap-sos"); }}
          >
            Đăng tìm người gấp SOS
          </Button>
          <Button
            className="h-10 w-full flex-none"
            variant="secondary"
            onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/quan-ly-doi"); }}
          >
            Hủy
          </Button>
        </div>
      </div>
    </div>
  );
}

export default PostSosMatch;
