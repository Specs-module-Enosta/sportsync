"use client";

import React from "react";
import * as SubframeUtils from "../../utils";
import { Avatar } from "../Avatar";
import { Badge } from "../Badge";
import { Button } from "../Button";

export interface MatchCardRootProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  image?: string;
  sportType?: "badminton" | "pickleball" | "football";
  status?: "open" | "waiting" | "full" | "sos" | "confirmed";
  statusLabel?: React.ReactNode;
  sport?: React.ReactNode;
  skill?: React.ReactNode;
  title?: React.ReactNode;
  venue?: React.ReactNode;
  dateTime?: React.ReactNode;
  players?: React.ReactNode;
  spotsLeft?: React.ReactNode;
  fee?: React.ReactNode;
  organizer?: React.ReactNode;
  organizerImage?: string;
  fill?: "almost" | "low" | "half" | "full";
  className?: string;
}

const MatchCardRoot = React.forwardRef<HTMLDivElement, MatchCardRootProps>(
  function MatchCardRoot(
    {
      image,
      sportType = "badminton",
      status = "open",
      statusLabel,
      sport,
      skill,
      title,
      venue,
      dateTime,
      players,
      spotsLeft,
      fee,
      organizer,
      organizerImage,
      fill = "almost",
      className,
      ...otherProps
    }: MatchCardRootProps,
    ref
  ) {
    return (
      <div
        className={SubframeUtils.twClassNames(
          "group/22448b79 flex w-full cursor-pointer flex-col items-start overflow-hidden rounded-xl border border-solid border-neutral-border bg-default-background shadow-sm hover:shadow-lg",
          className
        )}
        ref={ref}
        {...otherProps}
      >
        <div className="flex h-36 w-full flex-none flex-col items-start overflow-hidden relative">
          {image ? (
            <img
              className="w-full grow shrink-0 basis-0 object-cover"
              src={image}
            />
          ) : null}
          <div
            className={SubframeUtils.twClassNames(
              "flex items-center rounded-sm bg-white px-2 py-1 shadow-sm absolute top-3 left-3",
              {
                "bg-success-600": status === "confirmed",
                "bg-error-600": status === "sos",
                "bg-neutral-700": status === "full",
                "bg-warning-500": status === "waiting",
              }
            )}
          >
            {statusLabel ? (
              <span
                className={SubframeUtils.twClassNames(
                  "text-caption-bold font-caption-bold text-success-700",
                  {
                    "text-white":
                      status === "confirmed" ||
                      status === "sos" ||
                      status === "full" ||
                      status === "waiting",
                  }
                )}
              >
                {statusLabel}
              </span>
            ) : null}
          </div>
        </div>
        <div className="flex w-full flex-col items-start gap-4 px-5 pt-4 pb-5">
          <div className="flex w-full items-center justify-between">
            <div className="flex items-center gap-2">
              <div
                className={SubframeUtils.twClassNames(
                  "flex h-6 items-center rounded-sm bg-badminton-50 px-2",
                  {
                    "bg-football-50": sportType === "football",
                    "bg-pickleball-50": sportType === "pickleball",
                  }
                )}
              >
                {sport ? (
                  <span
                    className={SubframeUtils.twClassNames(
                      "whitespace-nowrap text-caption-bold font-caption-bold text-badminton-700",
                      {
                        "text-football-700": sportType === "football",
                        "text-pickleball-700": sportType === "pickleball",
                      }
                    )}
                  >
                    {sport}
                  </span>
                ) : null}
              </div>
              <Badge variant="neutral">{skill}</Badge>
            </div>
            {fee ? (
              <span className="text-body-bold font-body-bold text-default-font">
                {fee}
              </span>
            ) : null}
          </div>
          <div className="flex w-full flex-col items-start gap-2">
            {title ? (
              <span className="line-clamp-1 text-heading-3 font-heading-3 text-default-font">
                {title}
              </span>
            ) : null}
            <div className="flex w-full items-center gap-2">
              <svg
                className="text-body font-body text-subtext-color"
                width="1em"
                height="1em"
                viewBox="0 0 24 24"
              >
                <path
                  d="M19 4h-1V2h-2v2H8V2H6v2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2m0 16H5V10h14z"
                  fill="currentColor"
                  fillOpacity="1"
                />
              </svg>
              {dateTime ? (
                <span className="line-clamp-1 text-caption font-caption text-subtext-color">
                  {dateTime}
                </span>
              ) : null}
            </div>
            <div className="flex w-full items-center gap-2">
              <svg
                className="text-body font-body text-subtext-color"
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
              {venue ? (
                <span className="line-clamp-1 text-caption font-caption text-subtext-color">
                  {venue}
                </span>
              ) : null}
            </div>
          </div>
          <div className="flex w-full flex-col items-start gap-2">
            <div className="flex w-full items-center justify-between">
              {players ? (
                <span className="text-caption-bold font-caption-bold text-default-font">
                  {players}
                </span>
              ) : null}
              {spotsLeft ? (
                <span
                  className={SubframeUtils.twClassNames(
                    "text-caption-bold font-caption-bold text-warning-700",
                    {
                      "text-error-700": fill === "full",
                      "text-success-700": fill === "half" || fill === "low",
                    }
                  )}
                >
                  {spotsLeft}
                </span>
              ) : null}
            </div>
            <div className="flex h-1.5 w-full flex-none items-start overflow-hidden rounded-full bg-neutral-100">
              <div
                className={SubframeUtils.twClassNames(
                  "flex items-start rounded-full bg-brand-600 h-full w-4/5",
                  {
                    "grow shrink-0 basis-0 self-stretch bg-neutral-400":
                      fill === "full",
                    "flex-none self-stretch w-1/2": fill === "half",
                    "flex-none self-stretch w-1/4": fill === "low",
                  }
                )}
              />
            </div>
          </div>
          <div className="flex w-full items-center justify-between border-t border-solid border-neutral-border pt-4 gap-3">
            <div className="flex min-w-[0px] grow shrink-0 basis-0 items-center gap-2">
              <Avatar size="small" image={organizerImage} />
              {organizer ? (
                <span className="line-clamp-1 text-caption font-caption text-subtext-color">
                  {organizer}
                </span>
              ) : null}
            </div>
            <Button
              variant={fill === "full" ? "secondary" : "primary"}
              size="small"
            >
              {fill === "full" ? "Vào danh sách chờ" : "Tham gia"}
            </Button>
          </div>
        </div>
      </div>
    );
  }
);

export const MatchCard = MatchCardRoot;
