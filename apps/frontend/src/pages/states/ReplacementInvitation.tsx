"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";

function ReplacementInvitationState() {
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
            <Badge variant="success">
              Có slot cho bạn
            </Badge>
            <span
              className="text-heading-2 font-heading-2 text-default-font"
            >
              Bạn được mời vào đội
            </span>
            <span
              className="text-body font-body text-subtext-color"
            >
              Một thành viên vừa rút lui. Bạn đang ở vị trí #1 trong danh sách
              chờ.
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
              className="text-caption-bold font-caption-bold text-default-font"
            >
              65.000đ/người
            </span>
          </div>
        </div>
        <div
          className="flex w-full flex-col items-start gap-1 rounded-lg bg-warning-50 px-4 py-3"
        >
          <span
            className="text-caption font-caption text-warning-800"
          >
            Lời mời hết hạn sau
          </span>
          <span
            className="text-heading-2 font-heading-2 text-warning-800"
          >
            00:14:32
          </span>
          <span
            className="text-caption font-caption text-warning-800"
          >
            Nếu không phản hồi, slot sẽ được mời cho người tiếp theo trong danh
            sách chờ.
          </span>
        </div>
        <div
          className="flex w-full flex-col gap-2 border-t border-solid border-neutral-border pt-4 items-stretch"
        >
          <Button
            className="h-10 w-full flex-none"
            onClick={(e) => { e.stopPropagation(); navigate("/thanh-toan"); }}
          >
            Nhận slot và thanh toán
          </Button>
          <Button
            className="h-10 w-full flex-none"
            variant="secondary"
            onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/doi-cua-toi"); }}
          >
            Từ chối lời mời
          </Button>
        </div>
        <span
          className="text-caption font-caption text-subtext-color"
        >
          Vị trí của bạn trong danh sách chờ sau khi từ chối được xử lý theo quy
          định của đội.
        </span>
      </div>
    </div>
  );
}

export default ReplacementInvitationState;
