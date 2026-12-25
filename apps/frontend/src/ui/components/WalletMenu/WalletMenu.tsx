"use client";

import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import * as SubframeUtils from "../../utils";
import { formatVnd, getWallet } from "@/lib/wallet-api";

export interface WalletMenuRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}

const WalletMenuRoot = React.forwardRef<HTMLDivElement, WalletMenuRootProps>(
  function WalletMenuRoot(
    { className, onClick, ...otherProps }: WalletMenuRootProps,
    ref
  ) {
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const [balance, setBalance] = React.useState<number | null>(null);

    React.useEffect(() => {
      const controller = new AbortController();
      getWallet(controller.signal)
        .then((summary) => {
          if (!controller.signal.aborted) setBalance(summary.wallet.balance);
        })
        .catch(() => {
          // Keep the last known balance when the wallet cannot be loaded.
        });
      return () => controller.abort();
    }, [pathname]);

    React.useEffect(() => {
      const refresh = () => {
        getWallet()
          .then((summary) => setBalance(summary.wallet.balance))
          .catch(() => { /* Keep the last known balance. */ });
      };
      window.addEventListener("wallet:updated", refresh);
      return () => window.removeEventListener("wallet:updated", refresh);
    }, []);

    return (
      <div
        className={SubframeUtils.twClassNames(
          "group/677101a2 flex cursor-pointer items-center gap-2 rounded-full border border-solid border-neutral-border bg-white pl-3 pr-1.5 h-10 flex-none hover:bg-neutral-50",
          className
        )}
        ref={ref}
        onClick={(e) => {
          if (onClick) {
            onClick(e);
          } else {
            navigate("/nguoi-choi/giao-dich-cua-toi");
          }
        }}
        {...otherProps}
      >
        <svg
          className="text-body font-body text-brand-600 flex-none"
          width="1em"
          height="1em"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            d="M21 7H5a2 2 0 0 1 0-4h14v2H5v1h16a1 1 0 0 1 1 1v12a2 2 0 0 1-2 2H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h14a1 1 0 0 1 1 1v3zm-2 5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3"
            fill="currentColor"
            fillOpacity="1"
          />
        </svg>
        <span
          className="whitespace-nowrap font-['Be_Vietnam_Pro'] text-[13px] font-[700] leading-[18px] text-neutral-900"
          aria-label="Số dư ví"
        >
          {balance === null ? "—" : formatVnd(balance)}
        </span>
        <div className="flex h-7 items-center justify-center rounded-full bg-brand-600 px-2.5 hover:bg-brand-700 mobile:hidden">
          <span className="whitespace-nowrap font-['Be_Vietnam_Pro'] text-[11px] font-[700] leading-[14px] text-white">
            + Nạp tiền
          </span>
        </div>
      </div>
    );
  }
);

export const WalletMenu = WalletMenuRoot;
