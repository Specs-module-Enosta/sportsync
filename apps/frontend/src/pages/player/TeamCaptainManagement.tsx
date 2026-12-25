"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";
import { Button } from "@/ui/components/Button";

function HostMatchManagement() {
  const navigate = useNavigate();
  return (
    <div
      className="flex w-full flex-col items-start bg-neutral-50 min-h-full font-['Be_Vietnam_Pro']"
    >
      <AppHeader mode="player" />
      <main
        className="flex w-full max-w-[1280px] flex-col items-start gap-5 px-8 pt-7 pb-28 mx-auto mobile:px-4 mobile:py-5"
      >
        <div
          className="flex w-full items-center gap-2 text-sm text-neutral-600"
        >
          <span
            className="font-['Inter'] text-[14px] font-[400] leading-[20px] text-default-font cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/kham-pha-doi"); }}
          >
            Khám phá
          </span>
          <span
            className="font-['Inter'] text-[14px] font-[400] leading-[20px] text-default-font"
          >
            /
          </span>
          <span
            className="font-['Inter'] text-[14px] font-[400] leading-[20px] text-default-font"
          >
            Pickleball
          </span>
        </div>
        <div
          className="w-full items-start gap-6 grid grid-cols-[1fr_380px] mobile:grid-cols-1"
        >
          <section
            className="flex flex-col items-start gap-5"
          >
            <div
              className="flex w-full flex-col items-start gap-5"
            >
              <div
                className="flex w-full items-end overflow-hidden rounded-3xl px-7 py-7 h-64 flex-none relative bg-gradient-to-br from-cyan-950 via-blue-900 to-teal-800 shrink mobile:px-5 mobile:py-5 mobile:shrink mobile:h-48"
              >
                <div
                  className="flex items-start rounded-2xl absolute inset-5 border border-white/25"
                />
                <div
                  className="flex items-start w-px flex-none absolute inset-y-5 left-1/2 bg-white/20 shrink"
                />
                <span
                  className="font-['Be_Vietnam_Pro'] text-[48px] font-[700] leading-[48px] text-white relative mobile:text-[36px] mobile:leading-[40px] mobile:tracking-normal"
                >
                  Pickleball
                </span>
                <span
                  className="font-['Be_Vietnam_Pro'] text-[12px] font-[600] leading-[16px] text-neutral-900 absolute right-5 top-5 rounded-lg bg-white px-3 py-1.5"
                >
                  Còn 2 chỗ
                </span>
              </div>
              <span
                className="font-['Be_Vietnam_Pro'] text-[12px] font-[600] leading-[16px] text-warning-700 self-start rounded-lg bg-warning-100 px-3 py-1.5"
              >
                Bản xem trước · đội mẫu
              </span>
            </div>
            <div
              className="flex w-full flex-col items-start gap-2"
            >
              <h1
                className="w-full font-['Be_Vietnam_Pro'] text-[30px] font-[700] leading-[36px] text-neutral-900 mobile:text-[24px] mobile:leading-[32px] mobile:tracking-normal"
              >
                Pickleball cuối tuần · trình độ mở
              </h1>
              <p
                className="w-full font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] text-neutral-700"
              >
                Chủ Nhật, 20/12 · 08:00–10:00 · Cụm sân Hải Châu, Đà Nẵng
              </p>
              <p
                className="w-full font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] text-neutral-700"
              >
                Mọi trình độ · Đánh đôi · 6/8 người đã đăng ký
              </p>
            </div>
            <div
              className="flex w-full items-center gap-3 rounded-2xl border border-solid border-neutral-200 bg-white px-4 py-4"
            >
              <span
                className="h-11 w-11 flex-none font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[21px] text-brand-700 flex items-center justify-center rounded-full bg-brand-100"
              >
                HL
              </span>
              <div
                className="flex flex-col items-start gap-1"
              >
                <p
                  className="w-full font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[21px] text-neutral-900"
                >
                  Huy Lê · Bạn tạo đội này
                </p>
                <p
                  className="w-full font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] text-neutral-600"
                >
                  Đội trưởng là quyền theo từng đội, không phải role riêng
                </p>
              </div>
            </div>
            <section
              className="flex w-full flex-col items-start gap-3 rounded-2xl border border-solid border-neutral-200 bg-white px-5 py-5"
            >
              <h2
                className="w-full font-['Be_Vietnam_Pro'] text-[18px] font-[600] leading-[28px] text-neutral-900"
              >
                Về buổi chơi
              </h2>
              <p
                className="w-full font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[24px] text-neutral-700"
              >
                Đội giao lưu cộng đồng dành cho người muốn vận động và làm quen
                bạn chơi mới. Chi phí hiển thị là mức dự kiến mỗi người.
              </p>
            </section>
            <section
              className="flex w-full flex-col items-start gap-4 rounded-2xl border border-solid border-neutral-200 bg-white px-5 py-5"
            >
              <div
                className="flex w-full items-center justify-between"
              >
                <h2
                  className="font-['Be_Vietnam_Pro'] text-[18px] font-[600] leading-[28px] text-neutral-900"
                >
                  Người tham gia · 6/8
                </h2>
                <span
                  className="font-['Be_Vietnam_Pro'] text-[14px] font-[500] leading-[20px] text-brand-700"
                >
                  Còn 2 chỗ
                </span>
              </div>
              <div
                className="flex w-full flex-wrap gap-3 items-stretch"
              >
                <span
                  className="font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] text-neutral-800 rounded-full bg-brand-50 px-3 py-2"
                >
                  Minh P.
                </span>
                <span
                  className="font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] text-neutral-800 rounded-full bg-neutral-100 px-3 py-2"
                >
                  Lan N.
                </span>
                <span
                  className="font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] text-neutral-800 rounded-full bg-neutral-100 px-3 py-2"
                >
                  Hải T.
                </span>
                <span
                  className="font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] text-neutral-800 rounded-full bg-neutral-100 px-3 py-2"
                >
                  +3 người
                </span>
              </div>
              <p
                className="w-full font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[16px] text-neutral-600"
              >
                Danh sách người tham gia là dữ liệu mẫu.
              </p>
            </section>
            <section
              className="flex w-full flex-col items-start gap-3 rounded-2xl border border-solid border-neutral-200 bg-white px-5 py-5"
            >
              <h2
                className="w-full font-['Be_Vietnam_Pro'] text-[18px] font-[600] leading-[28px] text-neutral-900"
              >
                Địa điểm
              </h2>
              <p
                className="w-full font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] text-neutral-700"
              >
                Cụm sân Hải Châu · Hải Châu, Đà Nẵng
              </p>
              <div
                className="flex w-full items-center justify-center rounded-xl bg-brand-50 h-28 flex-none text-sm text-neutral-600 shrink"
              >
                <span
                  className="font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] text-neutral-600"
                >
                  Bản đồ minh họa · không phải vị trí trực tiếp
                </span>
              </div>
            </section>
          </section>
          <aside
            className="flex flex-col items-start gap-4"
          >
            <section
              className="flex w-full flex-col items-start gap-4 rounded-2xl border border-solid border-neutral-200 bg-white px-5 py-5"
            >
              <div
                className="flex w-full items-end justify-between"
              >
                <div className="flex items-start">
                  <p
                    className="self-stretch font-['Be_Vietnam_Pro'] text-[30px] font-[700] leading-[36px] text-neutral-900"
                  >
                    90.000đ
                  </p>
                  <p
                    className="self-stretch font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] text-neutral-600"
                  >
                    mỗi người · dự kiến
                  </p>
                </div>
                <span
                  className="font-['Be_Vietnam_Pro'] text-[14px] font-[500] leading-[20px] text-brand-700"
                >
                  8 chỗ
                </span>
              </div>
              <div
                className="flex w-full items-start rounded-full bg-neutral-100 h-2 flex-none shrink"
              >
                <div
                  className="flex h-2 items-start rounded-full bg-brand-600 w-3/4"
                />
              </div>
              <div
                className="flex w-full items-start justify-between text-sm"
              >
                <span
                  className="self-stretch font-['Inter'] text-[14px] font-[400] leading-[20px] text-neutral-600"
                >
                  Đã đăng ký
                </span>
                <span
                  className="self-stretch font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[21px] text-neutral-900"
                >
                  6/8 người
                </span>
              </div>
              <p
                className="w-full font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[20px] text-neutral-700 rounded-xl bg-neutral-50 p-3"
              >
                Chi phí cuối cùng tùy số người tham gia và xác nhận của đội
                trưởng.
              </p>
            </section>
            <div
              className="flex w-full flex-col items-start gap-3 rounded-2xl border border-solid border-neutral-200 bg-white px-5 py-5"
            >
              <p
                className="w-full font-['Be_Vietnam_Pro'] text-[14px] font-[500] leading-[20px] text-neutral-800"
              >
                Chủ Nhật, 20/12 · 08:00–10:00
              </p>
              <div
                className="flex w-full items-start rounded-xl bg-brand-700 px-5 py-3.5 text-center text-sm font-semibold text-white cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/danh-sach-cho-rut-lui"); }}
              >
                <span
                  className="self-stretch font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[20px] text-white text-center"
                >
                  Quản lý đội của bạn
                </span>
              </div>
              <p
                className="w-full font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[20px] text-neutral-600"
              >
                Bản xem trước: thao tác quản lý và thanh toán chưa kết nối dịch
                vụ thật.
              </p>
            </div>
            <div
              className="flex w-full flex-col items-start gap-2 rounded-2xl bg-neutral-950 px-5 py-5"
            >
              <p
                className="grow shrink-0 basis-0 font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[21px] text-accent-300"
              >
                Quyền quản lý của bạn
              </p>
              <p
                className="grow shrink-0 basis-0 font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[24px] text-neutral-200 mt-2"
              >
                Bạn có thể theo dõi thành viên và trạng thái đội này. Bạn vẫn có
                thể tham gia đội do người khác tạo.
              </p>
            </div>
            <section
              className="flex w-full flex-col items-start gap-3 rounded-lg border border-solid border-neutral-border bg-white px-5 py-5"
            >
              <h2
                className="w-full text-heading-3 font-heading-3 text-default-font"
              >
                Thao tác quản lý
              </h2>
              <Button
                className="h-10 w-full flex-none"
                variant="secondary"
                onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/danh-sach-cho-rut-lui"); }}
              >
                Danh sách chờ và rút lui
              </Button>
              <Button
                className="h-10 w-full flex-none"
                variant="secondary"
                onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/ma-qr-diem-danh"); }}
              >
                Mã QR điểm danh
              </Button>
              <Button
                className="h-10 w-full flex-none"
                variant="secondary"
                onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/dang-tim-nguoi-gap-sos"); }}
              >
                Tìm người gấp SOS
              </Button>
              <Button
                className="h-10 w-full flex-none"
                variant="secondary"
                onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/trang-thai-hoan-tien"); }}
              >
                Theo dõi hoàn tiền
              </Button>
              <Button
                className="h-10 w-full flex-none"
                variant="ghost"
                onClick={(e) => { e.stopPropagation(); navigate("/trang-thai/huy-keo"); }}
              >
                Hủy đội
              </Button>
            </section>
          </aside>
        </div>
      </main>
      <nav
        className="w-full items-start border-t border-solid border-neutral-200 bg-white px-2 py-2 hidden grid-cols-5 mobile:grid"
      >
        <span
          className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[16px] text-neutral-600 text-center cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/kham-pha-doi"); }}
        >
          Khám phá
        </span>
        <span
          className="font-['Be_Vietnam_Pro'] text-[12px] font-[600] leading-[16px] text-brand-700 text-center cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/doi-cua-toi"); }}
        >
          Đội của tôi
        </span>
        <span
          className="font-['Be_Vietnam_Pro'] text-[12px] font-[600] leading-[16px] text-neutral-900 text-center cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/tao-doi-1-thong-tin-doi"); }}
        >
          Tạo đội
        </span>
        <span
          className="font-['Be_Vietnam_Pro'] text-[12px] font-[400] leading-[16px] text-neutral-600 text-center cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/nguoi-choi/trung-tam-thong-bao"); }}
        >
          Thông báo
        </span>
      </nav>
    </div>
  );
}

export default HostMatchManagement;
