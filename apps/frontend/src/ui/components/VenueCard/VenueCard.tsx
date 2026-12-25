"use client";

import React from "react";
import * as SubframeUtils from "../../utils";

export interface VenueCardRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  image?: string;
  name?: React.ReactNode;
  location?: React.ReactNode;
  rating?: React.ReactNode;
  reviews?: React.ReactNode;
  price?: React.ReactNode;
  priceUnit?: React.ReactNode;
  distance?: React.ReactNode;
  availability?: React.ReactNode;
  status?: "open" | "limited" | "full";
  sports?: React.ReactNode;
  className?: string;
}

const VenueCardRoot = React.forwardRef<HTMLDivElement, VenueCardRootProps>(
  function VenueCardRoot(
    {
      image,
      name,
      location,
      rating,
      reviews,
      price,
      priceUnit = "/ giờ",
      distance,
      availability,
      status = "open",
      sports,
      className,
      ...otherProps
    }: VenueCardRootProps,
    ref
  ) {
    return (
      <div
        className={SubframeUtils.twClassNames(
          "group/b3c7018a flex w-full cursor-pointer flex-col items-start overflow-hidden rounded-xl border border-solid border-neutral-border bg-default-background shadow-sm hover:shadow-lg",
          className
        )}
        ref={ref}
        {...otherProps}
      >
        <div className="flex w-full flex-col items-start overflow-hidden h-48 flex-none relative shrink">
          {image ? (
            <img
              className="w-full grow shrink-0 basis-0 object-cover"
              src={image}
              alt=""
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center bg-neutral-100 text-caption font-caption text-neutral-600">
              Chưa có ảnh sân
            </span>
          )}
          {rating ? <div className="flex items-center gap-1 rounded-sm bg-white px-2 py-1 shadow-sm absolute top-3 left-3">
            <svg
              className="text-caption font-caption text-warning-500"
              width="1em"
              height="1em"
              viewBox="0 0 24 24"
            >
              <path
                d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"
                fill="currentColor"
                fillOpacity="1"
              />
            </svg>
            <span className="text-caption-bold font-caption-bold text-default-font">
              {rating}
            </span>
          </div> : null}
          <div
            className={SubframeUtils.twClassNames(
              "flex items-center rounded-sm bg-success-600 px-2 py-1 absolute top-3 right-3",
              {
                "bg-neutral-700": status === "full",
                "bg-warning-500": status === "limited",
              }
            )}
          >
            {availability ? (
              <span className="text-caption-bold font-caption-bold text-white">
                {availability}
              </span>
            ) : null}
          </div>
        </div>
        <div className="flex w-full flex-col items-start gap-3 px-5 pt-4 pb-5">
          <div className="flex w-full flex-col items-start gap-1">
            {name ? (
              <span className="line-clamp-1 text-heading-3 font-heading-3 text-default-font">
                {name}
              </span>
            ) : null}
            <div className="flex w-full items-center gap-1">
              <svg
                className="text-caption font-caption text-subtext-color"
                width="1em"
                height="1em"
                viewBox="0 0 24 24"
              >
                <path
                  d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7m0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5"
                  fill="currentColor"
                  fillOpacity="1"
                />
              </svg>
              {location ? (
                <span className="line-clamp-1 grow shrink-0 basis-0 text-caption font-caption text-subtext-color">
                  {location}
                </span>
              ) : null}
              {distance ? (
                <span className="text-caption font-caption text-subtext-color">
                  {distance}
                </span>
              ) : null}
            </div>
          </div>
          {sports ? (
            <div className="flex flex-wrap items-center gap-2">{sports}</div>
          ) : null}
          <div className="flex w-full items-center justify-between border-t border-solid border-neutral-border pt-3">
            <div className="flex items-end gap-1">
              {price ? (
                <span className="text-heading-3 font-heading-3 text-default-font">
                  {price}
                </span>
              ) : null}
              <span className="text-caption font-caption text-subtext-color">
                {priceUnit}
              </span>
            </div>
            {reviews ? (
              <span className="text-caption font-caption text-subtext-color">
                {reviews}
              </span>
            ) : null}
          </div>
        </div>
      </div>
    );
  }
);

export const VenueCard = VenueCardRoot;
