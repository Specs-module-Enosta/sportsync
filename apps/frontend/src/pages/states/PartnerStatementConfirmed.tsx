"use client";

import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/ui/components/Button";
import { formatVnd } from "@/lib/courts-api";
import { formatVietnamDateTime } from "@/lib/matches-api";

interface ConfirmedState {
  code?: unknown;
  reconciliationAmount?: unknown;
  note?: unknown;
  at?: unknown;
}

function readSafeState(value: unknown) {
  const state = value && typeof value === "object" ? (value as ConfirmedState) : null;
  return {
    code: typeof state?.code === "string" && state.code.trim() ? state.code.trim() : null,
    amount:
      typeof state?.reconciliationAmount === "number" && Number.isFinite(state.reconciliationAmount)
        ? state.reconciliationAmount
        : null,
    note: typeof state?.note === "string" && state.note.trim() ? state.note.trim() : null,
    at: typeof state?.at === "string" && Number.isFinite(Date.parse(state.at)) ? state.at : null,
  };
}

function PartnerStatementConfirmedState() {
  const navigate = useNavigate();
  const location = useLocation();
  const info = readSafeState(location.state);
  return (
    <div className="flex h-full w-full flex-col items-center gap-5 bg-page-background px-5 py-5">
      <section className="flex w-full max-w-[520px] flex-col items-start gap-4 rounded-lg border border-solid border-neutral-border bg-white px-5 py-5">
        <span className="w-full text-caption-bold font-caption-bold text-brand-700">
          SportSync · Đối tác
        </span>
        <h1 className="w-full text-heading-2 font-heading-2 text-default-font">
          Đã xác nhận bảng kê
        </h1>
        <p className="w-full text-body font-body text-neutral-700">
          {info.code
            ? `Bảng kê ${info.code}${info.amount !== null ? ` · Giá trị đối soát ${formatVnd(info.amount)}` : ""} đã được xác nhận.`
            : "Bảng kê đối soát đã được xác nhận."}{" "}
          Hệ thống chưa ghi nhận tiền đã về; xác nhận bảng kê không có nghĩa thanh toán đã hoàn tất.
        </p>
        {info.note && (
          <p className="w-full break-words text-caption font-caption text-neutral-600">
            Ghi chú xác nhận: {info.note}
          </p>
        )}
        {info.at && (
          <p className="w-full text-caption font-caption text-neutral-600">
            Lịch sử xử lý · {formatVietnamDateTime(info.at)}
          </p>
        )}
        <Button
          className="h-10 w-full flex-none"
          onClick={(e) => { e.stopPropagation(); navigate("/doi-tac/doanh-thu-doi-soat"); }}
        >
          Quay lại quản lý
        </Button>
      </section>
    </div>
  );
}

export default PartnerStatementConfirmedState;
