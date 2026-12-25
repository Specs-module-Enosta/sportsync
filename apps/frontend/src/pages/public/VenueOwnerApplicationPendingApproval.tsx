"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { BrandLogo } from "@/ui/components/BrandLogo";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";

function PartnerApplicationPending() {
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
          className="flex w-full max-w-[420px] flex-col items-start gap-5"
        >
          <h1
            className="text-heading-2 font-heading-2 text-default-font"
          >
            Hồ sơ đang chờ duyệt
          </h1>
          <p
            className="text-body font-body text-subtext-color"
          >
            SportSync đã tiếp nhận hồ sơ đăng ký đối tác. Kết quả hoặc yêu cầu
            bổ sung sẽ được gửi qua email đã đăng ký.
          </p>
          <p
            className="text-body font-body text-default-font"
          >
            Cụm sân chưa được công khai và chưa thể nhận lượt đặt cho đến khi hồ
            sơ được phê duyệt.
          </p>
          <Button
            className="h-10 w-full flex-none"
            onClick={(e) => { e.stopPropagation(); navigate("/chu-san-ho-so-dang-ky-doi-tac"); }}
          >
            Xem lại hồ sơ
          </Button>
          <Button
            className="h-10 w-full flex-none"
            variant="secondary"
            onClick={(e) => { e.stopPropagation(); navigate("/"); }}
          >
            Về trang chủ
          </Button>
        </div>
      </div>
    </div>
  );
}

export default PartnerApplicationPending;
