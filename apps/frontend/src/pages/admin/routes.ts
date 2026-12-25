import { lazy } from "react";
import type { PageRoute } from "../types";

export const routes: PageRoute[] = [
  { path: "/quan-tri/tong-quan", title: "Quản trị viên - Tổng quan", Component: lazy(() => import("./AdminOverview")) },
  { path: "/quan-tri/nguoi-choi", title: "Quản trị viên - Người chơi", Component: lazy(() => import("./AdminPlayers")) },
  { path: "/quan-tri/doi", title: "Quản trị viên - Đội", Component: lazy(() => import("./AdminTeams")) },
  { path: "/quan-tri/giao-dich-hoan-tien", title: "Quản trị viên - Giao dịch & hoàn tiền", Component: lazy(() => import("./AdminTransactionsAndRefunds")) },
  { path: "/quan-tri/trust-score", title: "Quản trị viên - Trust Score", Component: lazy(() => import("./AdminTrustScore")) },
  { path: "/quan-tri/danh-gia", title: "Quản trị viên - Đánh giá", Component: lazy(() => import("./AdminReviews")) },
  { path: "/quan-tri/thong-bao", title: "Quản trị viên - Thông báo & gửi thông báo", Component: lazy(() => import("./AdminNotifications")) },
  { path: "/quan-tri/san-doi-tac", title: "Quản trị viên - Sân đối tác", Component: lazy(() => import("./AdminPartnerVenues")) },
  { path: "/quan-tri/chi-tiet-hoan-tien", title: "Quản trị viên - Chi tiết hoàn tiền", Component: lazy(() => import("./AdminRefundDetails")) },
  { path: "/quan-tri/duyet-doi-tac", title: "Quản trị viên - Duyệt đối tác", Component: lazy(() => import("./AdminPartnerApproval")) },
  { path: "/quan-tri/doi-soat-doanh-thu", title: "Quản trị viên - Đối soát doanh thu", Component: lazy(() => import("./AdminRevenueReconciliation")) },
  { path: "/quan-tri/bao-cao-vi-pham", title: "Quản trị viên - Báo cáo vi phạm", Component: lazy(() => import("./AdminViolationReports")) },
  { path: "/quan-tri/cai-dat-he-thong", title: "Quản trị viên - Cài đặt hệ thống", Component: lazy(() => import("./AdminSystemSettings")) },
  { path: "/quan-tri/mon-the-thao", title: "Quản trị viên - Cấu hình môn thể thao", Component: lazy(() => import("./AdminSports")) },
  { path: "/quan-tri/nhat-ky-quan-tri", title: "Quản trị viên - Nhật ký quản trị", Component: lazy(() => import("./AdminAuditLog")) },
];
