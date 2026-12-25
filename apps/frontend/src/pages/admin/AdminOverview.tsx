"use client";

import { useNavigate } from "react-router-dom";
import { BrandLogo } from "@/ui/components/BrandLogo";

import { AdminNotificationMenu } from "@/ui/components/AdminNotificationMenu";

function AdminOverview() {
  const navigate = useNavigate();
  return (
    <div
      className="flex h-full w-full gap-2 bg-page-background items-stretch mobile:flex-col"
    >
      <aside
        className="flex w-64 flex-none flex-col items-start gap-6 border-r border-solid border-neutral-border bg-default-background px-4 py-5 mobile:w-full mobile:flex-none mobile:flex-row mobile:items-center mobile:gap-3 mobile:py-3 mobile:overflow-x-auto mobile:border-r-0 mobile:border-b"
      >
        <div className="flex w-full items-center px-2 mobile:hidden">
          <BrandLogo badge="Quản trị" onClick={() => navigate("/quan-tri/tong-quan")} />
        </div>
        <div
          className="flex w-full flex-col items-start gap-1 flex-1 mobile:flex-row mobile:items-center mobile:flex-none mobile:overflow-x-auto mobile:whitespace-nowrap"
        >
          <span
            className="w-full text-caption-bold font-caption-bold text-subtext-color px-3 pb-2 mobile:hidden"
          >
            Vận hành
          </span>
          <div
            className="flex min-h-[36px] w-full items-center rounded-md bg-brand-50 px-3 py-1.5 cursor-pointer hover:bg-neutral-50 mobile:w-auto mobile:flex-none"
          >
            <span
              className="self-stretch text-body-bold font-body-bold text-brand-700"
            >
              Tổng quan
            </span>
          </div>
          <div
            className="flex min-h-[36px] w-full items-center rounded-md px-3 py-1.5 cursor-pointer hover:bg-neutral-50 mobile:w-auto mobile:flex-none" onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/nguoi-choi"); }}
          >
            <span
              className="self-stretch text-body font-body text-default-font"
            >
              Người chơi
            </span>
          </div>
          <div
            className="flex min-h-[36px] w-full items-center rounded-md px-3 py-1.5 cursor-pointer hover:bg-neutral-50 mobile:w-auto mobile:flex-none" onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/doi"); }}
          >
            <span
              className="self-stretch text-body font-body text-default-font"
            >
              Đội
            </span>
          </div>
          <div
            className="flex min-h-[36px] w-full items-center rounded-md px-3 py-1.5 cursor-pointer hover:bg-neutral-50 mobile:w-auto mobile:flex-none" onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/giao-dich-hoan-tien"); }}
          >
            <span
              className="self-stretch text-body font-body text-default-font"
            >
              Giao dịch &amp; hoàn tiền
            </span>
          </div>
          <div
            className="flex min-h-[36px] w-full items-center rounded-md px-3 py-1.5 cursor-pointer hover:bg-neutral-50 mobile:w-auto mobile:flex-none" onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/san-doi-tac"); }}
          >
            <span
              className="self-stretch text-body font-body text-default-font"
            >
              Sân đối tác
            </span>
          </div>
          <div
            className="flex min-h-[36px] w-full items-center rounded-md px-3 py-1.5 cursor-pointer hover:bg-neutral-50 mobile:w-auto mobile:flex-none" onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/doi-soat-doanh-thu"); }}
          >
            <span
              className="self-stretch text-body font-body text-default-font"
            >
              Đối soát doanh thu
            </span>
          </div>
          <span
            className="w-full text-caption-bold font-caption-bold text-subtext-color px-3 pt-5 pb-2 mobile:hidden"
          >
            An toàn &amp; kiểm duyệt
          </span>
          <div
            className="flex min-h-[36px] w-full items-center rounded-md px-3 py-1.5 cursor-pointer hover:bg-neutral-50 mobile:w-auto mobile:flex-none" onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/trust-score"); }}
          >
            <span
              className="self-stretch text-body font-body text-default-font"
            >
              Trust Score
            </span>
          </div>
          <div
            className="flex min-h-[36px] w-full items-center rounded-md px-3 py-1.5 cursor-pointer hover:bg-neutral-50 mobile:w-auto mobile:flex-none" onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/danh-gia"); }}
          >
            <span
              className="self-stretch text-body font-body text-default-font"
            >
              Đánh giá
            </span>
          </div>
          <div
            className="flex min-h-[36px] w-full items-center rounded-md px-3 py-1.5 hover:bg-neutral-50 cursor-pointer mobile:w-auto mobile:flex-none" onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/bao-cao-vi-pham"); }}
          >
            <span
              className="self-stretch text-body font-body text-default-font"
            >
              Báo cáo vi phạm
            </span>
          </div>
          <div
            className="flex min-h-[36px] w-full items-center rounded-md px-3 py-1.5 hover:bg-neutral-50 cursor-pointer mobile:w-auto mobile:flex-none" onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/duyet-doi-tac"); }}
          >
            <span
              className="self-stretch text-body font-body text-default-font"
            >
              Duyệt hồ sơ đối tác
            </span>
          </div>
          <span
            className="w-full text-caption-bold font-caption-bold text-subtext-color px-3 pt-5 pb-2 mobile:hidden"
          >
            Hệ thống
          </span>
          <div
            className="flex min-h-[36px] w-full items-center rounded-md px-3 py-1.5 hover:bg-neutral-50 cursor-pointer mobile:w-auto mobile:flex-none" onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/thong-bao"); }}
          >
            <span
              className="self-stretch text-body font-body text-default-font"
            >
              Thông báo
            </span>
          </div>
          <div
            className="flex min-h-[36px] w-full items-center rounded-md px-3 py-1.5 hover:bg-neutral-50 cursor-pointer mobile:w-auto mobile:flex-none" onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/cai-dat-he-thong"); }}
          >
            <span
              className="self-stretch text-body font-body text-default-font"
            >
              Cài đặt hệ thống
            </span>
          </div>
          <div
            className="flex min-h-[40px] w-full items-center gap-3 border-t border-solid border-neutral-border px-3 py-3 mt-auto cursor-pointer hover:bg-error-50 mobile:w-auto mobile:flex-none mobile:mt-0 mobile:border-t-0 mobile:border-l" onClick={(e) => { e.stopPropagation(); navigate("/"); }}
          >
            <svg
              className="text-body font-body text-error-700 flex-none"
              width="1em"
              height="1em"
              viewBox="0 0 24 24"
            >
              <path
                d="M10 17v3H3V4h7v3m-2 5h13m-5-5 5 5-5 5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeOpacity="1"
              />
            </svg>
            <span
              className="whitespace-nowrap text-body font-body text-error-700"
            >
              Đăng xuất
            </span>
          </div>
        </div>
      </aside>
      <main
        className="flex min-w-[0px] flex-col items-start gap-6 px-8 py-7 grow mobile:px-4 mobile:py-5"
      >
        <header
          className="flex w-full items-center justify-between border-b border-solid border-neutral-border pb-5 gap-4 mobile:flex-col mobile:items-start"
        >
          <div
            className="flex flex-col items-start gap-1"
          >
            <nav
              className="flex w-full flex-wrap gap-2 items-stretch"
            />
            <h1
              className="w-full text-heading-1 font-heading-1 text-default-font mobile:text-heading-2 mobile:font-heading-2"
            >
              Tổng quan hệ thống
            </h1>
            <p
              className="w-full text-body font-body text-subtext-color"
            >
              Theo dõi hoạt động SportSync tại Đà Nẵng
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span
              className="text-caption font-caption text-subtext-color"
            >
              Thứ Năm, 17/12/2026
            </span>
            <div
              className="flex items-start rounded-md border border-solid border-neutral-border bg-default-background px-3 py-2"
            >
              <span
                className="self-stretch text-caption-bold font-caption-bold text-default-font"
              >
                Quản trị viên
              </span>
            </div>
            <AdminNotificationMenu className="ml-auto">
              <div
                className="flex w-full flex-col items-start gap-2"
              >
                <div
                  className="flex w-full flex-col items-start gap-1 rounded-md bg-brand-50 px-3 py-3 cursor-pointer hover:bg-brand-100"
                  data-layer-name="Partner alert" onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/duyet-doi-tac"); }}
                >
                  <span
                    className="w-full text-caption-bold font-caption-bold text-brand-700"
                  >
                    Hồ sơ đối tác chờ duyệt
                  </span>
                  <span
                    className="w-full text-caption font-caption text-default-font"
                  >
                    DT-018 · CLB Pickleball Sơn Trà
                  </span>
                </div>
                <div
                  className="flex w-full flex-col items-start gap-1 rounded-md border border-solid border-neutral-border px-3 py-3 cursor-pointer hover:bg-neutral-50"
                  data-layer-name="Report alert" onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/bao-cao-vi-pham"); }}
                >
                  <span
                    className="w-full text-caption-bold font-caption-bold text-default-font"
                  >
                    Báo cáo cần xác minh
                  </span>
                  <span
                    className="w-full text-caption font-caption text-subtext-color"
                  >
                    BC-026 · Cần đối chiếu nhật ký điểm danh
                  </span>
                </div>
                <div
                  className="flex w-full flex-col items-start gap-1 rounded-md border border-solid border-neutral-border px-3 py-3 cursor-pointer hover:bg-neutral-50"
                  data-layer-name="Refund alert" onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/chi-tiet-hoan-tien"); }}
                >
                  <span
                    className="w-full text-caption-bold font-caption-bold text-error-700"
                  >
                    Hoàn tiền cần đối soát
                  </span>
                  <span
                    className="w-full text-caption font-caption text-subtext-color"
                  >
                    HT-010 · 10.000đ · Chưa hoàn thành
                  </span>
                </div>
              </div>
            </AdminNotificationMenu>
          </div>
        </header>
        <section
          className="flex w-full flex-col items-start gap-4"
        >
          <div
            className="flex w-full items-center justify-between"
          >
            <h2
              className="text-heading-3 font-heading-3 text-default-font"
            >
              Chỉ số hôm nay
            </h2>
            <span
              className="text-caption font-caption text-subtext-color"
            >
              Dữ liệu mẫu
            </span>
          </div>
          <div
            className="w-full gap-4 grid grid-cols-4 items-stretch mobile:items-stretch mobile:grid-cols-2"
          >
            <div
              className="flex flex-col items-start gap-2 rounded-xl border border-solid border-neutral-border bg-default-background px-5 py-5"
            >
              <span
                className="w-full text-caption font-caption text-subtext-color"
              >
                Người chơi hoạt động
              </span>
              <span
                className="w-full text-heading-2 font-heading-2 text-default-font"
              >
                2.418
              </span>
              <span
                className="w-full text-caption-bold font-caption-bold text-success-700"
              >
                +8,2% so với tuần trước
              </span>
            </div>
            <div
              className="flex flex-col items-start gap-2 rounded-xl border border-solid border-neutral-border bg-default-background px-5 py-5"
            >
              <span
                className="w-full text-caption font-caption text-subtext-color"
              >
                Đội đang mở
              </span>
              <span
                className="w-full text-heading-2 font-heading-2 text-default-font"
              >
                186
              </span>
              <span
                className="w-full text-caption font-caption text-subtext-color"
              >
                24 đội cần theo dõi
              </span>
            </div>
            <div
              className="flex flex-col items-start gap-2 rounded-xl border border-solid border-neutral-border bg-default-background px-5 py-5"
            >
              <span
                className="w-full text-caption font-caption text-subtext-color"
              >
                Giao dịch hôm nay
              </span>
              <span
                className="w-full text-heading-2 font-heading-2 text-default-font"
              >
                200.000đ
              </span>
              <span
                className="w-full text-caption font-caption text-subtext-color"
              >
                10 giao dịch
              </span>
            </div>
            <div
              className="flex flex-col items-start gap-2 rounded-xl border border-solid border-neutral-border bg-default-background px-5 py-5"
            >
              <span
                className="w-full text-caption font-caption text-subtext-color"
              >
                Hoàn tiền cần xử lý
              </span>
              <span
                className="w-full text-heading-2 font-heading-2 text-warning-700"
              >
                2
              </span>
              <span
                className="w-full text-caption-bold font-caption-bold text-warning-700"
              >
                20.000đ · 1 đang xử lý, 1 thất bại
              </span>
            </div>
          </div>
        </section>
        <section
          className="w-full gap-4 grid grid-cols-2 items-stretch mobile:items-stretch mobile:grid-cols-1"
        >
          <div
            className="flex flex-col items-start gap-4 rounded-xl border border-solid border-neutral-border bg-default-background px-5 py-5"
          >
            <div
              className="flex w-full items-center justify-between"
            >
              <h2
                className="text-heading-3 font-heading-3 text-default-font"
              >
                Cần xử lý
              </h2>
              <span
                className="text-caption-bold font-caption-bold text-warning-700 rounded-md bg-warning-50 px-2 py-1"
              >
                Ưu tiên
              </span>
            </div>
            <div
              className="flex w-full items-center justify-between border-b border-solid border-neutral-border pb-3"
            >
              <div
                className="flex flex-col items-start"
              >
                <span
                  className="w-full text-body-bold font-body-bold text-default-font"
                >
                  Hoàn tiền thất bại
                </span>
                <span
                  className="w-full text-caption font-caption text-subtext-color"
                >
                  Cần rà soát giao dịch với đối tác
                </span>
              </div>
              <span
                className="text-body-bold font-body-bold text-warning-700"
              >
                1
              </span>
            </div>
            <div
              className="flex w-full items-center justify-between border-b border-solid border-neutral-border pb-3"
            >
              <div
                className="flex flex-col items-start"
              >
                <span
                  className="w-full text-body-bold font-body-bold text-default-font"
                >
                  Báo cáo người chơi
                </span>
                <span
                  className="w-full text-caption font-caption text-subtext-color"
                >
                  Đang chờ xem xét
                </span>
              </div>
              <span
                className="text-body-bold font-body-bold text-default-font"
              >
                5
              </span>
            </div>
            <div
              className="flex w-full items-center justify-between"
            >
              <div
                className="flex flex-col items-start"
              >
                <span
                  className="w-full text-body-bold font-body-bold text-default-font"
                >
                  Đánh giá bị báo cáo
                </span>
                <span
                  className="w-full text-caption font-caption text-subtext-color"
                >
                  Chưa có quyết định kiểm duyệt
                </span>
              </div>
              <span
                className="text-body-bold font-body-bold text-default-font"
              >
                2
              </span>
            </div>
          </div>
          <div
            className="flex flex-col items-start gap-4 rounded-xl border border-solid border-neutral-border bg-default-background px-5 py-5"
          >
            <h2
              className="w-full text-heading-3 font-heading-3 text-default-font"
            >
              Hoạt động gần đây
            </h2>
            <div
              className="flex w-full items-start gap-3 border-b border-solid border-neutral-border pb-3"
            >
              <div
                className="flex h-2 w-2 flex-none items-start rounded-full bg-brand-600 mt-2"
              />
              <div
                className="flex flex-col items-start self-stretch"
              >
                <span
                  className="w-full text-body font-body text-default-font"
                >
                  Đội “Pickleball đôi buổi tối” đã được chốt
                </span>
                <span
                  className="w-full text-caption font-caption text-subtext-color"
                >
                  Đà Nẵng · dữ liệu mẫu
                </span>
              </div>
            </div>
            <div
              className="flex w-full items-start gap-3 border-b border-solid border-neutral-border pb-3"
            >
              <div
                className="flex h-2 w-2 flex-none items-start rounded-full bg-success-600 mt-2"
              />
              <div
                className="flex flex-col items-start self-stretch"
              >
                <span
                  className="w-full text-body font-body text-default-font"
                >
                  Đối tác xác nhận giao dịch #TX-2841
                </span>
                <span
                  className="w-full text-caption font-caption text-subtext-color"
                >
                  120.000đ · 12 phút trước
                </span>
              </div>
            </div>
            <div
              className="flex w-full items-start gap-3"
            >
              <div
                className="flex h-2 w-2 flex-none items-start rounded-full bg-warning-500 mt-2"
              />
              <div
                className="flex flex-col items-start self-stretch"
              >
                <span
                  className="w-full text-body font-body text-default-font"
                >
                  Yêu cầu rút lui cần duyệt
                </span>
                <span
                  className="w-full text-caption font-caption text-subtext-color"
                >
                  Đội cầu lông · 23 phút trước
                </span>
              </div>
            </div>
          </div>
        </section>
        <section
          className="flex w-full flex-col items-start gap-4 rounded-xl border border-solid border-neutral-border bg-default-background px-5 py-5"
        >
          <div
            className="flex w-full items-center justify-between mobile:flex-col mobile:items-start"
          >
            <div
              className="flex flex-col items-start gap-1"
            >
              <h2
                className="w-full text-heading-3 font-heading-3 text-default-font"
              >
                Đội cần theo dõi
              </h2>
              <span
                className="w-full text-caption font-caption text-subtext-color"
              >
                Đội có tín hiệu cần chú ý trong 24 giờ qua
              </span>
            </div>
            <span
              className="text-caption-bold font-caption-bold text-brand-700 cursor-pointer hover:underline" onClick={(e) => { e.stopPropagation(); navigate("/quan-tri/doi"); }}
            >
              Xem tất cả
            </span>
          </div>
          <div
            className="w-full gap-3 border-b border-solid border-neutral-border pb-2 grid grid-cols-[1.5fr_1fr_1fr_1fr] items-stretch mobile:items-stretch mobile:grid-cols-2"
          >
            <span
              className="text-caption-bold font-caption-bold text-subtext-color"
            >
              Đội
            </span>
            <span
              className="text-caption-bold font-caption-bold text-subtext-color"
            >
              Đội trưởng
            </span>
            <span
              className="text-caption-bold font-caption-bold text-subtext-color"
            >
              Trạng thái
            </span>
            <span
              className="text-caption-bold font-caption-bold text-subtext-color mobile:hidden"
            >
              Cập nhật
            </span>
          </div>
          <div
            className="w-full items-center gap-3 border-b border-solid border-neutral-border pb-3 grid grid-cols-[1.5fr_1fr_1fr_1fr] mobile:grid-cols-2"
          >
            <span
              className="text-body-bold font-body-bold text-default-font"
            >
              Cầu lông · Đà Nẵng · dữ liệu mẫu
            </span>
            <span
              className="text-body font-body text-default-font"
            >
              Minh Anh
            </span>
            <span
              className="text-caption-bold font-caption-bold text-warning-700 rounded-md bg-warning-50 px-2 py-1"
            >
              Thiếu thanh toán
            </span>
            <span
              className="text-caption font-caption text-subtext-color mobile:hidden"
            >
              8 phút trước
            </span>
          </div>
          <div
            className="w-full items-center gap-3 grid grid-cols-[1.5fr_1fr_1fr_1fr] mobile:grid-cols-2"
          >
            <span
              className="text-body-bold font-body-bold text-default-font"
            >
              Bóng đá · Đà Nẵng · dữ liệu mẫu
            </span>
            <span
              className="text-body font-body text-default-font"
            >
              Quốc Bảo
            </span>
            <span
              className="text-caption-bold font-caption-bold text-error-700 rounded-md bg-error-50 px-2 py-1"
            >
              SOS
            </span>
            <span
              className="text-caption font-caption text-subtext-color mobile:hidden"
            >
              21 phút trước
            </span>
          </div>
        </section>
      </main>
    </div>
  );
}

export default AdminOverview;
