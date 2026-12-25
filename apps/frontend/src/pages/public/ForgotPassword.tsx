"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { BrandLogo } from "@/ui/components/BrandLogo";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";

function ForgotPassword() {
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
              Quên mật khẩu
            </h1>
            <span
              className="text-body font-body text-subtext-color"
            >
              Nhập email đã đăng ký. Chúng tôi sẽ gửi hướng dẫn đặt lại mật khẩu
              cho bạn.
            </span>
          </div>
          <div
            className="flex w-full flex-col items-start gap-1"
          >
            <span
              className="text-body-bold font-body-bold text-default-font"
            >
              Email
            </span>
            <div
              className="flex h-11 w-full flex-none items-center rounded-md border border-solid border-neutral-border bg-default-background px-3 shrink"
            >
              <input
                className="grow shrink-0 basis-0 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
                placeholder="ban@email.com"
                defaultValue=""
                type="email"
              />
            </div>
          </div>
          <Button
            className="h-12 w-full flex-none"
            size="large"
            onClick={(e) => { e.stopPropagation(); navigate("/dat-lai-mat-khau"); }}
          >
            Gửi hướng dẫn
          </Button>
          <div
            className="flex w-full items-center justify-center gap-1"
          >
            <span
              className="text-body font-body text-subtext-color"
            >
              Đã nhớ mật khẩu?
            </span>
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

export default ForgotPassword;
