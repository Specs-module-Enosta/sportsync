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
          "group/69a3159c flex h-8 w-8 flex-col items-center justify-center gap-2 overflow-hidden rounded-full border-2 border-solid border-white bg-neutral-200 relative",
          { "h-6 w-6": size === "small", "h-12 w-12": size === "large" },
          className
        )}
        ref={ref}
        {...otherProps}
      >
        {image ? (
          <img
            className="w-full grow shrink-0 basis-0 object-cover absolute"
            src={image}
          />
        ) : null}
      </div>
    );
  }
);

export const Avatar = AvatarRoot;
