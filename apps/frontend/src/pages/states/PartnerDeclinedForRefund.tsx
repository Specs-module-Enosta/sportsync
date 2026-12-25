"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/ui/components/Button";

function PartnerBookingRejectedRefundPendingState() {
  const navigate = useNavigate();
  return (
    <div
      className="flex h-full w-full flex-col items-center gap-5 bg-page-background px-5 py-5"
    >
      <section
        className="flex w-full max-w-[520px] flex-col items-start gap-4 rounded-lg border border-solid border-neutral-border bg-white px-5 py-5"
      >
        <span
          className="w-full text-caption-bold font-caption-bold text-brand-700"
        >
          SportSync · Đối tác
        </span>
        <h1
          className="w-full text-heading-2 font-heading-2 text-default-font"
        >
          Đã từ chối · Chờ hoàn tiền
        </h1>
        <p
          className="w-full text-body font-body text-neutral-700"
        >
          Chưa hoàn tiền thành công. Theo dõi đến khi đối tác thanh toán xác
          nhận kết quả.
        </p>
        <p
          className="w-full text-caption font-caption text-neutral-600"
        >
          Lịch sử xử lý · 17/12/2026 · 16:00
        </p>
        <Button
          className="h-10 w-full flex-none"
          onClick={(e) => { e.stopPropagation(); navigate("/doi-tac/quan-ly-luot-dat"); }}
        >
          Quay lại quản lý
        </Button>
      </section>
    </div>
  );
}

export default PartnerBookingRejectedRefundPendingState;
