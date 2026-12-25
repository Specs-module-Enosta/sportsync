"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { BrandLogo } from "@/ui/components/BrandLogo";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";

function ResetPassword() {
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
            className="flex w-full flex-col items-start gap-1"
          >
            <h1
              className="text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2"
            >
              Đặt lại mật khẩu
            </h1>
            <span
              className="text-body font-body text-subtext-color"
            >
              Tạo mật khẩu mới cho tài khoản thuha@gmail.com.
            </span>
          </div>
          <div
            className="flex w-full flex-col items-start gap-4"
            data-layer-name="Fields"
          >
            <div
              className="flex w-full flex-col items-start gap-1"
            >
              <span
                className="text-body-bold font-body-bold text-default-font"
              >
                Mật khẩu mới
              </span>
              <div
                className="flex h-11 w-full flex-none items-center gap-2 rounded-md border border-solid border-neutral-border bg-default-background px-3 shrink"
              >
                <input
                  className="grow shrink-0 basis-0 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
                  placeholder=""
                  defaultValue="Sportsync@2026"
                  type="password"
                />
                <span
                  className="text-caption-bold font-caption-bold text-brand-700"
                >
                  Hiện
                </span>
              </div>
            </div>
            <div
              className="flex w-full flex-col items-start gap-1"
            >
              <span
                className="text-body-bold font-body-bold text-default-font"
              >
                Xác nhận mật khẩu mới
              </span>
              <div
                className="flex h-11 w-full flex-none items-center rounded-md border border-solid border-neutral-border bg-default-background px-3 shrink"
              >
                <input
                  className="grow shrink-0 basis-0 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
                  placeholder=""
                  defaultValue="Sportsync@2026"
                  type="password"
                />
              </div>
            </div>
          </div>
          <div
            className="flex w-full items-center gap-2 rounded-md border border-solid border-success-100 bg-success-50 px-3 py-3"
            data-layer-name="Match Hint"
          >
            <svg
              className="text-body font-body text-success-700"
              width="1em"
              height="1em"
              viewBox="0 0 24 24"
            >
              <path
                d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20m-1.2 13.6 6.4-6.4-1.4-1.4-5 5-2.4-2.4L7 11.8z"
                fill="currentColor"
                fillOpacity="1"
              />
            </svg>
            <span
              className="text-body font-body text-success-800"
            >
              Mật khẩu khớp. Bạn có thể lưu mật khẩu mới.
            </span>
          </div>
          <Button
            className="h-12 w-full flex-none"
            size="large"
            onClick={(e) => { e.stopPropagation(); navigate("/dang-nhap"); }}
          >
            Lưu mật khẩu mới
          </Button>
          <div
            className="flex w-full items-center justify-center"
          >
            <span
              className="text-body-bold font-body-bold text-brand-600 cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/dang-nhap"); }}
            >
              Quay lại đăng nhập
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ResetPassword;
