"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Button } from "@/ui/components/Button";

function ExploreMatchesEmptyState() {
  const navigate = useNavigate();
  return (
    <div
      className="flex h-full w-full flex-col items-start bg-page-background"
    >
      <AppHeader mode="player" />
      <section
        className="flex w-full flex-col items-start gap-5 border-b border-solid border-neutral-border bg-default-background px-12 pt-10 pb-6 mobile:px-4 mobile:pt-6"
        data-layer-name="Page Header"
      >
        <div
          className="flex w-full items-end justify-between gap-4 mobile:flex-col mobile:items-start"
        >
          <div
            className="flex flex-col items-start gap-1"
          >
            <h1
              className="text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2"
            >
              Khám phá đội
            </h1>
            <span
              className="text-body font-body text-subtext-color"
            >
              Chỉ hiển thị đội có địa điểm Đà Nẵng đã được xác minh
            </span>
          </div>
          <div
            className="flex items-center gap-2 rounded-lg border border-solid border-neutral-border bg-default-background px-4 py-2.5 w-full max-w-[520px] focus-within:border-brand-600 mobile:max-w-none"
          >
            <svg
              className="text-heading-3 font-heading-3 text-subtext-color"
              width="1em"
              height="1em"
              viewBox="0 0 24 24"
            >
              <path
                d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14"
                fill="currentColor"
                fillOpacity="1"
              />
            </svg>
            <input
              className="grow shrink-0 basis-0 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
              placeholder="Tìm theo tên đội, sân hoặc khu vực"
              defaultValue=""
              type="text"
            />
          </div>
        </div>
        <div
          className="flex w-full items-center gap-2 overflow-x-auto"
          data-layer-name="Sport Tabs"
        >
          <div
            className="flex h-9 items-center rounded-md bg-neutral-900 px-4 flex-none"
          >
            <span
              className="text-caption-bold font-caption-bold text-white"
            >
              Tất cả môn
            </span>
          </div>
          <div
            className="flex h-9 items-center rounded-md border border-solid border-neutral-border px-4 flex-none hover:bg-neutral-50"
          >
            <span
              className="text-caption-bold font-caption-bold text-badminton-700"
            >
              Cầu lông
            </span>
          </div>
          <div
            className="flex h-9 items-center rounded-md border border-solid border-neutral-border px-4 flex-none hover:bg-neutral-50"
          >
            <span
              className="text-caption-bold font-caption-bold text-pickleball-700"
            >
              Pickleball
            </span>
          </div>
          <div
            className="flex h-9 items-center rounded-md border border-solid border-neutral-border px-4 flex-none hover:bg-neutral-50"
          >
            <span
              className="text-caption-bold font-caption-bold text-football-700"
            >
              Bóng đá
            </span>
          </div>
        </div>
      </section>
      <div
        className="flex w-full items-start gap-8 px-12 py-8 mobile:flex-col mobile:gap-4 mobile:px-4 mobile:py-4"
        data-layer-name="Body"
      >
        <aside
          className="flex w-72 flex-none flex-col items-start gap-6 rounded-xl border border-solid border-neutral-border bg-default-background px-5 py-5 mobile:hidden"
          data-layer-name="Filters"
        >
          <div
            className="flex w-full items-center justify-between"
          >
            <span
              className="text-heading-3 font-heading-3 text-default-font"
            >
              Bộ lọc
            </span>
            <span
              className="text-caption-bold font-caption-bold text-brand-700 hover:text-brand-800 cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/kham-pha-doi"); }}
            >
              Xóa tất cả
            </span>
          </div>
          <div
            className="flex w-full flex-col items-start gap-2"
          >
            <span
              className="text-caption-bold font-caption-bold text-default-font"
            >
              Khu vực
            </span>
            <div
              className="flex w-full items-center justify-between rounded-md border border-solid border-neutral-border px-3 py-2"
            >
              <span
                className="text-body font-body text-default-font"
              >
                Tất cả khu vực
              </span>
              <span
                className="text-caption font-caption text-subtext-color"
              >
                Chọn
              </span>
            </div>
          </div>
          <div
            className="flex w-full flex-col items-start gap-2"
          >
            <span
              className="text-caption-bold font-caption-bold text-default-font"
            >
              Ngày
            </span>
            <div
              className="flex w-full flex-wrap items-center gap-2"
            >
              <div
                className="flex h-8 items-center rounded-sm border border-solid border-neutral-border px-3"
              >
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  Mọi ngày
                </span>
              </div>
              <div
                className="flex h-8 items-center rounded-sm border border-solid border-neutral-border px-3"
              >
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  T6
                </span>
              </div>
              <div
                className="flex h-8 items-center rounded-sm border border-solid border-neutral-border px-3"
              >
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  CN
                </span>
              </div>
              <div
                className="flex h-8 items-center rounded-sm border border-solid border-neutral-border px-3"
              >
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  T2
                </span>
              </div>
            </div>
          </div>
          <div
            className="flex w-full flex-col items-start gap-2"
          >
            <span
              className="text-caption-bold font-caption-bold text-default-font"
            >
              Trình độ
            </span>
            <div
              className="flex w-full flex-wrap items-center gap-2"
            >
              <div
                className="flex h-8 items-center rounded-sm border border-solid border-neutral-border px-3"
              >
                <span
                  className="text-caption-bold font-caption-bold text-default-font"
                >
                  Mới chơi
                </span>
              </div>
              <div
                className="flex h-8 items-center rounded-sm border border-solid border-brand-600 bg-brand-50 px-3"
              >
                <span
                  className="text-caption-bold font-caption-bold text-brand-700"
                >
                  Trung bình
                </span>
              </div>
              <div
                className="flex h-8 items-center rounded-sm border border-solid border-brand-600 bg-brand-50 px-3"
              >
                <span
                  className="text-caption-bold font-caption-bold text-brand-700"
                >
                  Khá
                </span>
              </div>
              <div
                className="flex h-8 items-center rounded-sm border border-solid border-neutral-border px-3"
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
            <div
              className="flex w-full flex-col items-start gap-2"
            >
              <span
                className="text-caption-bold font-caption-bold text-default-font"
              >
                Chi phí tối đa
              </span>
              <div
                className="flex w-full flex-wrap items-center gap-2"
              >
                <div
                  className="flex h-8 items-center rounded-sm bg-brand-600 px-3"
                >
                  <span
                    className="text-caption-bold font-caption-bold text-white"
                  >
                    Mọi mức giá
                  </span>
                </div>
                <div
                  className="flex h-8 items-center rounded-sm border border-solid border-neutral-border px-3"
                >
                  <span
                    className="text-caption-bold font-caption-bold text-default-font"
                  >
                    80.000đ
                  </span>
                </div>
                <div
                  className="flex h-8 items-center rounded-sm border border-solid border-neutral-border px-3"
                >
                  <span
                    className="text-caption-bold font-caption-bold text-default-font"
                  >
                    100.000đ
                  </span>
                </div>
                <div
                  className="flex h-8 items-center rounded-sm border border-solid border-neutral-border px-3"
                >
                  <span
                    className="text-caption-bold font-caption-bold text-default-font"
                  >
                    150.000đ
                  </span>
                </div>
              </div>
            </div>
            <div
              className="flex w-full items-start rounded-full bg-neutral-100 h-1.5 flex-none relative shrink"
            >
              <div
                className="flex items-start rounded-full bg-brand-600 h-full w-3/5"
              />
              <div
                className="flex h-4 items-start rounded-full border-2 border-solid border-brand-600 bg-white shadow-sm w-4 flex-none absolute -top-[5px] left-[56%] shrink"
              />
            </div>
            <div
              className="flex w-full items-center justify-between"
            >
              <span
                className="text-caption font-caption text-subtext-color"
              >
                0đ
              </span>
              <span
                className="text-caption font-caption text-subtext-color"
              >
                150.000đ
              </span>
            </div>
          </div>
          <div
            className="flex w-full flex-col items-start gap-2"
          >
            <span
              className="text-caption-bold font-caption-bold text-default-font"
            >
              Slot còn trống
            </span>
            <div
              className="w-full gap-2 grid grid-cols-3 items-stretch"
            >
              <div
                className="flex h-8 items-center justify-center rounded-sm border border-solid border-brand-600 bg-brand-50"
              >
                <span
                  className="text-caption-bold font-caption-bold text-brand-700"
                >
                  1+
                </span>
              </div>
              <div
                className="flex h-8 items-center justify-center rounded-sm border border-solid border-neutral-border"
              >
                <span
                  className="text-caption-bold font-caption-bold text-default-font"
                >
                  2+
                </span>
              </div>
              <div
                className="flex h-8 items-center justify-center rounded-sm border border-solid border-neutral-border"
              >
                <span
                  className="text-caption-bold font-caption-bold text-default-font"
                >
                  4+
                </span>
              </div>
            </div>
            <div
              className="flex items-center gap-2 pt-1"
            >
              <div
                className="flex h-4 w-4 flex-none items-start rounded-sm border border-solid border-neutral-300 bg-white"
              />
              <span
                className="text-caption font-caption text-default-font"
              >
                Hiện cả đội đã hết slot (vào danh sách chờ)
              </span>
            </div>
          </div>
          <Button
            className="h-10 w-full flex-none"
            onClick={(e) => { e.stopPropagation(); navigate("/kham-pha-doi"); }}
          >
            Áp dụng bộ lọc
          </Button>
        </aside>
        <div
          className="flex min-w-[0px] grow shrink-0 basis-0 flex-col items-start gap-5"
          data-layer-name="Results"
        >
          <div
            className="flex w-full items-center justify-between gap-3 mobile:items-start mobile:flex-col-reverse"
          >
            <span
              className="text-body-bold font-body-bold text-default-font"
            >
              Chưa có đội đủ điều kiện
            </span>
            <div
              className="flex items-center gap-2 mobile:w-full"
            >
              <div
                className="hidden h-10 items-center justify-center gap-2 rounded-md border border-solid border-neutral-border bg-default-background px-3 whitespace-nowrap mobile:flex mobile:grow mobile:shrink-0 mobile:basis-0"
              >
                <span
                  className="text-caption-bold font-caption-bold text-default-font"
                >
                  Bộ lọc · 4
                </span>
              </div>
              <div
                className="flex h-10 items-center justify-center gap-2 rounded-md border border-solid border-neutral-border bg-default-background px-3 whitespace-nowrap mobile:grow mobile:shrink-0 mobile:basis-0"
              >
                <span
                  className="text-caption font-caption text-subtext-color mobile:hidden"
                >
                  Sắp xếp:
                </span>
                <span
                  className="text-caption-bold font-caption-bold text-default-font"
                >
                  Sắp diễn ra
                </span>
                <svg
                  className="text-body font-body text-subtext-color"
                  width="1em"
                  height="1em"
                  viewBox="0 0 24 24"
                >
                  <path
                    d="m7 10 5 5 5-5z"
                    fill="currentColor"
                    fillOpacity="1"
                  />
                </svg>
              </div>
            </div>
          </div>
          <section
            className="flex w-full flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-neutral-border bg-default-background px-8 py-16 text-center mobile:px-5"
            data-layer-name="Empty state"
          >
            <div
              className="flex w-14 items-center justify-center rounded-full bg-neutral-100 h-14 flex-none shrink"
            >
              <span
                className="text-heading-2 font-heading-2 text-subtext-color"
              >
                ?
              </span>
            </div>
            <h2
              className="text-heading-3 font-heading-3 text-default-font"
            >
              Chưa có đội phù hợp
            </h2>
            <p
              className="max-w-[512px] text-body font-body text-subtext-color"
            >
              Khi có đội tại Đà Nẵng với địa điểm đã xác minh, đội sẽ xuất hiện
              ở đây. Bạn có thể xóa bộ lọc hoặc tạo đội mới.
            </p>
            <Button
              variant="primary"
              onClick={(e) => { e.stopPropagation(); navigate("/tao-doi-1-thong-tin-doi"); }}
            >
              Tạo đội mới
            </Button>
          </section>
        </div>
      </div>
    </div>
  );
}

export default ExploreMatchesEmptyState;
