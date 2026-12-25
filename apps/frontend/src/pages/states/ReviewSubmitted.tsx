"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Button } from "@/ui/components/Button";

function ReviewSubmittedState() {
  const navigate = useNavigate();
  return (
    <div
      className="flex h-full w-full flex-col items-start gap-3 bg-page-background"
    >
      <AppHeader mode="player" />
      <main
        className="flex w-full flex-col items-center px-8 py-10 mobile:px-4"
      >
        <section
          className="flex w-full max-w-[640px] flex-col items-center gap-4 rounded-xl border border-solid border-neutral-border bg-default-background px-6 py-6 text-center mx-auto"
        >
          <div
            className="flex w-14 items-center justify-center rounded-full bg-brand-100 h-14 flex-none shrink"
          >
            <span
              className="text-heading-2 font-heading-2 text-brand-700"
            >
              ✓
            </span>
          </div>
          <h1
            className="text-heading-2 font-heading-2 text-default-font"
          >
            Đã gửi đánh giá
          </h1>
          <p
            className="text-body font-body text-subtext-color"
          >
            Cảm ơn bạn đã đánh giá Linh Nguyễn. Góp ý của bạn giúp xây dựng cộng
            đồng chơi thể thao có trách nhiệm.
          </p>
          <p
            className="text-caption font-caption text-subtext-color"
          >
            Tên và ảnh của bạn không được hiển thị với người nhận.
          </p>
          <Button
            variant="secondary"
            onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/doi-cua-toi"); }}
          >
            Quay lại đội của tôi
          </Button>
        </section>
      </main>
    </div>
  );
}

export default ReviewSubmittedState;
