"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { BrandLogo } from "@/ui/components/BrandLogo";
import { Avatar } from "@/ui/components/Avatar";
import { Badge } from "@/ui/components/Badge";
import { Button } from "@/ui/components/Button";

function SignUpProfileSetup() {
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
          className="flex w-full max-w-[480px] flex-col items-start gap-6"
          data-layer-name="Form"
        >
          <div
            className="flex w-full flex-col items-start gap-3"
            data-layer-name="Steps"
          >
            <span
              className="text-caption-bold font-caption-bold text-brand-700"
            >
              Bước 2/2 · Thiết lập hồ sơ
            </span>
            <div
              className="flex w-full items-center gap-2"
            >
              <div
                className="flex h-1.5 grow shrink-0 basis-0 items-start rounded-full bg-brand-600"
              />
              <div
                className="flex h-1.5 grow shrink-0 basis-0 items-start rounded-full bg-brand-600"
              />
            </div>
          </div>
          <div
            className="flex w-full flex-col items-start gap-1"
          >
            <h1
              className="text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2"
            >
              Thiết lập hồ sơ
            </h1>
            <span
              className="text-body font-body text-subtext-color"
            >
              Chọn môn yêu thích và trình độ để SportSync gợi ý đội phù hợp với
              bạn.
            </span>
          </div>
          <div
            className="flex w-full items-center gap-4"
            data-layer-name="Avatar"
          >
            <Avatar
              size="large"
              image="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80&auto=format&fit=crop"
            />
            <div
              className="flex flex-col items-start gap-2"
            >
              <span
                className="text-body-bold font-body-bold text-default-font"
              >
                Ảnh đại diện
              </span>
              <Button
                variant="secondary"
                size="small"
                onClick={() => {}}
              >
                Tải ảnh lên
              </Button>
            </div>
          </div>
          <div
            className="flex w-full flex-col items-start gap-1"
            data-layer-name="Area"
          >
            <span
              className="text-body-bold font-body-bold text-default-font"
            >
              Khu vực thường chơi
            </span>
            <div
              className="flex h-11 w-full flex-none items-center justify-between rounded-md border border-solid border-neutral-border bg-default-background px-3 shrink"
            >
              <span
                className="text-body font-body text-default-font"
              >
                Hải Châu, Đà Nẵng
              </span>
              <svg
                className="text-body font-body text-subtext-color"
                width="1em"
                height="1em"
                viewBox="0 0 24 24"
              >
                <path
                  d="m12 15.4-6-6L7.4 8l4.6 4.6L16.6 8 18 9.4z"
                  fill="currentColor"
                  fillOpacity="1"
                />
              </svg>
            </div>
          </div>
          <div
            className="flex w-full flex-col items-start gap-2"
            data-layer-name="Sports"
          >
            <span
              className="text-body-bold font-body-bold text-default-font"
            >
              Môn yêu thích
            </span>
            <div
              className="flex w-full gap-2 items-stretch"
            >
              <div
                className="flex grow shrink-0 basis-0 flex-col items-center gap-2 self-stretch rounded-md border-2 border-solid border-badminton-600 bg-badminton-50 px-2 py-3"
              >
                <img
                  className="h-12 w-12 flex-none rounded-full object-cover"
                  src="https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=200&q=80&auto=format&fit=crop"
                />
                <span
                  className="text-body-bold font-body-bold text-badminton-700"
                >
                  Cầu lông
                </span>
              </div>
              <div
                className="flex grow shrink-0 basis-0 flex-col items-center gap-2 self-stretch rounded-md border-2 border-solid border-pickleball-600 bg-pickleball-50 px-2 py-3"
              >
                <img
                  className="h-12 w-12 flex-none rounded-full object-cover"
                  src="https://images.unsplash.com/photo-1693142518820-78d7a05f1546?w=200&q=80&auto=format&fit=crop"
                />
                <span
                  className="text-body-bold font-body-bold text-pickleball-700"
                >
                  Pickleball
                </span>
              </div>
              <div
                className="flex grow shrink-0 basis-0 flex-col items-center gap-2 self-stretch rounded-md border border-solid border-neutral-border bg-default-background px-2 py-3"
              >
                <img
                  className="h-12 w-12 flex-none rounded-full object-cover"
                  src="https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=200&q=80&auto=format&fit=crop"
                />
                <span
                  className="text-body font-body text-default-font"
                >
                  Bóng đá
                </span>
              </div>
            </div>
          </div>
          <div
            className="flex w-full flex-col items-start gap-4 rounded-md border border-solid border-neutral-border bg-neutral-50 px-4 py-4"
            data-layer-name="Levels"
          >
            <span
              className="text-body-bold font-body-bold text-default-font"
            >
              Trình độ tự đánh giá
            </span>
            <div
              className="flex w-full flex-col items-start gap-2"
            >
              <span
                className="text-caption-bold font-caption-bold text-badminton-700"
              >
                Cầu lông
              </span>
              <div
                className="flex w-full flex-wrap items-center gap-2"
              >
                <div
                  className="flex h-8 items-center rounded-sm border border-solid border-neutral-border bg-default-background px-3"
                >
                  <span
                    className="text-caption-bold font-caption-bold text-default-font"
                  >
                    Mới chơi
                  </span>
                </div>
                <div
                  className="flex h-8 items-center rounded-sm bg-neutral-900 px-3"
                >
                  <span
                    className="text-caption-bold font-caption-bold text-white"
                  >
                    Trung bình
                  </span>
                </div>
                <div
                  className="flex h-8 items-center rounded-sm border border-solid border-neutral-border bg-default-background px-3"
                >
                  <span
                    className="text-caption-bold font-caption-bold text-default-font"
                  >
                    Khá
                  </span>
                </div>
                <div
                  className="flex h-8 items-center rounded-sm border border-solid border-neutral-border bg-default-background px-3"
                >
                  <span
                    className="text-caption-bold font-caption-bold text-default-font"
                  >
                    Giỏi
                  </span>
                </div>
              </div>
            </div>
            <div
              className="flex w-full flex-col items-start gap-2"
            >
              <span
                className="text-caption-bold font-caption-bold text-pickleball-700"
              >
                Pickleball
              </span>
              <div
                className="flex w-full flex-wrap items-center gap-2"
              >
                <div
                  className="flex h-8 items-center rounded-sm bg-neutral-900 px-3"
                >
                  <span
                    className="text-caption-bold font-caption-bold text-white"
                  >
                    Mới chơi
                  </span>
                </div>
                <div
                  className="flex h-8 items-center rounded-sm border border-solid border-neutral-border bg-default-background px-3"
                >
                  <span
                    className="text-caption-bold font-caption-bold text-default-font"
                  >
                    Trung bình
                  </span>
                </div>
                <div
                  className="flex h-8 items-center rounded-sm border border-solid border-neutral-border bg-default-background px-3"
                >
                  <span
                    className="text-caption-bold font-caption-bold text-default-font"
                  >
                    Khá
                  </span>
                </div>
                <div
                  className="flex h-8 items-center rounded-sm border border-solid border-neutral-border bg-default-background px-3"
                >
                  <span
                    className="text-caption-bold font-caption-bold text-default-font"
                  >
                    Giỏi
                  </span>
                </div>
              </div>
            </div>
            <span
              className="text-caption font-caption text-subtext-color"
            >
              Bạn có thể cập nhật trình độ sau trong hồ sơ.
            </span>
          </div>
          <div
            className="flex w-full items-center gap-3 mobile:flex-col-reverse mobile:items-stretch"
          >
            <Button
              variant="secondary"
              size="large"
              onClick={(e) => { e.stopPropagation(); navigate("/dang-ky"); }}
            >
              Quay lại
            </Button>
            <Button
              className="h-12 grow shrink-0 basis-0"
              size="large"
              onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/tong-quan"); }}
            >
              Hoàn tất
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SignUpProfileSetup;
