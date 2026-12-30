"use client";

import React from "react";
import { useNavigate } from "react-router-dom";
import * as SubframeCore from "@subframe/core";
import * as SubframeUtils from "../../utils";
import { Avatar } from "../Avatar";
import { Badge } from "../Badge";
import { currentUser, signOut, type AuthUser } from "@/lib/auth-api";
import { removeBrowserPushToken } from "@/lib/firebase";

export interface AccountMenuRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}

const AccountMenuRoot = React.forwardRef<HTMLDivElement, AccountMenuRootProps>(
  function AccountMenuRoot(
    { className, ...otherProps }: AccountMenuRootProps,
    ref
  ) {
    const navigate = useNavigate();
    const [open, setOpen] = React.useState(false);
    const [account, setAccount] = React.useState<AuthUser | null>(null);
    const [authError, setAuthError] = React.useState("");
    const [signingOut, setSigningOut] = React.useState(false);
    React.useEffect(() => {
      const controller = new AbortController();
      currentUser(controller.signal)
        .then((user) => { if (!controller.signal.aborted) setAccount(user); })
        .catch(() => { if (!controller.signal.aborted) setAccount(null); });
      return () => controller.abort();
    }, []);
    const logOut = async () => {
      if (signingOut) return;
      setSigningOut(true);
      setAuthError("");
      try {
        try { await removeBrowserPushToken(); } catch { /* Keep logout available if push services are unavailable. */ }
        await signOut();
        setAccount(null);
        go("/dang-nhap");
      } catch (error) {
        setAuthError(error instanceof Error ? error.message : "Không thể đăng xuất.");
      } finally {
        setSigningOut(false);
      }
    };
    const go = (path: string) => {
      setOpen(false);
      navigate(path);
    };
    const roleLabel =
      account?.role === "PLAYER"
        ? "Người chơi"
        : account?.role === "VENUE_OWNER"
          ? "Chủ sân đối tác"
          : account?.role === "ADMIN"
            ? "Quản trị viên"
            : "Đăng nhập để xem tài khoản";
    return (
      <div
        className={SubframeUtils.twClassNames(
          "flex flex-col items-start",
          className
        )}
        ref={ref}
        {...otherProps}
      >
        <SubframeCore.Popover.Root open={open} onOpenChange={setOpen}>
          <SubframeCore.Popover.Trigger asChild={true}>
            <div className="flex cursor-pointer items-center gap-1.5 rounded-full border border-solid border-neutral-border bg-white pl-1 pr-2 py-1 hover:bg-neutral-50">
              <Avatar
                size="small"
              />
              <svg
                className="text-caption font-caption text-neutral-600 flex-none"
                width="1em"
                height="1em"
                viewBox="0 0 24 24"
              >
                <path d="m7 10 5 5 5-5z" fill="currentColor" fillOpacity="1" />
              </svg>
            </div>
          </SubframeCore.Popover.Trigger>
          <SubframeCore.Popover.Portal>
            <SubframeCore.Popover.Content
              side="bottom"
              align="end"
              sideOffset={8}
              asChild={true}
            >
              <div className="z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-none flex-col items-start gap-2 rounded-2xl border border-solid border-neutral-border bg-white px-3 py-3 shadow-lg">
                <div className="flex w-full flex-col items-start gap-3 rounded-xl border border-solid border-neutral-border bg-neutral-50 px-3 py-3">
                  <div className="flex w-full min-w-0 items-center gap-3">
                    <Avatar
                      size="medium"
                      className="shrink-0"
                    />
                    <div className="flex min-w-0 flex-1 flex-col items-start overflow-hidden">
                      <span
                        title={account?.username || account?.phone || account?.email || "Chưa đăng nhập"}
                        className="w-full truncate text-body-bold font-body-bold text-default-font"
                      >
                        {account?.username || account?.phone || account?.email || "Chưa đăng nhập"}
                      </span>
                      <span className="w-full truncate text-caption font-caption text-subtext-color">
                        {roleLabel}
                      </span>
                    </div>
                  </div>
                  <div className="flex h-px w-full flex-none items-start bg-neutral-200" />
                  <button
                    type="button"
                    className="flex h-9 w-full flex-none cursor-pointer items-center justify-center rounded-lg border border-solid border-neutral-border bg-white px-3 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-brand-600"
                    onClick={() => go("/nguoi-choi/ho-so-ca-nhan")}
                  >
                    <span className="text-caption-bold font-caption-bold text-default-font">
                      Xem hồ sơ cá nhân
                    </span>
                  </button>
                </div>
                <div className="flex w-full flex-col items-start gap-0.5 pt-1">
                  <button type="button" onClick={() => go("/doi-mat-khau")}
                    className="w-full rounded-lg px-2.5 py-2 text-left hover:bg-neutral-50">Đổi mật khẩu</button>
                  <div
                    className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 hover:bg-neutral-50"
                     onClick={() => go("/nguoi-choi/chinh-sua-ho-so")}
                  >
                    <div className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-success-50">
                      <svg
                        className="text-body font-body text-success-700"
                        width="1em"
                        height="1em"
                        viewBox="0 0 24 24"
                      >
                        <path
                          d="M13 2 3 14h7l-1 8 10-12h-7z"
                          fill="currentColor"
                          fillOpacity="1"
                        />
                      </svg>
                    </div>
                    <span className="min-w-0 flex-1 truncate text-body-bold font-body-bold text-default-font">
                      Sẵn sàng thi đấu
                    </span>
                    <Badge variant="neutral" className="shrink-0">Hồ sơ</Badge>
                  </div>
                  <div
                    className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 hover:bg-neutral-50"
                    onClick={() => go("/nguoi-choi/trust-score")}
                  >
                    <div className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-neutral-100">
                      <svg
                        className="text-body font-body text-neutral-700"
                        width="1em"
                        height="1em"
                        viewBox="0 0 24 24"
                      >
                        <path
                          d="M12 1 3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5zm-2 16-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9z"
                          fill="currentColor"
                          fillOpacity="1"
                        />
                      </svg>
                    </div>
                    <span className="grow shrink-0 basis-0 text-body font-body text-default-font">
                      Trust Score &amp; Trình độ
                    </span>
                    <span className="text-body font-body text-neutral-400">
                      ›
                    </span>
                  </div>
                  <div
                    className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 hover:bg-neutral-50"
                    onClick={() => go("/nguoi-choi/chinh-sua-ho-so")}
                  >
                    <div className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-neutral-100">
                      <svg
                        className="text-body font-body text-neutral-700"
                        width="1em"
                        height="1em"
                        viewBox="0 0 24 24"
                      >
                        <path
                          d="M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.07-.94l2.03-1.58a.5.5 0 0 0 .12-.61l-1.92-3.32a.5.5 0 0 0-.59-.22l-2.39.96a7 7 0 0 0-1.62-.94l-.36-2.54a.5.5 0 0 0-.48-.41h-3.84a.5.5 0 0 0-.47.41l-.36 2.54a7 7 0 0 0-1.62.94l-2.39-.96a.5.5 0 0 0-.59.22L2.74 8.87a.5.5 0 0 0 .12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.5.5 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.5.5 0 0 0-.12-.61zM12 15.6a3.6 3.6 0 1 1 3.6-3.6 3.6 3.6 0 0 1-3.6 3.6"
                          fill="currentColor"
                          fillOpacity="1"
                        />
                      </svg>
                    </div>
                    <span className="grow shrink-0 basis-0 text-body font-body text-default-font">
                      Cài đặt và quyền riêng tư
                    </span>
                    <span className="text-body font-body text-neutral-400">
                      ›
                    </span>
                  </div>
                  <div
                    className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 hover:bg-neutral-50"
                    onClick={() => go("/nguoi-choi/trung-tam-thong-bao")}
                  >
                    <div className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-neutral-100">
                      <svg
                        className="text-body font-body text-neutral-700"
                        width="1em"
                        height="1em"
                        viewBox="0 0 24 24"
                      >
                        <path
                          d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20m1 17h-2v-2h2zm2.07-7.75-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41a2 2 0 1 0-4 0H8a4 4 0 1 1 8 0c0 .88-.36 1.68-.93 2.25"
                          fill="currentColor"
                          fillOpacity="1"
                        />
                      </svg>
                    </div>
                    <span className="grow shrink-0 basis-0 text-body font-body text-default-font">
                      Trợ giúp &amp; báo cáo sự cố
                    </span>
                    <span className="text-body font-body text-neutral-400">
                      ›
                    </span>
                  </div>
                  <div className="flex h-px w-full flex-none items-start bg-neutral-100 my-1" />
                  <div
                    className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 hover:bg-error-50"
                    onClick={() => { if (account) void logOut(); else go("/dang-nhap"); }}
                  >
                    <div className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-error-50">
                      <svg
                        className="text-body font-body text-error-600"
                        width="1em"
                        height="1em"
                        viewBox="0 0 24 24"
                      >
                        <path
                          d="m17 7-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4z"
                          fill="currentColor"
                          fillOpacity="1"
                        />
                      </svg>
                    </div>
                    <span className="grow shrink-0 basis-0 text-body-bold font-body-bold text-error-600">
                      {signingOut ? "Đang đăng xuất…" : account ? "Đăng xuất" : "Đăng nhập"}
                    </span>
                  </div>
                  {authError && <p role="alert" className="px-2 text-sm text-error-700">{authError}</p>}
                </div>
              </div>
            </SubframeCore.Popover.Content>
          </SubframeCore.Popover.Portal>
        </SubframeCore.Popover.Root>
      </div>
    );
  }
);

export const AccountMenu = AccountMenuRoot;
