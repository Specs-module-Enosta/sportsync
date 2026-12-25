import { lazy } from "react";
import type { PageRoute } from "../types";

export const routes: PageRoute[] = [
  { path: "/trang-thai/thanh-toan-dang-xac-nhan", title: "Kiểm tra thanh toán", Component: lazy(() => import("../public/Payment")) },
  { path: "/trang-thai/thanh-toan-thanh-cong", title: "Kiểm tra thanh toán", Component: lazy(() => import("../public/Payment")) },
  { path: "/trang-thai/thanh-toan-that-bai", title: "Kiểm tra thanh toán", Component: lazy(() => import("../public/Payment")) },
  { path: "/trang-thai/vao-danh-sach-cho", title: "Vào danh sách chờ", Component: lazy(() => import("./JoinedWaitlist")) },
  { path: "/trang-thai/loi-moi-thay-the", title: "Lời mời thay thế", Component: lazy(() => import("./ReplacementInvitation")) },
  { path: "/trang-thai/yeu-cau-rut-lui", title: "Kiểm tra rút lui", Component: lazy(() => import("../public/Payment")) },
  { path: "/trang-thai/huy-keo", title: "Kiểm tra hủy trận", Component: lazy(() => import("../public/Payment")) },
  { path: "/trang-thai/kham-pha-keo-chua-co-du-lieu", title: "Khám phá kèo - Chưa có dữ liệu", Component: lazy(() => import("./ExploreMatchesNoData")) },
  { path: "/trang-thai/danh-gia-xac-nhan-gui", title: "Đánh giá · Xác nhận gửi", Component: lazy(() => import("./ConfirmReviewSubmission")) },
  { path: "/trang-thai/danh-gia-da-gui", title: "Đánh giá · Đã gửi", Component: lazy(() => import("./ReviewSubmitted")) },
  { path: "/trang-thai/diem-danh-thanh-cong", title: "Điểm danh · Thành công", Component: lazy(() => import("./CheckInSuccessful")) },
  { path: "/trang-thai/tao-keo-da-tao", title: "Tạo trận", Component: lazy(() => import("../public/CreateTeamStep4Confirmation")) },
  { path: "/trang-thai/doi-tac-da-luu-thay-doi", title: "Đối tác · Kiểm tra thao tác", Component: lazy(() => import("./PartnerActionNotVerified")) },
  { path: "/trang-thai/doi-tac-da-khoa-khung-gio", title: "Đối tác · Kiểm tra thao tác", Component: lazy(() => import("./PartnerActionNotVerified")) },
  { path: "/trang-thai/doi-tac-da-xac-nhan-bang-ke", title: "Đối tác · Đã xác nhận bảng kê", Component: lazy(() => import("./PartnerStatementConfirmed")) },
  { path: "/trang-thai/doi-tac-da-ghi-nhan-lich-dat", title: "Đối tác · Kiểm tra thao tác", Component: lazy(() => import("./PartnerActionNotVerified")) },
  { path: "/trang-thai/doi-tac-da-xac-nhan-luot-dat", title: "Đối tác · Kiểm tra lượt đặt", Component: lazy(() => import("../partner/PartnerBookingDetails")) },
  { path: "/trang-thai/doi-tac-da-tu-choi-cho-hoan-tien", title: "Đối tác · Kiểm tra lượt đặt", Component: lazy(() => import("../partner/PartnerBookingDetails")) },
  { path: "/trang-thai/doi-tac-da-mo-lai-khung-gio", title: "Đối tác · Kiểm tra thao tác", Component: lazy(() => import("./PartnerActionNotVerified")) },
  { path: "/trang-thai/doi-tac-bang-ke-dang-duoc-ra-soat", title: "Đối tác · Bảng kê đang được rà soát", Component: lazy(() => import("./PartnerStatementUnderReview")) },
];
