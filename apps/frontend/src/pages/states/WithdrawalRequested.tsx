"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/ui/components/Button";

function WithdrawalRequestedState() {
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
              Yêu cầu rút lui khỏi đội
            </span>
            <span
              className="text-body font-body text-subtext-color"
            >
              Cầu lông đôi tối thứ Sáu · T6, 19/12 · 19:00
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
          className="flex w-full flex-col items-start gap-2"
        >
          <span
            className="text-caption-bold font-caption-bold text-default-font"
          >
            Lý do rút lui
          </span>
          <div
            className="flex w-full items-center gap-3 rounded-md border-2 border-solid border-brand-600 bg-brand-50 px-3 py-2.5"
          >
            <div
              className="flex h-4 w-4 flex-none items-center justify-center rounded-full border-2 border-solid border-brand-600 bg-white"
            >
              <div
                className="flex h-2 items-start rounded-full bg-brand-600 w-2 flex-none shrink"
              />
            </div>
            <span
              className="text-body font-body text-default-font"
            >
              Bận việc đột xuất
            </span>
          </div>
          <div
            className="flex w-full items-center gap-3 rounded-md border border-solid border-neutral-border px-3 py-2.5"
          >
            <div
              className="flex h-4 w-4 flex-none items-start rounded-full border-2 border-solid border-neutral-300 bg-white"
            />
            <span
              className="text-body font-body text-default-font"
            >
              Chấn thương hoặc sức khỏe
            </span>
          </div>
          <div
            className="flex w-full items-center gap-3 rounded-md border border-solid border-neutral-border px-3 py-2.5"
          >
            <div
              className="flex h-4 w-4 flex-none items-start rounded-full border-2 border-solid border-neutral-300 bg-white"
            />
            <span
              className="text-body font-body text-default-font"
            >
              Lý do khác
            </span>
          </div>
          <textarea
            className="h-20 w-full flex-none rounded-md border border-solid border-neutral-border px-3 py-2 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
            placeholder="Ghi chú cho đội trưởng (không bắt buộc)"
            defaultValue=""
          />
        </div>
        <div
          className="flex w-full flex-col items-start gap-2 rounded-lg bg-neutral-50 px-4 py-3"
        >
          <span
            className="text-caption-bold font-caption-bold text-default-font"
          >
            Chính sách rút lui của đội
          </span>
          <span
            className="text-caption font-caption text-subtext-color"
          >
            Hiển thị theo quy định đội trưởng thiết lập khi tạo đội. Ảnh hưởng
            đến Trust Score áp dụng theo quy định của nền tảng.
          </span>
        </div>
        <div
          className="flex w-full flex-col items-start gap-2"
        >
          <div
            className="flex w-full items-center justify-between"
          >
            <span
              className="text-body font-body text-subtext-color"
            >
              Đã thanh toán
            </span>
            <span
              className="text-body-bold font-body-bold text-default-font"
            >
              100.000đ
            </span>
          </div>
          <div
            className="flex w-full items-center justify-between"
          >
            <span
              className="text-body font-body text-subtext-color"
            >
              Hoàn tiền dự kiến
            </span>
            <span
              className="text-body-bold font-body-bold text-default-font"
            >
              Theo chính sách của đội
            </span>
          </div>
          <span
            className="text-caption font-caption text-subtext-color"
          >
            Khoản hoàn (nếu có) chỉ được ghi nhận sau khi đối tác thanh toán xác
            nhận.
          </span>
        </div>
        <div
          className="flex w-full flex-col gap-2 border-t border-solid border-neutral-border pt-4 items-stretch"
        >
          <Button
            className="h-10 w-full flex-none"
            onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/doi-cua-toi"); }}
          >
            Gửi yêu cầu rút lui
          </Button>
          <Button
            className="h-10 w-full flex-none"
            variant="secondary"
            onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/chi-tiet-doi-cua-toi"); }}
          >
            Giữ chỗ của tôi
          </Button>
        </div>
      </div>
    </div>
  );
}

export default WithdrawalRequestedState;
