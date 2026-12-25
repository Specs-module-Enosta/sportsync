import { lazy } from "react";
import type { PageRoute } from "../types";

export const routes: PageRoute[] = [
  { path: "/doi-tac/tong-quan", title: "Đối tác - Tổng quan", Component: lazy(() => import("./PartnerOverview")) },
  { path: "/doi-tac/quan-ly-luot-dat", title: "Đối tác - Quản lý lượt đặt", Component: lazy(() => import("./PartnerBookingManagement")) },
  { path: "/doi-tac/san-bang-gia", title: "Đối tác - Sân & bảng giá", Component: lazy(() => import("./PartnerVenuePricing")) },
  { path: "/doi-tac/lich-trong-bao-tri", title: "Đối tác - Lịch trống & bảo trì", Component: lazy(() => import("./PartnerAvailabilityMaintenance")) },
  { path: "/doi-tac/doanh-thu-doi-soat", title: "Đối tác - Doanh thu & đối soát", Component: lazy(() => import("./PartnerRevenueReconciliation")) },
  { path: "/doi-tac/dat-san-ho-khach", title: "Đối tác - Đặt sân hộ khách", Component: lazy(() => import("./PartnerBookVenueForGuest")) },
  { path: "/doi-tac/them-san", title: "Đối tác - Thêm sân", Component: lazy(() => import("./PartnerAddVenue")) },
  { path: "/doi-tac/chi-tiet-luot-dat", title: "Đối tác - Chi tiết lượt đặt", Component: lazy(() => import("./PartnerBookingDetails")) },
  { path: "/doi-tac/thong-tin-cum-san", title: "Đối tác - Thông tin cụm sân", Component: lazy(() => import("./PartnerVenueComplexDetails")) },
  { path: "/doi-tac/thong-tin-chu-san", title: "Đối tác - Thông tin chủ sân", Component: lazy(() => import("./PartnerOwnerProfile")) },
];
