"use client";

import React from "react";
import * as SubframeUtils from "../../utils";

export interface AvatarRootProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: "large" | "medium" | "small";
  image?: string;
  className?: string;
}

const AvatarRoot = React.forwardRef<HTMLDivElement, AvatarRootProps>(
  function AvatarRoot(
    { size = "medium", image, className, ...otherProps }: AvatarRootProps,
    ref
  ) {
    return (
      <div
        className={SubframeUtils.twClassNames(
          "group/69a3159c relative flex h-8 w-8 shrink-0 flex-col items-center justify-center gap-2 overflow-hidden rounded-full border-2 border-solid border-white bg-neutral-200 text-neutral-500",
          { "h-6 w-6": size === "small", "h-12 w-12": size === "large" },
          className
        )}
        ref={ref}
        {...otherProps}
      >
        {image ? (
          <img
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            src={image}
          />
        ) : (
          <svg
            aria-hidden="true"
            className="h-3/5 w-3/5"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8m0 2c-3.87 0-7 2.02-7 4.5V20h14v-1.5c0-2.48-3.13-4.5-7-4.5" />
          </svg>
        )}
      </div>
    );
  }
);

export const Avatar = AvatarRoot;
