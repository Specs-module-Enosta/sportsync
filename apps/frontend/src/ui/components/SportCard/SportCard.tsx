"use client";

import React from "react";
import * as SubframeUtils from "../../utils";

export interface SportCardRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  image?: string;
  name?: React.ReactNode;
  stats?: React.ReactNode;
  className?: string;
}

const SportCardRoot = React.forwardRef<HTMLDivElement, SportCardRootProps>(
  function SportCardRoot(
    { image, name, stats, className, ...otherProps }: SportCardRootProps,
    ref
  ) {
    return (
      <div
        className={SubframeUtils.twClassNames(
          "group/3becc0bb flex h-64 w-full cursor-pointer flex-col items-start justify-end overflow-hidden rounded-xl bg-neutral-900 relative hover:shadow-lg",
          className
        )}
        ref={ref}
        {...otherProps}
      >
        {image ? (
          <img
            className="w-full flex-none grow shrink-0 basis-0 object-cover absolute inset-0 h-full"
            src={image}
          />
        ) : null}
        <div className="flex w-full flex-col items-start gap-1 px-5 pt-16 pb-5 bg-gradient-to-t from-[#0b1220f2] via-[#0b1220b3] to-transparent relative">
          {name ? (
            <span className="text-heading-3 font-heading-3 text-white">
              {name}
            </span>
          ) : null}
          {stats ? (
            <span className="text-caption font-caption text-neutral-200">
              {stats}
            </span>
          ) : null}
          <span className="text-caption-bold font-caption-bold text-accent-300 pt-2 group-hover/3becc0bb:text-white">
            Xem kèo
          </span>
        </div>
      </div>
    );
  }
);

export const SportCard = SportCardRoot;
