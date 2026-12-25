"use client";

import React from "react";
import * as SubframeUtils from "../../utils";

export interface BadgeRootProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?:
    | "neutral"
    | "brand"
    | "success"
    | "warning"
    | "error"
    | "accent"
    | "football"
    | "badminton"
    | "pickleball";
  children?: React.ReactNode;
  className?: string;
}

const BadgeRoot = React.forwardRef<HTMLDivElement, BadgeRootProps>(
  function BadgeRoot(
    { variant = "neutral", children, className, ...otherProps }: BadgeRootProps,
    ref
  ) {
    return (
      <div
        className={SubframeUtils.twClassNames(
          "group/123793c9 flex h-6 items-center gap-1 rounded-sm bg-neutral-100 px-2",
          {
            "bg-pickleball-50": variant === "pickleball",
            "bg-badminton-50": variant === "badminton",
            "bg-football-50": variant === "football",
            "bg-accent-50": variant === "accent",
            "bg-error-50": variant === "error",
            "bg-warning-50": variant === "warning",
            "bg-success-50": variant === "success",
            "bg-brand-50": variant === "brand",
          },
          className
        )}
        ref={ref}
        {...otherProps}
      >
        {children ? (
          <span
            className={SubframeUtils.twClassNames(
              "whitespace-nowrap text-caption-bold font-caption-bold text-neutral-700",
              {
                "text-pickleball-700": variant === "pickleball",
                "text-badminton-700": variant === "badminton",
                "text-football-700": variant === "football",
                "text-accent-700": variant === "accent",
                "text-error-700": variant === "error",
                "text-warning-800": variant === "warning",
                "text-success-800": variant === "success",
                "text-brand-700": variant === "brand",
              }
            )}
          >
            {children}
          </span>
        ) : null}
      </div>
    );
  }
);

export const Badge = BadgeRoot;
