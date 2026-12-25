"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import { AppHeader } from "@/ui/components/AppHeader";

function GuestExploreTeams() {
  const navigate = useNavigate();
  return (
    <div
      className="flex w-full flex-col items-start bg-[#f7f9fc] min-h-full font-['Inter']"
    >
      <AppHeader mode="guest" />
      <main
        className="flex w-full flex-col items-start gap-14 px-10 py-9 mobile:gap-9 mobile:px-4 mobile:py-5"
      >
        <section
          className="flex min-h-[400px] w-full flex-col items-start justify-center overflow-hidden rounded-[32px] bg-[#0b1120] px-14 py-12 relative mobile:min-h-[360px] mobile:flex-none mobile:px-6 mobile:py-8"
        >
          <div
            className="flex h-[430px] w-[430px] flex-none items-start rounded-full border border-solid border-[#19c5d94d] absolute -right-12 -top-20 shrink mobile:hidden mobile:shrink"
          />
          <span
            className="font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[20px] text-[#74e6f4] rounded-full border border-white/15 bg-white/5 px-4 py-2"
          >
            Cộng đồng thể thao Đà Nẵng · Xem công khai
          </span>
          <h1
            className="max-w-[760px] font-['Be_Vietnam_Pro'] text-[58px] font-[800] leading-[60.32px] tracking-tight text-white mt-7 mobile:text-[38px] mobile:leading-[41.04px]"
          >
            Thêm một trận hay. Thêm vài người bạn mới.
          </h1>
          <p
            className="max-w-[720px] font-['Be_Vietnam_Pro'] text-[18px] font-[400] leading-[28px] text-[#d2d9e5] mt-6 mobile:text-[16px] mobile:leading-[28px] mobile:tracking-normal"
          >
            Tìm đội cầu lông, Pickleball và bóng đá quanh thành phố. Chỉ hiển
            thị địa điểm đã được xác minh.
          </p>
          <div
            className="flex w-full max-w-[850px] items-center gap-3 mt-8 mobile:flex-col mobile:items-stretch"
          >
            <div
              className="flex h-[60px] items-center gap-3 rounded-2xl bg-white px-5 min-w-0 flex-1"
            >
              <span
                className="font-['Be_Vietnam_Pro'] text-[22px] font-[400] leading-[33px] text-[#175bd8]"
              >
                ⌕
              </span>
              <span
                className="font-['Be_Vietnam_Pro'] text-[16px] font-[400] leading-[24px] text-[#98a2b3] flex-1"
              >
                Tìm môn, đội hoặc địa điểm
              </span>
              <span
                className="font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] text-[#344054] border-l border-[#e5e7eb] pl-4"
              >
                ⌖ Đà Nẵng
              </span>
            </div>
            <span
              className="h-[60px] font-['Be_Vietnam_Pro'] text-[16px] font-[700] leading-[24px] text-white flex items-center justify-center rounded-2xl bg-[#2888f0] px-8 cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/chi-tiet-doi-khach"); }}
            >
              Tìm đội ngay
            </span>
          </div>
          <div
            className="flex flex-wrap items-center justify-center gap-3 mt-5"
            data-layer-name="Quick Entry Actions"
          >
            <span
              className="font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[20px] text-[#67e5f5] rounded-full border border-white/20 bg-white/10 px-4 py-2 cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/dang-nhap"); }}
            >
              ＋ Tạo đội mới
            </span>
            <span
              className="font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[20px] text-white rounded-full bg-error-600 px-4 py-2 cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/tim-nguoi-gap-sos-khach"); }}
            >
              Tìm người gấp SOS
            </span>
            <span
              className="font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[20px] text-white rounded-full border border-white/20 bg-white/10 px-4 py-2 cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/san-doi-tac"); }}
            >
              Sân đối tác Đà Nẵng
            </span>
          </div>
        </section>
        <section
          className="flex w-full flex-col items-start gap-6"
        >
          <div
            className="flex w-full items-end justify-between gap-4 mobile:flex-col mobile:items-start"
          >
            <div className="flex flex-col items-start">
              <p
                className="grow shrink-0 basis-0 font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[20px] text-[#175bd8]"
              >
                Chọn môn của bạn
              </p>
              <h2
                className="grow shrink-0 basis-0 font-['Be_Vietnam_Pro'] text-[36px] font-[700] leading-[45px] tracking-tight text-[#101828] mt-2 mobile:text-[28px] mobile:leading-[35px]"
              >
                Ra sân theo cách bạn thích
              </h2>
            </div>
            <span
              className="font-['Be_Vietnam_Pro'] text-[16px] font-[400] leading-[24px] text-[#475467]"
            >
              Đà Nẵng · 3 môn thể thao
            </span>
          </div>
          <div
            className="w-full gap-5 grid grid-cols-3 items-stretch mobile:grid-cols-1 mobile:items-stretch"
          >
            <article
              className="flex min-h-[240px] flex-col items-start justify-end overflow-hidden rounded-[28px] px-7 py-7 relative text-white"
            >
              <img
                className="w-full flex-none h-full object-cover absolute inset-0"
                src="https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=1200&q=80&auto=format&fit=crop"
              />
              <div
                className="flex items-start bg-gradient-to-t from-[#191547]/90 via-[#24205b]/55 to-[#24205b]/20 absolute inset-0"
              />
              <div
                className="flex flex-col items-start relative z-10"
              >
                <span
                  className="font-['Be_Vietnam_Pro'] text-[12px] font-[700] leading-[16px] tracking-[0.05000000000000001em] text-white rounded-lg bg-white/20 px-3 py-1.5"
                >
                  CẦU LÔNG
                </span>
                <h3
                  className="font-['Be_Vietnam_Pro'] text-[30px] font-[700] leading-[45px] text-white mt-6"
                >
                  Cầu lông
                </h3>
                <p
                  className="font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] mt-1.5 text-white/90"
                >
                  Tìm bạn đánh đôi hoặc giao lưu
                </p>
              </div>
            </article>
            <article
              className="flex min-h-[240px] flex-col items-start justify-end overflow-hidden rounded-[28px] px-7 py-7 relative text-white"
            >
              <img
                className="w-full flex-none h-full object-cover absolute inset-0"
                src="https://images.unsplash.com/photo-1693142518820-78d7a05f1546?w=1200&q=80&auto=format&fit=crop"
              />
              <div
                className="flex items-start bg-gradient-to-t from-[#052c38]/90 via-[#073d4c]/55 to-[#073d4c]/20 absolute inset-0"
              />
              <div
                className="flex flex-col items-start relative z-10"
              >
                <span
                  className="font-['Be_Vietnam_Pro'] text-[12px] font-[700] leading-[16px] tracking-[0.05000000000000001em] text-white rounded-lg bg-white/20 px-3 py-1.5"
                >
                  PICKLEBALL
                </span>
                <h3
                  className="font-['Be_Vietnam_Pro'] text-[30px] font-[700] leading-[45px] text-white mt-6"
                >
                  Pickleball
                </h3>
                <p
                  className="font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] mt-1.5 text-white/90"
                >
                  Khám phá cộng đồng đang lớn lên
                </p>
              </div>
            </article>
            <article
              className="flex min-h-[240px] flex-col items-start justify-end overflow-hidden rounded-[28px] px-7 py-7 relative text-white"
            >
              <img
                className="w-full flex-none h-full object-cover absolute inset-0"
                src="https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=1200&q=80&auto=format&fit=crop"
              />
              <div
                className="flex items-start bg-gradient-to-t from-[#042b22]/90 via-[#063c30]/55 to-[#063c30]/20 absolute inset-0"
              />
              <div
                className="flex flex-col items-start relative z-10"
              >
                <span
                  className="font-['Be_Vietnam_Pro'] text-[12px] font-[700] leading-[16px] tracking-[0.05000000000000001em] text-white rounded-lg bg-white/20 px-3 py-1.5"
                >
                  BÓNG ĐÁ
                </span>
                <h3
                  className="font-['Be_Vietnam_Pro'] text-[30px] font-[700] leading-[45px] text-white mt-6"
                >
                  Bóng đá
                </h3>
                <p
                  className="font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] mt-1.5 text-white/90"
                >
                  Ghép đội, lấp đầy đội hình
                </p>
              </div>
            </article>
          </div>
        </section>
        <section
          className="flex w-full flex-col items-start gap-5 rounded-[28px] bg-[#fff5f5] px-7 py-6 border border-solid border-error-200 mobile:px-4 mobile:py-5"
          data-layer-name="SOS Matches Section"
        >
          <div
            className="flex w-full flex-wrap items-end justify-between gap-4"
          >
            <div
              className="flex flex-col items-start gap-1.5"
            >
              <div className="flex items-center gap-2">
                <span
                  className="font-['Be_Vietnam_Pro'] text-[11px] font-[700] leading-[16px] text-white rounded-full bg-error-600 px-2.5 py-0.5"
                >
                  SOS KHẨN CẤP
                </span>
                <span
                  className="font-['Be_Vietnam_Pro'] text-[12px] font-[600] leading-[18px] text-error-700"
                >
                  Bắt đầu trong 30 phút – 2 giờ tới · Đà Nẵng
                </span>
              </div>
              <h2
                className="font-['Be_Vietnam_Pro'] text-[26px] font-[700] leading-[34px] text-neutral-900 mobile:text-[22px] mobile:leading-[28px] mobile:tracking-normal"
              >
                Tìm người gấp SOS · Thiếu thành viên
              </h2>
              <p
                className="font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] text-neutral-600"
              >
                Có thành viên vắng đột xuất. Nhận slot ngay để giữ chỗ vào sân
                kịp giờ.
              </p>
            </div>
            <span
              className="font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[20px] text-error-700 rounded-full border border-solid border-error-200 bg-white px-4 py-2 cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/tim-nguoi-gap-sos-khach"); }}
            >
              Xem tất cả 6 đội SOS →
            </span>
          </div>
          <div
            className="w-full gap-4 grid grid-cols-3 items-stretch mobile:grid-cols-1"
            data-layer-name="SOS Cards Grid"
          >
            <div
              className="flex flex-col items-start justify-between rounded-2xl bg-white px-5 py-5 shadow-sm gap-4 border border-solid border-error-200"
              data-layer-name="SOS Card 1"
            >
              <div
                className="flex flex-col items-start gap-2.5 w-full"
              >
                <div
                  className="flex w-full items-center justify-between gap-2"
                >
                  <span
                    className="font-['Be_Vietnam_Pro'] text-[11px] font-[700] leading-[16px] text-error-700 rounded-full bg-error-50 px-2.5 py-1"
                  >
                    Bắt đầu sau 35 phút
                  </span>
                  <span
                    className="font-['Be_Vietnam_Pro'] text-[12px] font-[600] leading-[18px] text-neutral-600"
                  >
                    Bóng đá
                  </span>
                </div>
                <span
                  className="font-['Be_Vietnam_Pro'] text-[16px] font-[700] leading-[22px] text-neutral-900"
                >
                  Sân 7 tối nay cần 1 thủ môn
                </span>
                <span
                  className="font-['Be_Vietnam_Pro'] text-[13px] font-[400] leading-[18px] text-neutral-600"
                >
                  Sân bóng đá Tuyên Sơn · Hải Châu · 1,2 km
                </span>
                <span
                  className="font-['Be_Vietnam_Pro'] text-[13px] font-[500] leading-[18px] text-neutral-800"
                >
                  Hôm nay · 18:30 – 20:00
                </span>
              </div>
              <div
                className="flex items-center justify-between border-t border-solid border-neutral-100 pt-3 w-full"
              >
                <div
                  className="flex flex-col items-start"
                >
                  <span
                    className="font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-neutral-900"
                  >
                    70.000đ/người
                  </span>
                  <span
                    className="font-['Be_Vietnam_Pro'] text-[12px] font-[600] leading-[16px] text-error-700"
                  >
                    13/14 người · Cần 1 người
                  </span>
                </div>
                <span
                  className="font-['Be_Vietnam_Pro'] text-[13px] font-[600] leading-[18px] text-white rounded-full bg-error-600 px-3.5 py-2 cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/chi-tiet-doi-khach"); }}
                >
                  Nhận slot
                </span>
              </div>
            </div>
            <div
              className="flex flex-col items-start justify-between rounded-2xl bg-white px-5 py-5 shadow-sm gap-4 border border-solid border-error-200"
              data-layer-name="SOS Card 2"
            >
              <div
                className="flex flex-col items-start gap-2.5 w-full"
              >
                <div
                  className="flex w-full items-center justify-between gap-2"
                >
                  <span
                    className="font-['Be_Vietnam_Pro'] text-[11px] font-[700] leading-[16px] text-error-700 rounded-full bg-error-50 px-2.5 py-1"
                  >
                    Bắt đầu sau 45 phút
                  </span>
                  <span
                    className="font-['Be_Vietnam_Pro'] text-[12px] font-[600] leading-[18px] text-neutral-600"
                  >
                    Cầu lông
                  </span>
                </div>
                <span
                  className="font-['Be_Vietnam_Pro'] text-[16px] font-[700] leading-[22px] text-neutral-900"
                >
                  Thiếu 1 người đánh đôi nam nữ
                </span>
                <span
                  className="font-['Be_Vietnam_Pro'] text-[13px] font-[400] leading-[18px] text-neutral-600"
                >
                  Sân Cầu lông Tiên Sơn · Hải Châu · 1,8 km
                </span>
                <span
                  className="font-['Be_Vietnam_Pro'] text-[13px] font-[500] leading-[18px] text-neutral-800"
                >
                  Hôm nay · 18:45 – 20:45
                </span>
              </div>
              <div
                className="flex items-center justify-between border-t border-solid border-neutral-100 pt-3 w-full"
              >
                <div
                  className="flex flex-col items-start"
                >
                  <span
                    className="font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-neutral-900"
                  >
                    90.000đ/người
                  </span>
                  <span
                    className="font-['Be_Vietnam_Pro'] text-[12px] font-[600] leading-[16px] text-error-700"
                  >
                    3/4 người · Cần 1 người
                  </span>
                </div>
                <span
                  className="font-['Be_Vietnam_Pro'] text-[13px] font-[600] leading-[18px] text-white rounded-full bg-error-600 px-3.5 py-2 cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/chi-tiet-doi-khach"); }}
                >
                  Nhận slot
                </span>
              </div>
            </div>
            <div
              className="flex flex-col items-start justify-between rounded-2xl bg-white px-5 py-5 shadow-sm gap-4 border border-solid border-error-200"
              data-layer-name="SOS Card 3"
            >
              <div
                className="flex flex-col items-start gap-2.5 w-full"
              >
                <div
                  className="flex w-full items-center justify-between gap-2"
                >
                  <span
                    className="font-['Be_Vietnam_Pro'] text-[11px] font-[700] leading-[16px] text-error-700 rounded-full bg-error-50 px-2.5 py-1"
                  >
                    Bắt đầu sau 1 giờ 15 phút
                  </span>
                  <span
                    className="font-['Be_Vietnam_Pro'] text-[12px] font-[600] leading-[18px] text-neutral-600"
                  >
                    Bóng đá
                  </span>
                </div>
                <span
                  className="font-['Be_Vietnam_Pro'] text-[16px] font-[700] leading-[22px] text-neutral-900"
                >
                  Sân 5 tối nay cần 2 người
                </span>
                <span
                  className="font-['Be_Vietnam_Pro'] text-[13px] font-[400] leading-[18px] text-neutral-600"
                >
                  Sân bóng đá Hòa Xuân · Cẩm Lệ · 2,9 km
                </span>
                <span
                  className="font-['Be_Vietnam_Pro'] text-[13px] font-[500] leading-[18px] text-neutral-800"
                >
                  Hôm nay · 19:15 – 20:45
                </span>
              </div>
              <div
                className="flex items-center justify-between border-t border-solid border-neutral-100 pt-3 w-full"
              >
                <div
                  className="flex flex-col items-start"
                >
                  <span
                    className="font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-neutral-900"
                  >
                    55.000đ/người
                  </span>
                  <span
                    className="font-['Be_Vietnam_Pro'] text-[12px] font-[600] leading-[16px] text-error-700"
                  >
                    8/10 người · Cần 2 người
                  </span>
                </div>
                <span
                  className="font-['Be_Vietnam_Pro'] text-[13px] font-[600] leading-[18px] text-white rounded-full bg-error-600 px-3.5 py-2 cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/chi-tiet-doi-khach"); }}
                >
                  Nhận slot
                </span>
              </div>
            </div>
          </div>
        </section>
        <section
          className="flex w-full flex-col items-start gap-6"
        >
          <div
            className="flex w-full items-end justify-between gap-4 mobile:flex-col mobile:items-start"
          >
            <div className="flex flex-col items-start">
              <p
                className="grow shrink-0 basis-0 font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[20px] text-[#175bd8]"
              >
                Được tổ chức tại Đà Nẵng
              </p>
              <h2
                className="grow shrink-0 basis-0 font-['Be_Vietnam_Pro'] text-[36px] font-[700] leading-[45px] tracking-tight text-[#101828] mt-2 mobile:text-[28px] mobile:leading-[35px]"
              >
                Đội đang tìm thêm người
              </h2>
              <p
                className="grow shrink-0 basis-0 font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] text-[#667085] mt-2"
              >
                Dữ liệu mẫu để xem trước luồng tìm và tham gia đội.
              </p>
            </div>
            <span
              className="font-['Be_Vietnam_Pro'] text-[12px] font-[600] leading-[16px] text-[#175bd8] rounded-full bg-[#eef4ff] px-3 py-1.5"
            >
              2 đội phù hợp · Đà Nẵng
            </span>
          </div>
          <div
            className="flex w-full flex-wrap items-center gap-2"
          >
            <span
              className="font-['Be_Vietnam_Pro'] text-[14px] font-[600] leading-[20px] text-white rounded-xl bg-[#175bd8] px-4 py-2"
            >
              Tất cả
            </span>
            <span
              className="font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] text-[#344054] rounded-xl border border-[#e5e7eb] bg-white px-4 py-2"
            >
              Cầu lông
            </span>
            <span
              className="font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] text-[#344054] rounded-xl border border-[#e5e7eb] bg-white px-4 py-2"
            >
              Pickleball
            </span>
            <span
              className="font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] text-[#344054] rounded-xl border border-[#e5e7eb] bg-white px-4 py-2"
            >
              Bóng đá
            </span>
          </div>
          <div
            className="w-full gap-5 grid grid-cols-2 items-stretch mobile:grid-cols-1 mobile:items-stretch"
          >
            <article
              className="flex flex-col items-start overflow-hidden rounded-3xl border border-solid border-[#e4e7ec] bg-white cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/chi-tiet-doi-khach"); }}
            >
              <img
                className="h-[210px] w-full flex-none object-cover"
                src="https://images.unsplash.com/photo-1693142518820-78d7a05f1546?w=900&q=80&auto=format&fit=crop"
              />
              <div
                className="flex grow shrink-0 basis-0 flex-col items-start gap-3 px-5 py-5"
              >
                <div
                  className="flex w-full items-center justify-between"
                >
                  <span
                    className="font-['Be_Vietnam_Pro'] text-[12px] font-[700] leading-[16px] text-[#087443] rounded-lg bg-[#e9f8f1] px-3 py-1"
                  >
                    Pickleball · Mọi trình độ
                  </span>
                  <span
                    className="font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-[#101828]"
                  >
                    90.000đ/người
                  </span>
                </div>
                <h3
                  className="w-full font-['Be_Vietnam_Pro'] text-[20px] font-[700] leading-[28px] text-[#101828]"
                >
                  Pickleball cuối tuần · trình độ mở
                </h3>
                <p
                  className="w-full font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] text-[#475467]"
                >
                  CN, 20/12 · 08:00–10:00
                </p>
                <p
                  className="w-full font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] text-[#475467]"
                >
                  Cụm sân Hải Châu · Đà Nẵng
                </p>
                <div
                  className="flex w-full items-center justify-between border-t border-solid border-[#eaecf0] pt-4"
                >
                  <span
                    className="font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] text-[#475467]"
                  >
                    6/8 người · Còn 2 chỗ
                  </span>
                  <span
                    className="font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-white rounded-xl bg-[#175bd8] px-4 py-2 cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/chi-tiet-doi-khach"); }}
                  >
                    Tham gia
                  </span>
                </div>
              </div>
            </article>
            <article
              className="flex flex-col items-start overflow-hidden rounded-3xl border border-solid border-[#e4e7ec] bg-white cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/chi-tiet-doi-khach"); }}
            >
              <img
                className="h-[210px] w-full flex-none object-cover"
                src="https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=900&q=80&auto=format&fit=crop"
              />
              <div
                className="flex grow shrink-0 basis-0 flex-col items-start gap-3 px-5 py-5"
              >
                <div
                  className="flex w-full items-center justify-between"
                >
                  <span
                    className="font-['Be_Vietnam_Pro'] text-[12px] font-[700] leading-[16px] text-[#175bd8] rounded-lg bg-[#eff8ff] px-3 py-1"
                  >
                    Bóng đá · Trung bình
                  </span>
                  <span
                    className="font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-[#101828]"
                  >
                    100.000đ/người
                  </span>
                </div>
                <h3
                  className="w-full font-['Be_Vietnam_Pro'] text-[20px] font-[700] leading-[28px] text-[#101828]"
                >
                  Bóng đá giao lưu sau giờ làm
                </h3>
                <p
                  className="w-full font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] text-[#475467]"
                >
                  T2, 21/12 · 18:00–19:30
                </p>
                <p
                  className="w-full font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] text-[#475467]"
                >
                  Sân bóng Cẩm Lệ · Đà Nẵng
                </p>
                <div
                  className="flex w-full items-center justify-between border-t border-solid border-[#eaecf0] pt-4"
                >
                  <span
                    className="font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] text-[#475467]"
                  >
                    8/10 người · Còn 2 chỗ
                  </span>
                  <span
                    className="font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-white rounded-xl bg-[#175bd8] px-4 py-2 cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/chi-tiet-doi-khach"); }}
                  >
                    Tham gia
                  </span>
                </div>
              </div>
            </article>
          </div>
          <div
            className="flex w-full items-center justify-between rounded-[28px] bg-[#0b1120] px-8 py-8 text-white mobile:flex-col mobile:items-start mobile:justify-start mobile:gap-4"
          >
            <div className="flex flex-col items-start">
              <h2
                className="font-['Be_Vietnam_Pro'] text-[24px] font-[700] leading-[32px] text-white"
              >
                Một cộng đồng tốt bắt đầu từ một buổi chơi vui.
              </h2>
              <p
                className="grow shrink-0 basis-0 font-['Be_Vietnam_Pro'] text-[14px] font-[400] leading-[20px] text-[#d2d9e5] mt-2"
              >
                Hẹn sân, chia sẻ chi phí rõ ràng và gặp thêm người cùng đam mê
                tại Đà Nẵng.
              </p>
            </div>
            <span
              className="font-['Be_Vietnam_Pro'] text-[14px] font-[700] leading-[20px] text-white rounded-xl bg-[#2888f0] px-5 py-3 cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate("/dang-nhap"); }}
            >
              Tạo đội của bạn
            </span>
          </div>
        </section>
      </main>
    </div>
  );
}

export default GuestExploreTeams;
