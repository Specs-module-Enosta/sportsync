"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";

function PlayerMatchHistory() {
  const navigate = useNavigate();
  return (
    <div
      className="flex w-full flex-col items-start gap-2 bg-neutral-50 h-full min-h-full"
    >
      <AppHeader mode="player" />
      <main
        className="flex w-full max-w-[1120px] flex-col items-start gap-6 px-8 py-8 self-center mobile:px-4 mobile:py-5"
        data-layer-name="Main Content"
      >
        <div
          className="flex w-full items-start justify-between gap-4 mobile:flex-col"
          data-layer-name="Page Header"
        >
          <div
            className="flex flex-col items-start gap-1.5"
          >
            <span
              className="text-caption font-caption text-subtext-color cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/doi-cua-toi"); }}
            >
              Đội của tôi / Lịch sử ghép trận
            </span>
            <h1
              className="text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2"
            >
              Lịch sử ghép trận
            </h1>
            <p
              className="text-body font-body text-subtext-color"
            >
              Theo dõi toàn bộ các trận đã tham gia tại Đà Nẵng, trạng thái điểm
              danh, đánh giá đồng đội và hoàn tiền.
            </p>
          </div>
          <Button
            variant="secondary"
            onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/doi-cua-toi"); }}
          >
            Quay lại Đội của tôi
          </Button>
        </div>
        <div
          className="w-full gap-4 grid grid-cols-3 items-stretch mobile:grid-cols-1 mobile:items-stretch"
          data-layer-name="KPI Summary"
        >
          <div
            className="flex flex-col items-start gap-1 rounded-2xl border border-solid border-neutral-border bg-white px-5 py-4 shadow-sm"
          >
            <span
              className="text-caption font-caption text-subtext-color"
            >
              Tổng trận đã tham gia
            </span>
            <span
              className="text-heading-1 font-heading-1 text-default-font"
            >
              48 trận
            </span>
            <span
              className="text-caption font-caption text-success-700"
            >
              46/48 trận có mặt đúng giờ
            </span>
          </div>
          <div
            className="flex flex-col items-start gap-1 rounded-2xl border border-solid border-neutral-border bg-white px-5 py-4 shadow-sm"
          >
            <span
              className="text-caption font-caption text-subtext-color"
            >
              Tỷ lệ điểm danh thành công
            </span>
            <span
              className="text-heading-1 font-heading-1 text-brand-700"
            >
              95,8%
            </span>
            <span
              className="text-caption font-caption text-subtext-color"
            >
              Trust Score hiện tại: 92 điểm
            </span>
          </div>
          <div
            className="flex flex-col items-start gap-1 rounded-2xl border border-solid border-neutral-border bg-white px-5 py-4 shadow-sm"
          >
            <span
              className="text-caption font-caption text-subtext-color"
            >
              Cần đánh giá đồng đội
            </span>
            <span
              className="text-heading-1 font-heading-1 text-warning-700"
            >
              1 trận
            </span>
            <span
              className="text-caption font-caption text-subtext-color"
            >
              Mở đánh giá trong 48 giờ sau trận
            </span>
          </div>
        </div>
        <div
          className="flex w-full flex-wrap items-center justify-between gap-3"
          data-layer-name="Filter Bar"
        >
          <div
            className="flex flex-wrap items-center gap-2"
          >
            <div
              className="flex items-center rounded-full bg-brand-600 px-3.5 py-1.5 cursor-pointer"
            >
              <span
                className="text-caption-bold font-caption-bold text-white"
              >
                Tất cả · 48
              </span>
            </div>
            <div
              className="flex items-center rounded-full border border-solid border-neutral-border bg-white px-3.5 py-1.5 hover:bg-neutral-50 cursor-pointer"
            >
              <span
                className="text-caption-bold font-caption-bold text-default-font"
              >
                Hoàn thành · 45
              </span>
            </div>
            <div
              className="flex items-center rounded-full border border-solid border-neutral-border bg-white px-3.5 py-1.5 hover:bg-neutral-50 cursor-pointer"
            >
              <span
                className="text-caption-bold font-caption-bold text-warning-700"
              >
                Cần đánh giá · 1
              </span>
            </div>
            <div
              className="flex items-center rounded-full border border-solid border-neutral-border bg-white px-3.5 py-1.5 hover:bg-neutral-50 cursor-pointer"
            >
              <span
                className="text-caption-bold font-caption-bold text-default-font"
              >
                Đã hủy / Hoàn tiền · 2
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className="text-caption-bold font-caption-bold text-brand-700 rounded-full bg-brand-50 px-3 py-1 cursor-pointer"
            >
              Tất cả môn
            </span>
            <span
              className="text-caption font-caption text-subtext-color rounded-full bg-white border border-solid border-neutral-border px-3 py-1 cursor-pointer"
            >
              Bóng đá
            </span>
            <span
              className="text-caption font-caption text-subtext-color rounded-full bg-white border border-solid border-neutral-border px-3 py-1 cursor-pointer"
            >
              Cầu lông
            </span>
            <span
              className="text-caption font-caption text-subtext-color rounded-full bg-white border border-solid border-neutral-border px-3 py-1 cursor-pointer"
            >
              Pickleball
            </span>
          </div>
        </div>
        <div
          className="flex w-full flex-col items-start gap-3"
          data-layer-name="Match History List"
        >
          <div
            className="flex w-full items-center justify-between rounded-2xl border border-solid border-neutral-border bg-white px-5 py-4 shadow-sm gap-4 mobile:flex-col mobile:items-start"
            data-layer-name="History Row 1"
          >
            <div className="flex items-start gap-4">
              <div
                className="flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-brand-50"
              >
                <span
                  className="text-body-bold font-body-bold text-brand-700"
                >
                  PK
                </span>
              </div>
              <div
                className="flex flex-col items-start gap-1"
              >
                <div
                  className="flex flex-wrap items-center gap-2"
                >
                  <Badge variant="brand">
                    Pickleball
                  </Badge>
                  <Badge variant="warning">
                    Cần đánh giá đồng đội
                  </Badge>
                </div>
                <span
                  className="text-heading-3 font-heading-3 text-default-font"
                >
                  Pickleball đôi sáng Chủ nhật
                </span>
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  CN, 14/12/2026 · 07:30 – 09:30 · Cụm sân Pickleball Sơn Trà,
                  Đà Nẵng
                </span>
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  Đội trưởng: Minh Phạm · Đã điểm danh QR · Cọc 60.000đ (Đã
                  quyết toán)
                </span>
              </div>
            </div>
            <div
              className="flex items-center gap-2 flex-none mobile:w-full"
            >
              <Button
                variant="primary"
                onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/danh-gia-nguoi-choi"); }}
              >
                Đánh giá đồng đội
              </Button>
            </div>
          </div>
          <div
            className="flex w-full items-center justify-between rounded-2xl border border-solid border-neutral-border bg-white px-5 py-4 shadow-sm gap-4 mobile:flex-col mobile:items-start"
            data-layer-name="History Row 2"
          >
            <div className="flex items-start gap-4">
              <div
                className="flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-success-50"
              >
                <span
                  className="text-body-bold font-body-bold text-success-700"
                >
                  BĐ
                </span>
              </div>
              <div
                className="flex flex-col items-start gap-1"
              >
                <div
                  className="flex flex-wrap items-center gap-2"
                >
                  <Badge variant="brand">
                    Bóng đá
                  </Badge>
                  <Badge variant="success">
                    Hoàn thành · +2 Trust Score
                  </Badge>
                </div>
                <span
                  className="text-heading-3 font-heading-3 text-default-font"
                >
                  Bóng đá giao lưu 7v7 Hải Châu
                </span>
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  T5, 11/12/2026 · 19:00 – 20:30 · Sân bóng đá Tuyên Sơn, Hải
                  Châu, Đà Nẵng
                </span>
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  Đội trưởng: Quốc Anh · Đã điểm danh QR · Cọc 10.000đ (Đã quyết
                  toán)
                </span>
              </div>
            </div>
            <div
              className="flex items-center gap-2 flex-none mobile:w-full"
            >
              <Button
                variant="secondary"
                onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/chi-tiet-doi-cua-toi"); }}
              >
                Xem chi tiết
              </Button>
            </div>
          </div>
          <div
            className="flex w-full items-center justify-between rounded-2xl border border-solid border-neutral-border bg-white px-5 py-4 shadow-sm gap-4 mobile:flex-col mobile:items-start"
            data-layer-name="History Row 3"
          >
            <div className="flex items-start gap-4">
              <div
                className="flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-neutral-100"
              >
                <span
                  className="text-body-bold font-body-bold text-neutral-700"
                >
                  CL
                </span>
              </div>
              <div
                className="flex flex-col items-start gap-1"
              >
                <div
                  className="flex flex-wrap items-center gap-2"
                >
                  <Badge variant="brand">
                    Cầu lông
                  </Badge>
                  <Badge variant="success">
                    Hoàn thành · Đã đánh giá
                  </Badge>
                </div>
                <span
                  className="text-heading-3 font-heading-3 text-default-font"
                >
                  Cầu lông đôi nam nữ tối thứ Ba
                </span>
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  T3, 09/12/2026 · 19:30 – 21:30 · Sân Cầu lông Tiên Sơn, Hải
                  Châu, Đà Nẵng
                </span>
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  Đội trưởng: Minh Trần · Đã điểm danh QR · Cọc 80.000đ (Đã
                  quyết toán)
                </span>
              </div>
            </div>
            <div
              className="flex items-center gap-2 flex-none mobile:w-full"
            >
              <Button
                variant="secondary"
                onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/chi-tiet-doi-cua-toi"); }}
              >
                Xem chi tiết
              </Button>
            </div>
          </div>
          <div
            className="flex w-full items-center justify-between rounded-2xl border border-solid border-neutral-border bg-white px-5 py-4 shadow-sm gap-4 mobile:flex-col mobile:items-start"
            data-layer-name="History Row 4"
          >
            <div className="flex items-start gap-4">
              <div
                className="flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-error-50"
              >
                <span
                  className="text-body-bold font-body-bold text-error-700"
                >
                  PK
                </span>
              </div>
              <div
                className="flex flex-col items-start gap-1"
              >
                <div
                  className="flex flex-wrap items-center gap-2"
                >
                  <Badge variant="brand">
                    Pickleball
                  </Badge>
                  <Badge variant="neutral">
                    Đã hủy · Hoàn 100%
                  </Badge>
                </div>
                <span
                  className="text-heading-3 font-heading-3 text-default-font"
                >
                  Pickleball giao lưu tối thứ Sáu
                </span>
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  T6, 05/12/2026 · 18:30 – 20:30 · Cụm sân Pickleball Sơn Trà,
                  Đà Nẵng
                </span>
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  Hủy tự động trước Cut Off (không đủ 4 người) · Đã hoàn 60.000đ
                  về số dư
                </span>
              </div>
            </div>
            <div
              className="flex items-center gap-2 flex-none mobile:w-full"
            >
              <Button
                variant="secondary"
                onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/giao-dich-cua-toi"); }}
              >
                Xem hoàn tiền
              </Button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default PlayerMatchHistory;
