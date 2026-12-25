"use client";

import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/ui/components/Button";
import { formatVietnamDateTime } from "@/lib/matches-api";

interface UnderReviewState {
  code?: unknown;
  reason?: unknown;
  at?: unknown;
}

function readSafeState(value: unknown) {
  const state = value && typeof value === "object" ? (value as UnderReviewState) : null;
  return {
    code: typeof state?.code === "string" && state.code.trim() ? state.code.trim() : null,
    reason: typeof state?.reason === "string" && state.reason.trim() ? state.reason.trim() : null,
    at: typeof state?.at === "string" && Number.isFinite(Date.parse(state.at)) ? state.at : null,
  };
}

function PartnerStatementUnderReviewState() {
  const navigate = useNavigate();
  const location = useLocation();
  const info = readSafeState(location.state);
  return (
    <div className="flex h-full w-full flex-col items-center gap-2 bg-page-background px-5 py-5">
      <section className="flex w-full max-w-[520px] flex-col items-start gap-4 rounded-lg border border-solid border-neutral-border bg-white px-5 py-5">
        <span className="w-full text-caption-bold font-caption-bold text-brand-700">
          SportSync · Đối tác
        </span>
        <h1 className="w-full text-heading-2 font-heading-2 text-default-font">
          Bảng kê đang được rà soát
        </h1>
        <p className="w-full text-body font-body text-neutral-700">
          {info.code
            ? `Báo sai lệch cho bảng kê ${info.code} đã được gửi.`
            : "Báo sai lệch bảng kê đã được gửi."}{" "}
          Bộ phận vận hành sẽ đối chiếu từng lượt đặt trước khi xác nhận lại hoặc trả về để chủ
          sân kiểm tra. Số tiền đã chốt trong bảng kê không tự động thay đổi.
        </p>
        {info.reason && (
          <p className="w-full break-words text-caption font-caption text-neutral-600">
            Lý do sai lệch: {info.reason}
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

export default PartnerStatementUnderReviewState;
