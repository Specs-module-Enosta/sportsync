import { lazy } from "react";
import type { PageRoute } from "../types";

export const routes: PageRoute[] = [
  { path: "/ban-do-san-da-nang", title: "Bản đồ sân Đà Nẵng", Component: lazy(() => import("./DaNangVenueMap")) },
  { path: "/tao-doi-1-thong-tin-doi", title: "Tạo đội · 1. Thông tin đội", Component: lazy(() => import("./CreateTeamStep1TeamDetails")) },
  { path: "/tao-doi-2-san-va-thoi-gian", title: "Tạo đội · 2. Sân và thời gian", Component: lazy(() => import("./CreateTeamStep2VenueAndTime")) },
  { path: "/tao-doi-3-thiet-lap-quy-chung", title: "Tạo đội · 3. Thiết lập quỹ chung", Component: lazy(() => import("./CreateTeamStep3SharedFund")) },
  { path: "/tao-doi-4-xac-nhan", title: "Tạo đội · 4. Xác nhận", Component: lazy(() => import("./CreateTeamStep4Confirmation")) },
  { path: "/chu-san-ho-so-dang-ky-doi-tac", title: "Chủ sân - Đăng ký", Component: lazy(() => import("./OwnerOnboardingRedirect")) },
  { path: "/chu-san-buoc-2-thong-tin-tai-khoan", title: "Chủ sân - Đăng ký", Component: lazy(() => import("./OwnerOnboardingRedirect")) },
  { path: "/chu-san-xac-thuc-tai-khoan", title: "Chủ sân - Đăng ký", Component: lazy(() => import("./OwnerOnboardingRedirect")) },
  { path: "/chu-san-ho-so-cho-duyet", title: "Chủ sân - Đăng ký", Component: lazy(() => import("./OwnerOnboardingRedirect")) },
  { path: "/kham-pha-doi-khach", title: "Khám phá đội · Khách", Component: lazy(() => import("./GuestExploreTeams")) },
  { path: "/chi-tiet-doi-khach", title: "Chi tiết đội · Khách", Component: lazy(() => import("./GuestTeamDetails")) },
  { path: "/tim-nguoi-gap-sos-khach", title: "Tìm người gấp SOS · Khách", Component: lazy(() => import("./GuestFindUrgentPlayers")) },
  { path: "/ban-do-san-khach", title: "Bản đồ sân · Khách", Component: lazy(() => import("./GuestVenueMap")) },
  { path: "/chi-tiet-san-khach", title: "Chi tiết sân · Khách", Component: lazy(() => import("./GuestVenueDetails")) },
];
