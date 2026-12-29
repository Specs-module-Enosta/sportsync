import { lazy } from "react";
import type { PageRoute } from "../types";

export const routes: PageRoute[] = [
  { path: "/", title: "Trang chủ", Component: lazy(() => import("./Home")) },
  { path: "/kham-pha-doi", title: "Khám phá đội", Component: lazy(() => import("./ExploreTeams")) },
  { path: "/chi-tiet-doi", title: "Chi tiết đội", Component: lazy(() => import("./TeamDetails")) },
  { path: "/xac-nhan-tham-gia-doi", title: "Xác nhận tham gia đội", Component: lazy(() => import("./ConfirmTeamParticipation")) },
  { path: "/thanh-toan", title: "Thanh toán", Component: lazy(() => import("./Payment")) },
  { path: "/tim-nguoi-gap-sos", title: "Tìm người gấp SOS", Component: lazy(() => import("./FindUrgentPlayers")) },
  { path: "/san-doi-tac", title: "Sân đối tác", Component: lazy(() => import("./PartnerVenues")) },
  { path: "/chi-tiet-san", title: "Chi tiết sân", Component: lazy(() => import("./VenueDetails")) },
  { path: "/dat-san-chon-khung-gio", title: "Đặt sân · Chọn khung giờ", Component: lazy(() => import("./VenueBookingSelectTimeSlot")) },
  { path: "/dang-nhap", title: "Đăng nhập", Component: lazy(() => import("./SignIn")) },
  { path: "/dang-ky", title: "Đăng ký", Component: lazy(() => import("./SignUp")) },
  { path: "/doi-mat-khau", title: "Đổi mật khẩu", Component: lazy(() => import("./ChangePassword")) },
  { path: "/dieu-khoan-su-dung", title: "Điều khoản sử dụng", Component: lazy(() => import("./TermsOfUse")) },
  { path: "/chinh-sach-bao-mat", title: "Chính sách bảo mật", Component: lazy(() => import("./PrivacyPolicy")) },
  { path: "/xac-thuc-tai-khoan", title: "Xác thực tài khoản", Component: lazy(() => import("./VerifyAccount")) },
  { path: "/dang-ky-thiet-lap-ho-so", title: "Đăng ký - Thiết lập hồ sơ", Component: lazy(() => import("./SignUpProfileSetup")) },
  { path: "/quen-mat-khau", title: "Quên mật khẩu", Component: lazy(() => import("./ForgotPassword")) },
  { path: "/dat-lai-mat-khau", title: "Đặt lại mật khẩu", Component: lazy(() => import("./ResetPassword")) },
];
