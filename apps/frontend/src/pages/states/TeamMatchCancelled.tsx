"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { Avatar } from "@/ui/components/Avatar";
import { Button } from "@/ui/components/Button";

function MatchCancelledState() {
  const navigate = useNavigate();
  return (
    <div
      className="flex w-full flex-col items-start bg-default-background"
    >
      <div
        className="flex w-full flex-col items-start gap-5 px-6 py-6"
        data-layer-name="Dialog"
      >
        <div className="flex w-full items-start gap-3">
          <div
            className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-error-50"
          >
            <svg
              className="text-heading-3 font-heading-3 text-error-600"
              width="1em"
              height="1em"
              viewBox="0 0 24 24"
            >
              <path
                d="M1 21h22L12 2zm12-3h-2v-2h2zm0-4h-2v-4h2z"
                fill="currentColor"
                fillOpacity="1"
              />
            </svg>
          </div>
          <div
            className="flex grow shrink-0 basis-0 flex-col items-start gap-1"
          >
            <span
              className="text-heading-2 font-heading-2 text-default-font"
            >
              Hủy đội này?
            </span>
            <span
              className="text-body font-body text-subtext-color"
            >
              Cầu lông đôi tối thứ Sáu · T6, 19/12 · 19:00. Tất cả thành viên sẽ
              được thông báo.
            </span>
          </div>
          <div
            className="flex h-8 w-8 flex-none items-center justify-center rounded-md hover:bg-neutral-100 cursor-pointer"
            data-layer-name="Close" onClick={(e) => { e.stopPropagation(); navigate(-1); }}
          >
            <svg
              className="text-heading-3 font-heading-3 text-subtext-color"
              width="1em"
              height="1em"
              viewBox="0 0 24 24"
            >
              <path
                d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"
                fill="currentColor"
                fillOpacity="1"
              />
            </svg>
          </div>
        </div>
        <div
          className="flex w-full flex-col items-start gap-2"
        >
          <span
            className="text-caption-bold font-caption-bold text-default-font"
          >
            Lý do hủy
          </span>
          <div
            className="flex w-full items-center gap-3 rounded-md border-2 border-solid border-brand-600 bg-brand-50 px-3 py-2.5"
          >
            <div
              className="flex h-4 w-4 flex-none items-center justify-center rounded-full border-2 border-solid border-brand-600 bg-white"
            >
              <div
                className="flex h-2 items-start rounded-full bg-brand-600 w-2 flex-none shrink"
              />
            </div>
            <span
              className="text-body font-body text-default-font"
            >
              Không đủ người tham gia
            </span>
          </div>
          <div
            className="flex w-full items-center gap-3 rounded-md border border-solid border-neutral-border px-3 py-2.5"
          >
            <div
              className="flex h-4 w-4 flex-none items-start rounded-full border-2 border-solid border-neutral-300 bg-white"
            />
            <span
              className="text-body font-body text-default-font"
            >
              Sân không còn khả dụng
            </span>
          </div>
          <div
            className="flex w-full items-center gap-3 rounded-md border border-solid border-neutral-border px-3 py-2.5"
          >
            <div
              className="flex h-4 w-4 flex-none items-start rounded-full border-2 border-solid border-neutral-300 bg-white"
            />
            <span
              className="text-body font-body text-default-font"
            >
              Thời tiết hoặc lý do bất khả kháng
            </span>
          </div>
          <div
            className="flex w-full items-center gap-3 rounded-md border border-solid border-neutral-border px-3 py-2.5"
          >
            <div
              className="flex h-4 w-4 flex-none items-start rounded-full border-2 border-solid border-neutral-300 bg-white"
            />
            <span
              className="text-body font-body text-default-font"
            >
              Lý do khác
            </span>
          </div>
          <textarea
            className="h-20 w-full flex-none rounded-md border border-solid border-neutral-border px-3 py-2 text-body font-body text-default-font outline-none placeholder:text-[#a3a3a3]"
            placeholder="Lời nhắn gửi thành viên (không bắt buộc)"
            defaultValue=""
          />
        </div>
        <div
          className="flex w-full flex-col items-start gap-2"
          data-layer-name="Affected Members"
        >
          <span
            className="text-caption-bold font-caption-bold text-default-font"
          >
            Thành viên bị ảnh hưởng · 4
          </span>
          <div
            className="flex w-full flex-col items-start rounded-lg border border-solid border-neutral-border"
          >
            <div
              className="flex w-full items-center gap-3 border-b border-solid border-neutral-border px-3 py-2.5"
            >
              <Avatar
                size="small"
                image="https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=200&q=80&auto=format&fit=crop"
              />
              <div
                className="flex grow shrink-0 basis-0 flex-col items-start"
              >
                <span
                  className="text-body font-body text-default-font"
                >
                  Minh Trần (bạn)
                </span>
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  Đã thanh toán 100.000đ
                </span>
              </div>
              <span
                className="text-caption-bold font-caption-bold text-warning-700"
              >
                Hoàn 100.000đ · chờ đối tác xác nhận
              </span>
            </div>
            <div
              className="flex w-full items-center gap-3 border-b border-solid border-neutral-border px-3 py-2.5"
            >
              <Avatar
                size="small"
                image="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80&auto=format&fit=crop"
              />
              <div
                className="flex grow shrink-0 basis-0 flex-col items-start"
              >
                <span
                  className="text-body font-body text-default-font"
                >
                  Thu Hà
                </span>
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  Đã thanh toán 100.000đ
                </span>
              </div>
              <span
                className="text-caption-bold font-caption-bold text-warning-700"
              >
                Hoàn 100.000đ · chờ đối tác xác nhận
              </span>
            </div>
            <div
              className="flex w-full items-center gap-3 border-b border-solid border-neutral-border px-3 py-2.5"
            >
              <Avatar
                size="small"
                image="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80&auto=format&fit=crop"
              />
              <div
                className="flex grow shrink-0 basis-0 flex-col items-start"
              >
                <span
                  className="text-body font-body text-default-font"
                >
                  Đức Lê
                </span>
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  Chưa thanh toán
                </span>
              </div>
              <span
                className="text-caption-bold font-caption-bold text-subtext-color"
              >
                Không phát sinh
              </span>
            </div>
            <div
              className="flex w-full items-center gap-3 px-3 py-2.5"
            >
              <Avatar
                size="small"
                image="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&q=80&auto=format&fit=crop"
              />
              <div
                className="flex grow shrink-0 basis-0 flex-col items-start"
              >
                <span
                  className="text-body font-body text-default-font"
                >
                  Quang Huy
                </span>
                <span
                  className="text-caption font-caption text-subtext-color"
                >
                  Chưa thanh toán
                </span>
              </div>
              <span
                className="text-caption-bold font-caption-bold text-subtext-color"
              >
                Không phát sinh
              </span>
            </div>
          </div>
        </div>
        <div
          className="flex w-full flex-col items-start gap-2 rounded-lg bg-warning-50 px-4 py-3"
        >
          <div
            className="flex w-full items-center justify-between"
          >
            <span
              className="text-body-bold font-body-bold text-warning-800"
            >
              Tổng dự kiến hoàn
            </span>
            <span
              className="text-heading-3 font-heading-3 text-warning-800"
            >
              200.000đ
            </span>
          </div>
          <span
            className="text-caption font-caption text-warning-800"
          >
            Số tiền hoàn tuân theo chính sách của đội và chỉ được xác định là
            hoàn tất sau khi đối tác thanh toán xác nhận.
          </span>
        </div>
        <div className="flex items-start gap-2">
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
                d="M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"
                fill="currentColor"
                fillOpacity="1"
              />
            </svg>
          </div>
          <span
            className="text-caption font-caption text-default-font"
          >
            Tôi hiểu hủy đội không thể hoàn tác và mọi thành viên sẽ nhận thông
            báo.
          </span>
        </div>
        <div
          className="flex w-full flex-col gap-2 border-t border-solid border-neutral-border pt-4 items-stretch"
        >
          <Button
            className="h-10 w-full flex-none border-error-600 bg-error-600 hover:border-error-700 hover:bg-error-700"
            onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/trang-thai-hoan-tien"); }}
          >
            Xác nhận hủy đội
          </Button>
          <Button
            className="h-10 w-full flex-none"
            variant="secondary"
            onClick={(e) => { e.stopPropagation(); navigate(-1); }}
          >
            Giữ đội
          </Button>
        </div>
      </div>
    </div>
  );
}

export default MatchCancelledState;
