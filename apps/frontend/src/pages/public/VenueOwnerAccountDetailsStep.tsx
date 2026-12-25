"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { BrandLogo } from "@/ui/components/BrandLogo";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";

function PartnerSignupStep2Account() {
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
            className="flex w-full flex-col items-start gap-3"
            data-layer-name="Steps"
          >
            <span
              className="text-caption-bold font-caption-bold text-brand-700"
            >
              Thông tin tài khoản
            </span>
            <div
              className="flex w-full items-center gap-2"
            >
              <div
                className="flex h-1.5 grow shrink-0 basis-0 items-start rounded-full bg-brand-600"
              />
              <div
                className="flex h-1.5 grow shrink-0 basis-0 items-start rounded-full bg-neutral-200"
              />
            </div>
            <span
              className="text-caption font-caption text-subtext-color"
            >
              Tiếp theo: Xác thực email
            </span>
          </div>
          <div
            className="flex w-full flex-col items-start gap-1"
          >
            <h1
              className="text-heading-2 font-heading-2 text-default-font"
            >
              Tạo tài khoản quản lý sân
            </h1>
            <span
              className="text-body font-body text-subtext-color"
            >
              Nhập thông tin đăng nhập để quản lý cụm sân của bạn.
            </span>
          </div>
          <div
            className="flex w-full flex-col items-start gap-4"
            data-layer-name="Fields"
          >
            <div
              className="flex w-full flex-col items-start gap-2 rounded-md bg-brand-50 px-3 py-3"
            >
              <span
                className="w-full text-body-bold font-body-bold text-brand-700"
              >
                Chủ sân · Bước 2/3
              </span>
              <p
                className="w-full text-caption font-caption text-subtext-color"
              >
                Thông tin sân đã hoàn tất. Tạo tài khoản quản lý sân để tiếp tục
                xác thực email.
              </p>
              <Button
                className="h-8 w-full flex-none"
                variant="ghost"
                size="small"
                onClick={(e) => { e.stopPropagation(); navigate("/chu-san-ho-so-dang-ky-doi-tac"); }}
              >
                Quay lại thông tin sân
              </Button>
            </div>
            <div
              className="flex w-full flex-col items-start gap-1"
            >
              <span
                className="text-body-bold font-body-bold text-default-font"
              >
                Họ và tên
              </span>
              <div
                className="flex h-11 w-full flex-none items-center rounded-md border border-solid border-neutral-border bg-default-background px-3 shrink"
              >
                <input
                  className="grow shrink-0 basis-0 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
                  placeholder="Nguyễn Văn A"
                  defaultValue=""
                  type="text"
                />
              </div>
            </div>
            <div
              className="flex w-full flex-col items-start gap-4"
            >
              <div
                className="flex flex-col items-start gap-1 w-full"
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
              <div
                className="flex flex-col items-start gap-1 w-full"
              >
                <span
                  className="text-body-bold font-body-bold text-default-font"
                >
                  Số điện thoại
                </span>
                <div
                  className="flex h-11 w-full flex-none items-center rounded-md border border-solid border-neutral-border bg-default-background px-3 shrink"
                >
                  <input
                    className="grow shrink-0 basis-0 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
                    placeholder="09xx xxx xxx"
                    defaultValue=""
                    type="tel"
                  />
                </div>
              </div>
            </div>
            <div
              className="flex w-full flex-col items-start gap-1"
            >
              <span
                className="text-body-bold font-body-bold text-default-font"
              >
                Mật khẩu
              </span>
              <div
                className="flex h-11 w-full flex-none items-center gap-2 rounded-md border border-solid border-neutral-border bg-default-background px-3 shrink"
              >
                <input
                  className="grow shrink-0 basis-0 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
                  placeholder=""
                  defaultValue="sportsync2026"
                  type="password"
                />
                <span
                  className="text-caption-bold font-caption-bold text-brand-700"
                >
                  Hiện
                </span>
              </div>
              <div
                className="flex w-full items-center gap-1 pt-1"
              >
                <div
                  className="flex h-1 grow shrink-0 basis-0 items-start rounded-full bg-warning-500"
                />
                <div
                  className="flex h-1 grow shrink-0 basis-0 items-start rounded-full bg-warning-500"
                />
                <div
                  className="flex h-1 grow shrink-0 basis-0 items-start rounded-full bg-neutral-200"
                />
                <div
                  className="flex h-1 grow shrink-0 basis-0 items-start rounded-full bg-neutral-200"
                />
              </div>
              <span
                className="text-caption font-caption text-warning-800"
              >
                Độ mạnh: Trung bình. Kết hợp chữ hoa, chữ thường, số và ký tự
                đặc biệt để an toàn hơn.
              </span>
            </div>
            <div
              className="flex w-full flex-col items-start gap-1"
            >
              <span
                className="text-body-bold font-body-bold text-default-font"
              >
                Xác nhận mật khẩu
              </span>
              <div
                className="flex h-11 w-full flex-none items-center rounded-md border border-solid border-neutral-border bg-default-background px-3 shrink"
              >
                <input
                  className="grow shrink-0 basis-0 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
                  placeholder="Nhập lại mật khẩu"
                  defaultValue=""
                  type="password"
                />
              </div>
            </div>
            <div
              className="flex w-full items-start gap-2"
            >
              <div
                className="flex h-5 w-5 flex-none items-center justify-center rounded-sm bg-brand-600"
              >
                <svg
                  className="text-caption font-caption text-white"
                  width="1em"
                  height="1em"
                  viewBox="0 0 24 24"
                >
                  <path
                    d="M9.5 16.2 5.3 12l-1.4 1.4L9.5 19 20.1 8.4 18.7 7z"
                    fill="currentColor"
                    fillOpacity="1"
                  />
                </svg>
              </div>
              <span
                className="text-body font-body text-default-font"
              >
                Tôi đồng ý với Điều khoản sử dụng và Chính sách bảo mật của
                SportSync.
              </span>
            </div>
          </div>
          <Button
            className="h-12 w-full flex-none"
            size="large"
            onClick={(e) => { e.stopPropagation(); navigate("/chu-san-xac-thuc-tai-khoan"); }}
          >
            Tạo tài khoản và xác thực email
          </Button>
          <div
            className="flex w-full items-center gap-3"
          >
            <div
              className="flex h-px grow shrink-0 basis-0 items-start bg-neutral-border"
            />
            <span
              className="text-caption font-caption text-subtext-color"
            >
              hoặc
            </span>
            <div
              className="flex h-px grow shrink-0 basis-0 items-start bg-neutral-border"
            />
          </div>
          <Button
            className="h-12 w-full flex-none"
            variant="secondary"
            size="large"
            onClick={(e) => { e.stopPropagation(); navigate("/chu-san-xac-thuc-tai-khoan"); }}
          >
            Tiếp tục với Google
          </Button>
          <div
            className="flex w-full items-center justify-center gap-1"
          >
            <span
              className="text-body font-body text-subtext-color"
            >
              Đã có tài khoản?
            </span>
            <span
              className="text-body-bold font-body-bold text-brand-600 cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/dang-nhap"); }}
            >
              Đăng nhập
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PartnerSignupStep2Account;
