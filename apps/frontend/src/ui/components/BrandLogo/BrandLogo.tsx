"use client";

import React from "react";
import * as SubframeUtils from "../../utils";

export interface BrandLogoProps {
  tone?: "light" | "dark";
  size?: "sm" | "md";
  badge?: string;
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
  className?: string;
}

export function BrandLogo({
  tone = "light",
  size = "sm",
  badge,
  onClick,
  className,
}: BrandLogoProps) {
  const content = (
    <>
      <img
        src="/sportsync-logo.svg"
        alt=""
        aria-hidden="true"
        className={SubframeUtils.twClassNames(
          "flex-none object-cover",
          size === "md" ? "h-9 w-9 rounded-xl" : "h-8 w-8 rounded-full"
        )}
      />
      <span
        className={SubframeUtils.twClassNames(
          "font-['Be_Vietnam_Pro'] text-[20px] font-[800] leading-[28px] tracking-tight",
          tone === "dark" ? "text-white" : "text-[#101828]"
        )}
      >
        SportSync
      </span>
      {badge ? (
        <span className="rounded-md bg-brand-50 px-2 py-0.5 text-caption-bold font-caption-bold text-brand-700">
          {badge}
        </span>
      ) : null}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={SubframeUtils.twClassNames(
          "flex flex-none cursor-pointer items-center gap-2.5 rounded-lg bg-transparent p-0 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
          className
        )}
        data-layer-name="Brand Logo"
      >
        {content}
      </button>
    );
  }

  return (
    <div
      className={SubframeUtils.twClassNames(
        "flex flex-none items-center gap-2.5",
        className
      )}
      data-layer-name="Brand Logo"
    >
      {content}
    </div>
  );
}
