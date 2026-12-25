"use client";

import React from "react";
import * as SubframeUtils from "../../utils";

export interface ButtonRootProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  disabled?: boolean;
  variant?: "primary" | "secondary" | "dark" | "ghost" | "inverse";
  size?: "medium" | "large" | "small";
  children?: React.ReactNode;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  className?: string;
}

const ButtonRoot = React.forwardRef<HTMLButtonElement, ButtonRootProps>(
  function ButtonRoot(
    {
      disabled = false,
      variant = "primary",
      size = "medium",
      children,
      className,
      type = "button",
      ...otherProps
    }: ButtonRootProps,
    ref
  ) {
    return (
      <button
        className={SubframeUtils.twClassNames(
          "group/2147be3a flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md border border-solid border-brand-600 bg-brand-600 px-4 shadow-sm text-left hover:bg-brand-700 hover:border-brand-700 active:bg-brand-800 disabled:cursor-default disabled:opacity-50 disabled:pointer-events-none",
          {
            "h-8 rounded-sm px-3": size === "small",
            "h-12 rounded-lg px-6": size === "large",
            "border border-solid border-white bg-white hover:bg-neutral-100 hover:border-neutral-100 active:bg-neutral-200":
              variant === "inverse",
            "border border-solid border-transparent bg-transparent shadow-none hover:bg-neutral-100 hover:border-transparent active:bg-neutral-200":
              variant === "ghost",
            "border border-solid border-neutral-900 bg-neutral-900 hover:bg-neutral-800 hover:border-neutral-800 active:bg-neutral-950":
              variant === "dark",
            "border border-solid border-neutral-border bg-default-background hover:bg-neutral-50 hover:border-neutral-300 active:bg-neutral-100":
              variant === "secondary",
          },
          className
        )}
        ref={ref}
        type={type}
        disabled={disabled}
        {...otherProps}
      >
        {children ? (
          <span
            className={SubframeUtils.twClassNames(
              "whitespace-nowrap text-body-bold font-body-bold text-white",
              {
                "text-caption-bold font-caption-bold": size === "small",
                "text-default-font":
                  variant === "inverse" ||
                  variant === "ghost" ||
                  variant === "secondary",
              }
            )}
          >
            {children}
          </span>
        ) : null}
      </button>
    );
  }
);

export const Button = ButtonRoot;
