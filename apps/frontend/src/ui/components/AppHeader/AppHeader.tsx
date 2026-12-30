"use client";

import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import * as SubframeCore from "@subframe/core";
import * as SubframeUtils from "../../utils";
import { AccountMenu } from "../AccountMenu";
import { BrandLogo } from "../BrandLogo";
import { Button } from "../Button";
import { NotificationMenu } from "../NotificationMenu";
import { WalletMenu } from "../WalletMenu";
import { signOut } from "@/lib/auth-api";
import { removeBrowserPushToken } from "@/lib/firebase";
import { getOwnerVenues } from "@/lib/courts-api";

export type AppHeaderMode = "guest" | "player" | "partner";

export interface AppHeaderProps {
  mode: AppHeaderMode;
  hasVenues?: boolean;
}

interface NavItem {
  key: string;
  label: string;
  path: string;
  isSos?: boolean;
  match: (pathname: string) => boolean;
}

const MY_TEAMS_PATHS = new Set([
  "/nguoi-choi/doi-cua-toi",
  "/nguoi-choi/chi-tiet-doi-cua-toi",
  "/nguoi-choi/lich-su-ghep-tran",
  "/nguoi-choi/diem-danh-qr",
  "/nguoi-choi/nhom-chat-doi",
  "/nguoi-choi/quan-ly-doi",
  "/nguoi-choi/dang-tim-nguoi-gap-sos",
  "/nguoi-choi/trang-thai-hoan-tien",
  "/nguoi-choi/danh-sach-cho-rut-lui",
  "/nguoi-choi/ma-qr-diem-danh",
]);

const NAV_BY_MODE: Record<AppHeaderMode, NavItem[]> = {
  guest: [
    {
      key: "discover",
      label: "Khám phá đội",
      path: "/kham-pha-doi-khach",
      match: (p) =>
        p === "/kham-pha-doi-khach" || p === "/chi-tiet-doi-khach",
    },
    {
      key: "venues",
      label: "Sân đối tác",
      path: "/san-doi-tac",
      match: (p) => p === "/san-doi-tac" || p === "/chi-tiet-san-khach",
    },
    {
      key: "map",
      label: "Bản đồ sân",
      path: "/ban-do-san-khach",
      match: (p) => p === "/ban-do-san-khach",
    },
    {
      key: "sos",
      label: "Tìm người gấp SOS",
      path: "/tim-nguoi-gap-sos-khach",
      isSos: true,
      match: (p) => p === "/tim-nguoi-gap-sos-khach",
    },
  ],
  player: [
    {
      key: "discover",
      label: "Khám phá",
      path: "/kham-pha-doi",
      match: (p) =>
        p === "/kham-pha-doi" ||
        p === "/chi-tiet-doi" ||
        p === "/thanh-toan" ||
        p.startsWith("/trang-thai/kham-pha") ||
        p.startsWith("/trang-thai/thanh-toan"),
    },
    {
      key: "my-teams",
      label: "Đội của tôi",
      path: "/nguoi-choi/doi-cua-toi",
      match: (p) =>
        MY_TEAMS_PATHS.has(p) ||
        p.startsWith("/chu-keo") ||
        p.startsWith("/trang-thai/danh-gia") ||
        p.startsWith("/trang-thai/diem-danh"),
    },
    {
      key: "booked-venues",
      label: "Sân đã đặt",
      path: "/nguoi-choi/san-da-dat",
      match: (p) =>
        p === "/nguoi-choi/san-da-dat" || p === "/nguoi-choi/trang-thai-dat-san",
    },
    {
      key: "create",
      label: "Tạo đội",
      path: "/tao-doi-1-thong-tin-doi",
      match: (p) =>
        p.startsWith("/tao-doi-") || p.startsWith("/trang-thai/tao-keo"),
    },
    {
      key: "map",
      label: "Bản đồ sân",
      path: "/ban-do-san-da-nang",
      match: (p) =>
        p === "/ban-do-san-da-nang" ||
        p === "/dat-san-chon-khung-gio",
    },
  ],
  partner: [
    {
      key: "overview",
      label: "Tổng quan",
      path: "/doi-tac/tong-quan",
      match: (p) =>
        p === "/doi-tac/tong-quan" || p === "/doi-tac/thong-tin-cum-san",
    },
    {
      key: "bookings",
      label: "Lượt đặt",
      path: "/doi-tac/quan-ly-luot-dat",
      match: (p) =>
        p === "/doi-tac/quan-ly-luot-dat" || p === "/doi-tac/chi-tiet-luot-dat",
    },
    {
      key: "courts",
      label: "Sân & giá",
      path: "/doi-tac/san-bang-gia",
      match: (p) =>
        p === "/doi-tac/san-bang-gia" || p === "/doi-tac/them-san",
    },
    {
      key: "schedule",
      label: "Lịch & bảo trì",
      path: "/doi-tac/lich-trong-bao-tri",
      match: (p) => p === "/doi-tac/lich-trong-bao-tri",
    },
    {
      key: "revenue",
      label: "Doanh thu",
      path: "/doi-tac/doanh-thu-doi-soat",
      match: (p) => p === "/doi-tac/doanh-thu-doi-soat",
    },
    {
      key: "owner-profile",
      label: "Chủ sân",
      path: "/doi-tac/thong-tin-chu-san",
      match: (p) => p === "/doi-tac/thong-tin-chu-san",
    },
  ],
};

