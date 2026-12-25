"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { BrandLogo } from "@/ui/components/BrandLogo";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";

function PartnerApplicationForm() {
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
          className="flex w-full max-w-[480px] flex-col items-start gap-5"
          data-layer-name="Partner application"
        >
          <h1
            className="text-heading-2 font-heading-2 text-default-font"
          >
            Hồ sơ cụm sân
          </h1>
          <p
            className="text-body font-body text-subtext-color"
          >
            Bước 1/3 · Nhập thông tin sân tại Đà Nẵng. Tiếp theo, tạo tài khoản
            rồi xác thực email để gửi hồ sơ xét duyệt.
          </p>
          <div
            className="flex w-full flex-col items-start gap-2"
          >
            <span
              className="w-full text-body-bold font-body-bold text-default-font"
            >
              Tên cụm sân *
            </span>
            <input
              className="w-full min-w-[0px] rounded-md border border-solid border-neutral-border bg-white px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
              placeholder="Tên cụm sân của bạn"
              defaultValue=""
              type="text"
            />
          </div>
          <div
            className="flex w-full flex-col items-start gap-2"
          >
            <span
              className="w-full text-body-bold font-body-bold text-default-font"
            >
              Địa chỉ tại Đà Nẵng *
            </span>
            <input
              className="w-full min-w-[0px] rounded-md border border-solid border-neutral-border bg-white px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
              placeholder="Số nhà, đường, phường / xã"
              defaultValue=""
              type="text"
            />
          </div>
          <div
            className="flex w-full flex-col items-start gap-2"
          >
            <span
              className="w-full text-body-bold font-body-bold text-default-font"
            >
              Người đại diện và số liên hệ *
            </span>
            <input
              className="w-full min-w-[0px] rounded-md border border-solid border-neutral-border bg-white px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
              placeholder="Họ tên · Số điện thoại"
              defaultValue=""
              type="text"
            />
          </div>
          <div
            className="flex w-full flex-col items-start gap-2"
          >
            <span
              className="w-full text-body-bold font-body-bold text-default-font"
            >
              Môn thể thao và số sân *
            </span>
            <input
              className="w-full min-w-[0px] rounded-md border border-solid border-neutral-border bg-white px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
              placeholder="Bóng đá / Cầu lông / Pickleball · Số sân"
              defaultValue=""
              type="text"
            />
          </div>
          <div
            className="flex w-full flex-col items-start gap-2"
          >
            <span
              className="w-full text-body-bold font-body-bold text-default-font"
            >
              Tài liệu xác minh *
            </span>
            <p
              className="w-full text-caption font-caption text-subtext-color"
            >
              Cung cấp liên kết ảnh sân và giấy tờ chứng minh quyền sở hữu hoặc
              khai thác. Chỉ bộ phận duyệt hồ sơ được truy cập.
            </p>
            <input
              className="w-full min-w-[0px] rounded-md border border-solid border-neutral-border px-3 py-3 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
              placeholder="Liên kết thư mục tài liệu của bạn"
              defaultValue=""
              type="url"
            />
          </div>
          <div
            className="flex w-full flex-col items-start gap-3"
          >
            <p
              className="text-caption font-caption text-subtext-color"
            >
              Thông tin sân chỉ được gửi xét duyệt sau khi bạn hoàn tất tài
              khoản và xác thực email. Sân chưa thể nhận đặt trước khi phê
              duyệt.
            </p>
            <Button
              className="h-12 w-full flex-none"
              size="large"
              onClick={(e) => { e.stopPropagation(); navigate("/chu-san-buoc-2-thong-tin-tai-khoan"); }}
            >
              Tiếp tục: Tạo tài khoản
            </Button>
            <Button
              className="h-10 w-full flex-none"
              variant="ghost"
              onClick={(e) => { e.stopPropagation(); navigate("/dang-ky"); }}
            >
              Về trang đăng ký
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default PartnerApplicationForm;
