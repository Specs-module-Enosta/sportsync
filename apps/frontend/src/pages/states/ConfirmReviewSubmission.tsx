"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/ui/components/Button";

function ConfirmSubmitReviewState() {
  const navigate = useNavigate();
  return (
    <div
      className="flex h-full w-full flex-col items-start gap-3 bg-page-background px-5 py-5"
    >
      <section
        className="flex w-full flex-col items-start gap-4 rounded-xl border border-solid border-neutral-border bg-default-background px-6 py-6"
      >
        <h1
          className="text-heading-2 font-heading-2 text-default-font"
        >
          Gửi đánh giá ẩn danh?
        </h1>
        <p
          className="text-body font-body text-subtext-color"
        >
          Bạn đang đánh giá Linh Nguyễn sau buổi giao lưu. Người nhận sẽ không
          thấy tên hoặc ảnh của bạn.
        </p>
        <div
          className="flex w-full flex-col items-start gap-2 rounded-lg bg-neutral-50 px-4 py-4"
        >
          <span
            className="w-full text-caption font-caption text-subtext-color"
          >
            4 tiêu chí · nhận xét tùy chọn
          </span>
          <span
            className="w-full text-body-bold font-body-bold text-default-font"
          >
            Thái độ · Đúng giờ · Hợp tác · Trách nhiệm
          </span>
        </div>
        <p
          className="text-caption font-caption text-subtext-color"
        >
          Vui lòng kiểm tra nội dung trước khi gửi. Đánh giá của bạn giúp cộng
          đồng tìm được người chơi phù hợp.
        </p>
        <div
          className="flex w-full flex-wrap items-center gap-3"
        >
          <Button
            variant="secondary"
            onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/danh-gia-nguoi-choi"); }}
          >
            Quay lại
          </Button>
          <Button
            variant="primary"
            onClick={(e) => { e.stopPropagation(); navigate("/trang-thai/danh-gia-da-gui"); }}
          >
            Xác nhận gửi
          </Button>
        </div>
      </section>
    </div>
  );
}

export default ConfirmSubmitReviewState;
