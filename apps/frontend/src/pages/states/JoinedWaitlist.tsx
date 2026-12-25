"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/ui/components/Button";

function JoinedWaitlistState() {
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
            <span
              className="text-heading-2 font-heading-2 text-default-font"
            >
              Đội đã hết slot
            </span>
            <span
              className="text-body font-body text-subtext-color"
            >
              Bạn có thể vào danh sách chờ để được mời khi có người rút lui.
            </span>
          </div>
          <div
            className="flex h-8 w-8 flex-none items-center justify-center rounded-md hover:bg-neutral-100 cursor-pointer"
            data-layer-name="Close" onClick={(e) => { e.stopPropagation(); navigate(-1); }}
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
          className="flex w-full items-center gap-3 rounded-lg border border-solid border-neutral-border px-3 py-3"
        >
          <div
            className="flex h-14 w-14 flex-none items-start overflow-hidden rounded-md"
          >
            <img
              className="grow shrink-0 basis-0 self-stretch object-cover"
              src="https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=400&q=80&auto=format&fit=crop"
            />
          </div>
          <div
            className="flex grow shrink-0 basis-0 flex-col items-start gap-0.5"
          >
            <span
              className="text-body-bold font-body-bold text-default-font"
            >
              Đá sân 7 giao lưu Chủ nhật
            </span>
            <span
              className="text-caption font-caption text-subtext-color"
            >
              CN, 21/12 · 17:00 – 18:30 · Sân bóng đá Tuyên Sơn, Hải Châu, Đà
              Nẵng
            </span>
            <span
              className="text-caption-bold font-caption-bold text-error-700"
            >
              14/14 người · Hết slot
            </span>
          </div>
        </div>
        <div
          className="flex w-full items-center gap-4 rounded-lg bg-brand-50 px-4 py-4"
        >
          <div
            className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-brand-600"
          >
            <span
              className="text-heading-3 font-heading-3 text-white"
            >
              #4
            </span>
          </div>
          <div
            className="flex grow shrink-0 basis-0 flex-col items-start"
          >
            <span
              className="text-body-bold font-body-bold text-brand-800"
            >
              Vị trí của bạn nếu đăng ký ngay
            </span>
            <span
              className="text-caption font-caption text-brand-800"
            >
              Đang có 3 người chờ trước bạn
            </span>
          </div>
        </div>
        <div
          className="flex w-full flex-col items-start gap-2"
        >
          <span
            className="text-caption-bold font-caption-bold text-default-font"
          >
            Khi có slot trống
          </span>
          <div className="flex items-start gap-2">
            <svg
              className="text-body font-body text-success-700"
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
            <span
              className="text-caption font-caption text-default-font"
            >
              Bạn nhận thông báo lời mời theo thứ tự trong danh sách chờ.
            </span>
          </div>
          <div className="flex items-start gap-2">
            <svg
              className="text-body font-body text-success-700"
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
            <span
              className="text-caption font-caption text-default-font"
            >
              Bạn chọn nhận hoặc từ chối slot trong thời hạn đội quy định.
            </span>
          </div>
          <div className="flex items-start gap-2">
            <svg
              className="text-body font-body text-success-700"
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
            <span
              className="text-caption font-caption text-default-font"
            >
              Chưa cần thanh toán cho đến khi bạn nhận slot.
            </span>
          </div>
        </div>
        <div
          className="flex w-full flex-col gap-2 border-t border-solid border-neutral-border pt-4 items-stretch"
        >
          <Button
            className="h-10 w-full flex-none"
            onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/doi-cua-toi"); }}
          >
            Vào danh sách chờ
          </Button>
          <Button
            className="h-10 w-full flex-none"
            variant="secondary"
            onClick={(e) => { e.stopPropagation(); navigate("/kham-pha-doi"); }}
          >
            Tìm đội khác cùng giờ
          </Button>
        </div>
      </div>
    </div>
  );
}

export default JoinedWaitlistState;
