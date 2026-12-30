import { lazy } from "react";
import type { PageRoute } from "../types";

export const routes: PageRoute[] = [
  { path: "/nguoi-choi/tong-quan", title: "Người chơi - Tổng quan", Component: lazy(() => import("./PlayerOverview")) },
  { path: "/nguoi-choi/doi-cua-toi", title: "Người chơi - Đội của tôi", Component: lazy(() => import("./PlayerMyTeams")) },
  { path: "/nguoi-choi/chi-tiet-doi-cua-toi", title: "Người chơi - Chi tiết đội của tôi", Component: lazy(() => import("./PlayerMyTeamDetails")) },
  { path: "/nguoi-choi/lich-su-ghep-tran", title: "Người chơi - Lịch sử ghép trận", Component: lazy(() => import("./PlayerMatchHistory")) },
  { path: "/nguoi-choi/giao-dich-cua-toi", title: "Người chơi - Giao dịch của tôi", Component: lazy(() => import("./PlayerTransactions")) },
  { path: "/nguoi-choi/trust-score", title: "Người chơi - Trust Score", Component: lazy(() => import("./PlayerTrustScore")) },
  { path: "/nguoi-choi/trinh-do-the-thao", title: "Người chơi - Trình độ thể thao", Component: lazy(() => import("./PlayerSportSkillLevels")) },
  { path: "/nguoi-choi/trung-tam-thong-bao", title: "Người chơi - Trung tâm thông báo", Component: lazy(() => import("./PlayerNotificationCenter")) },
  { path: "/nguoi-choi/danh-gia-nguoi-choi", title: "Người chơi - Đánh giá người chơi", Component: lazy(() => import("./PlayerReviews")) },
  { path: "/nguoi-choi/bao-cao-vi-pham", title: "Người chơi - Báo cáo vi phạm", Component: lazy(() => import("./PlayerReport")) },
  { path: "/nguoi-choi/ho-so-ca-nhan", title: "Người chơi - Hồ sơ cá nhân", Component: lazy(() => import("./PlayerProfile")) },
  { path: "/nguoi-choi/chinh-sua-ho-so", title: "Người chơi - Chỉnh sửa hồ sơ", Component: lazy(() => import("./PlayerEditProfile")) },
  { path: "/nguoi-choi/diem-danh-qr", title: "Người chơi - Điểm danh QR", Component: lazy(() => import("./PlayerQrCheckIn")) },
  { path: "/nguoi-choi/nhom-chat-doi", title: "Người chơi - Nhóm chat đội", Component: lazy(() => import("./PlayerTeamChat")) },
  { path: "/nguoi-choi/quan-ly-doi", title: "Đội trưởng - Quản lý đội", Component: lazy(() => import("./TeamCaptainManagement")) },
  { path: "/nguoi-choi/dang-tim-nguoi-gap-sos", title: "Đăng tìm người gấp SOS", Component: lazy(() => import("./PostUrgentPlayerRequest")) },
  { path: "/nguoi-choi/trang-thai-hoan-tien", title: "Đội trưởng - Trạng thái hoàn tiền", Component: lazy(() => import("./TeamCaptainRefundStatus")) },
  { path: "/nguoi-choi/danh-sach-cho-rut-lui", title: "Đội trưởng - Danh sách chờ & rút lui", Component: lazy(() => import("./TeamCaptainWaitlistWithdrawals")) },
  { path: "/nguoi-choi/ma-qr-diem-danh", title: "Đội trưởng - Mã QR điểm danh", Component: lazy(() => import("./TeamCaptainCheckInQrCode")) },
  { path: "/nguoi-choi/trang-thai-dat-san", title: "Đặt sân · Trạng thái đặt sân", Component: lazy(() => import("./VenueBookingStatus")) },
  { path: "/nguoi-choi/san-da-dat", title: "Đặt sân · Sân đã đặt & chuẩn bị đá", Component: lazy(() => import("./PlayerBookedVenues")) },
];
