"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { BrandLogo } from "@/ui/components/BrandLogo";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";

function PartnerVerifyAccount() {
  const navigate = useNavigate();
  return (
    <div
      className="flex h-full w-full bg-default-background items-stretch mobile:flex-col"
    >
      <div
        className="flex grow shrink-0 basis-0 flex-col items-start justify-between self-stretch bg-neutral-900 px-14 py-12 gap-10 mobile:hidden"
        data-layer-name="Brand Panel"
      >
        <BrandLogo tone="dark" size="md" onClick={() => navigate("/")} />
        <div
          className="flex flex-col items-start gap-6 w-full"
        >
          <span
            className="text-display font-display text-white"
          >
            Kết nối đam mê – Đồng hành mọi trận đấu.
          </span>
          <span
            className="text-body font-body text-neutral-300"
          >
            Tìm đội Cầu lông, Pickleball và Bóng đá phù hợp trình độ, giữ chỗ và
            thanh toán ngay trên SportSync.
          </span>
          <img
            className="h-80 w-full flex-none rounded-lg object-cover"
            src="https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=1200&q=80&auto=format&fit=crop"
          />
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="badminton">
            Cầu lông
          </Badge>
          <Badge variant="pickleball">
            Pickleball
          </Badge>
          <Badge variant="football">
            Bóng đá
          </Badge>
        </div>
      </div>
      <div
        className="flex min-h-[900px] grow shrink-0 basis-0 flex-col items-center justify-center gap-6 px-12 py-12 mobile:min-h-[0px] mobile:flex-none mobile:justify-start mobile:px-5 mobile:py-8"
        data-layer-name="Form Side"
      >
        <div className="hidden w-full items-center mobile:flex" data-layer-name="Mobile Logo">
          <BrandLogo onClick={() => navigate("/")} />
        </div>
        <div
          className="flex w-full max-w-[420px] flex-col items-start gap-6"
          data-layer-name="Form"
        >
          <div
            className="flex h-12 w-12 flex-none items-center justify-center rounded-md bg-brand-50"
          >
            <svg
              className="text-heading-2 font-heading-2 text-brand-700"
              width="1em"
              height="1em"
              viewBox="0 0 24 24"
            >
              <path
                d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1m17 3.2-8 5-8-5V17h16zM19.4 7H4.6l7.4 4.6z"
                fill="currentColor"
                fillOpacity="1"
              />
            </svg>
          </div>
          <div
            className="flex w-full flex-col items-start gap-1"
          >
            <h1
              className="text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2"
            >
              Xác thực tài khoản
            </h1>
            <span
              className="text-body font-body text-subtext-color"
            >
              Bước 3/3 · Nhập mã 6 chữ số gửi đến email đã đăng ký. Xác thực
              xong, hồ sơ sân sẽ chuyển sang chờ duyệt.
            </span>
          </div>
          <div
            className="flex w-full items-center gap-2"
            data-layer-name="Code Boxes"
          >
            <div
              className="flex h-14 grow shrink-0 basis-0 items-center justify-center rounded-md border border-solid border-neutral-border bg-default-background mobile:h-12"
            >
              <span
                className="text-heading-2 font-heading-2 text-default-font"
              >
                4
              </span>
            </div>
            <div
              className="flex h-14 grow shrink-0 basis-0 items-center justify-center rounded-md border border-solid border-neutral-border bg-default-background mobile:h-12"
            >
              <span
                className="text-heading-2 font-heading-2 text-default-font"
              >
                8
              </span>
            </div>
            <div
              className="flex h-14 grow shrink-0 basis-0 items-center justify-center rounded-md border border-solid border-neutral-border bg-default-background mobile:h-12"
            >
              <span
                className="text-heading-2 font-heading-2 text-default-font"
              >
                2
              </span>
            </div>
            <div
              className="flex h-14 grow shrink-0 basis-0 items-center justify-center rounded-md border-2 border-solid border-brand-600 bg-default-background mobile:h-12"
            >
              <span
                className="text-heading-2 font-heading-2 text-subtext-color"
              >
                {" "}
              </span>
            </div>
            <div
              className="flex h-14 grow shrink-0 basis-0 items-center justify-center rounded-md border border-solid border-neutral-border bg-default-background mobile:h-12"
            >
              <span
                className="text-heading-2 font-heading-2 text-subtext-color"
              >
                {" "}
              </span>
            </div>
            <div
              className="flex h-14 grow shrink-0 basis-0 items-center justify-center rounded-md border border-solid border-neutral-border bg-default-background mobile:h-12"
            >
              <span
                className="text-heading-2 font-heading-2 text-subtext-color"
              >
                {" "}
              </span>
            </div>
          </div>
          <div
            className="flex w-full items-center gap-1"
          >
            <span
              className="text-body font-body text-subtext-color"
            >
              Chưa nhận được mã?
            </span>
            <span
              className="text-body-bold font-body-bold text-subtext-color"
            >
              Gửi lại mã sau 00:59
            </span>
          </div>
          <Button
            className="h-12 w-full flex-none"
            size="large"
            onClick={(e) => { e.stopPropagation(); navigate("/chu-san-ho-so-cho-duyet"); }}
          >
            Xác thực
          </Button>
          <div
            className="flex w-full items-center justify-center gap-1"
          >
            <span
              className="text-body font-body text-subtext-color"
            >
              Nhập sai email?
            </span>
            <span
              className="text-body-bold font-body-bold text-brand-600 cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/chu-san-buoc-2-thong-tin-tai-khoan"); }}
            >
              Quay lại thông tin tài khoản
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PartnerVerifyAccount;
