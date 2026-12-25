"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Button } from "@/ui/components/Button";

function MatchCreatedState() {
  const navigate = useNavigate();
  return (
    <div
      className="flex h-full w-full flex-col items-center gap-2 bg-neutral-50"
    >
      <AppHeader mode="player" />
      <main
        className="flex w-full flex-col items-center px-8 py-10 mobile:px-4"
      >
        <section
          className="flex w-full max-w-[640px] flex-col items-start gap-5 rounded-lg border border-solid border-neutral-border bg-white px-6 py-6"
        >
          <span
            className="w-full text-body-bold font-body-bold text-success-800"
          >
            Đã tạo đội · Đang tuyển thành viên
          </span>
          <h1
            className="w-full text-heading-2 font-heading-2 text-default-font"
          >
            Đội của bạn đã sẵn sàng
          </h1>
          <p
            className="w-full text-body font-body text-default-font"
          >
            Đội bóng đá giao lưu Hải Châu · 20/12/2026 · 18:00–19:00
          </p>
          <p
            className="w-full text-body font-body text-neutral-600"
          >
            Sân bóng đá Tuyên Sơn · Hải Châu, Đà Nẵng
          </p>
          <div
            className="flex w-full flex-col items-start gap-2 rounded-md bg-brand-50 px-4 py-4"
          >
            <span
              className="w-full text-heading-3 font-heading-3 text-default-font"
            >
              Quỹ hiện tại: 0đ / 200.000đ
            </span>
            <span
              className="w-full text-body font-body text-default-font"
            >
              Chưa có đóng góp · Cọc 10.000đ/thành viên
            </span>
            <span
              className="w-full text-caption font-caption text-neutral-600"
            >
              110.000đ là phần bạn dự kiến bổ sung nếu đủ 9 người đóng cọc; hiện
              quỹ còn thiếu 200.000đ.
            </span>
          </div>
          <p
            className="w-full text-body font-body text-warning-800"
          >
            Sân đang giữ chỗ tạm thời, chưa xác nhận đặt sân.
          </p>
          <Button
            className="h-10 w-full flex-none"
            variant="secondary"
            onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/doi-cua-toi"); }}
          >
            Về đội của tôi
          </Button>
        </section>
      </main>
    </div>
  );
}

export default MatchCreatedState;