export function AppHeader({ mode, hasVenues }: AppHeaderProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [partnerLogoutError, setPartnerLogoutError] = React.useState("");
  const [venueAccess, setVenueAccess] = React.useState<{ pathname: string; hasVenues: boolean } | null>(null);
  React.useEffect(() => {
    if (mode !== "partner" || hasVenues !== undefined) return;
    const controller = new AbortController();
    getOwnerVenues(controller.signal).then((venues) => {
      if (!controller.signal.aborted) setVenueAccess({ pathname, hasVenues: venues.length > 0 });
    }).catch(() => { /* Hide venue tools until availability can be confirmed. */ });
    return () => controller.abort();
  }, [mode, pathname, hasVenues]);

  const navItems = NAV_BY_MODE[mode].filter((item) =>
    mode !== "partner" || !["courts", "schedule"].includes(item.key) ||
    (hasVenues ?? (venueAccess?.pathname === pathname && venueAccess.hasVenues)));
  const logoTarget = mode === "partner" ? "/doi-tac/tong-quan" : "/";

  const go = (path: string) => {
    setMobileOpen(false);
    navigate(path);
  };
  const partnerLogout = async () => {
    setPartnerLogoutError("");
    try { await removeBrowserPushToken(); } catch { /* Continue logout when push is unavailable. */ }
    try {
      await signOut();
      go("/dang-nhap");
    } catch (error) {
      setPartnerLogoutError(error instanceof Error ? error.message : "Không thể đăng xuất.");
    }
  };

  return (
    <header
      className="sticky top-0 z-30 flex w-full flex-col border-b border-solid border-neutral-border bg-white"
      data-layer-name="App Header"
    >
      <div className="flex w-full items-center justify-between gap-4 px-8 py-3.5 mobile:px-4">
        <BrandLogo
          badge={mode === "partner" ? "Đối tác" : undefined}
          onClick={() => go(logoTarget)}
        />

        <nav
          aria-label="Điều hướng chính"
          className="flex items-center gap-1 max-lg:hidden"
        >
          {navItems.map((item) => {
            const isActive = item.match(pathname);
            return (
              <button
                key={item.key}
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => go(item.path)}
                className={SubframeUtils.twClassNames(
                  "flex cursor-pointer items-center rounded-full px-3.5 py-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
                  isActive
                    ? item.isSos
                      ? "bg-error-50"
                      : "bg-brand-50"
                    : "bg-transparent hover:bg-neutral-50"
                )}
              >
                <span
                  className={SubframeUtils.twClassNames(
                    "whitespace-nowrap text-caption-bold font-caption-bold",
                    item.isSos
                      ? "text-error-700"
                      : isActive
                        ? "text-brand-700"
                        : "text-default-font"
                  )}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="flex flex-none items-center gap-2.5">
          {mode === "guest" ? (
            <>
              <Button
                className="max-lg:hidden"
                variant="ghost"
                onClick={() => go("/dang-nhap")}
              >
                Đăng nhập
              </Button>
              <Button variant="primary" onClick={() => go("/dang-ky")}>
                Đăng ký
              </Button>
            </>
          ) : null}

          {mode === "player" ? (
            <>
              <WalletMenu
                onClick={(e) => {
                  e.stopPropagation();
                  go("/nguoi-choi/giao-dich-cua-toi");
                }}
              />
              <NotificationMenu />
              <AccountMenu />
            </>
          ) : null}

          {mode === "partner" ? (
            <>
              <NotificationMenu />
              <SubframeCore.Popover.Root>
                <SubframeCore.Popover.Trigger asChild={true}>
                  <button
                    type="button"
                    aria-label="Tài khoản đối tác"
                    className="flex cursor-pointer items-center gap-1 rounded-full bg-transparent p-1 hover:bg-brand-50"
                  >
                    <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-brand-100 text-caption-bold font-caption-bold text-brand-700">
                      CS
                    </span>
                    <svg
                      className="h-4 w-4 text-neutral-600"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        d="m6 9 6 6 6-6"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      />
                    </svg>
                  </button>
                </SubframeCore.Popover.Trigger>
                <SubframeCore.Popover.Portal>
                  <SubframeCore.Popover.Content
                    side="bottom"
                    align="end"
                    sideOffset={8}
                    asChild={true}
                  >
                    <div className="z-50 flex w-64 max-w-[calc(100vw-2rem)] flex-col items-start gap-1 rounded-lg border border-solid border-neutral-border bg-white p-2 shadow-lg">
                      <div className="flex w-full flex-col items-start gap-0.5 border-b border-solid border-neutral-border px-3 py-2.5">
                        <span className="w-full truncate text-body-bold font-body-bold text-default-font">
                          Cổng chủ sân
                        </span>
                        <span className="w-full truncate text-caption font-caption text-subtext-color">
                          Tài khoản đối tác
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => go("/doi-tac/thong-tin-chu-san")}
                        className="flex w-full cursor-pointer items-center rounded-sm px-3 py-2.5 text-left text-body font-body text-default-font hover:bg-neutral-50"
                      >
                        Thông tin chủ sân
                      </button>
                      <button
                        type="button"
                        onClick={() => go("/doi-tac/thong-tin-cum-san")}
                        className="flex w-full cursor-pointer items-center rounded-sm px-3 py-2.5 text-left text-body font-body text-default-font hover:bg-neutral-50"
                      >
                        Thông tin cụm sân
                      </button>
                      <button
                        type="button"
                        onClick={() => void partnerLogout()}
                        className="flex w-full cursor-pointer items-center rounded-sm px-3 py-2.5 text-left text-body-bold font-body-bold text-error-600 hover:bg-error-50"
                      >
                        Đăng xuất
                      </button>
                      {partnerLogoutError && <p role="alert" className="px-3 py-2 text-xs text-error-700">{partnerLogoutError}</p>}
                    </div>
                  </SubframeCore.Popover.Content>
                </SubframeCore.Popover.Portal>
              </SubframeCore.Popover.Root>
            </>
          ) : null}

          <button
            type="button"
            aria-label={mobileOpen ? "Đóng menu" : "Mở menu điều hướng"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="hidden h-10 w-10 flex-none cursor-pointer items-center justify-center rounded-md border border-solid border-neutral-border bg-white text-default-font hover:bg-neutral-50 max-lg:flex"
          >
            <svg
              className="text-heading-3 font-heading-3"
              width="1em"
              height="1em"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              {mobileOpen ? (
                <path
                  d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"
                  fill="currentColor"
                />
              ) : (
                <path
                  d="M3 6h18v2H3zm0 5h18v2H3zm0 5h18v2H3z"
                  fill="currentColor"
                />
              )}
            </svg>
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <nav
          aria-label="Điều hướng di động"
          className="hidden w-full flex-col gap-1 border-t border-solid border-neutral-border bg-white px-4 py-3 max-lg:flex"
        >
          {navItems.map((item) => {
            const isActive = item.match(pathname);
            return (
              <button
                key={item.key}
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => go(item.path)}
                className={SubframeUtils.twClassNames(
                  "flex w-full cursor-pointer items-center rounded-lg px-3 py-2.5 text-left",
                  isActive
                    ? item.isSos
                      ? "bg-error-50"
                      : "bg-brand-50"
                    : "hover:bg-neutral-50"
                )}
              >
                <span
                  className={SubframeUtils.twClassNames(
                    "text-body-bold font-body-bold",
                    item.isSos
                      ? "text-error-700"
                      : isActive
                        ? "text-brand-700"
                        : "text-default-font"
                  )}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
          {mode === "guest" ? (
            <div className="mt-2 flex w-full gap-2 border-t border-solid border-neutral-border pt-3">
              <Button
                className="flex-1"
                variant="secondary"
                onClick={() => go("/dang-nhap")}
              >
                Đăng nhập
              </Button>
              <Button
                className="flex-1"
                variant="primary"
                onClick={() => go("/dang-ky")}
              >
                Đăng ký
              </Button>
            </div>
          ) : null}
        </nav>
      ) : null}
    </header>
  );
}
