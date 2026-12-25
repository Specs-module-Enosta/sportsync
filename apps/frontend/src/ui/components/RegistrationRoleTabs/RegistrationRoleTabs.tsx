"use client";

import React from "react";
import * as SubframeCore from "@subframe/core";
import * as SubframeUtils from "../../utils";

export interface ItemProps extends React.HTMLAttributes<HTMLDivElement> {
  disabled?: boolean;
  active?: boolean;
  icon?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

const Item = React.forwardRef<HTMLDivElement, ItemProps>(function Item(
  {
    disabled = false,
    active = false,
    icon = null,
    children,
    className,
    ...otherProps
  }: ItemProps,
  ref
) {
  return (
    <div
      className={SubframeUtils.twClassNames(
        "group/bba33893 flex h-10 cursor-pointer items-center justify-center gap-2 border-b border-solid border-[#e5e5e5] px-2 py-0.5",
        {
          "border-b-2 border-x-0 border-t-0 border-solid border-[#171717] pb-px":
            active,
          "opacity-50 pointer-events-none": disabled,
        },
        className
      )}
      ref={ref}
      {...otherProps}
    >
      {icon ? (
        <SubframeCore.IconWrapper
          className={SubframeUtils.twClassNames(
            "font-['Inter'] text-[14px] font-[400] leading-[20px] text-[#737373] group-hover/bba33893:text-[#171717]",
            {
              "text-[#171717]": active,
              "group-hover/bba33893:text-[#a3a3a3]": disabled,
            }
          )}
        >
          {icon}
        </SubframeCore.IconWrapper>
      ) : null}
      {children ? (
        <span
          className={SubframeUtils.twClassNames(
            "font-['Inter'] text-[14px] font-[400] leading-[20px] text-[#737373] group-hover/bba33893:text-[#171717]",
            {
              "text-[#171717]": active,
              "group-hover/bba33893:text-[#a3a3a3]": disabled,
            }
          )}
        >
          {children}
        </span>
      ) : null}
    </div>
  );
});

export interface RegistrationRoleTabsRootProps
  extends React.HTMLAttributes<HTMLDivElement> {
  children?: React.ReactNode;
  className?: string;
}

const RegistrationRoleTabsRoot = React.forwardRef<
  HTMLDivElement,
  RegistrationRoleTabsRootProps
>(function RegistrationRoleTabsRoot(
  { children, className, ...otherProps }: RegistrationRoleTabsRootProps,
  ref
) {
  return (
    <div
      className={SubframeUtils.twClassNames("flex w-full items-end", className)}
      ref={ref}
      {...otherProps}
    >
      {children ? (
        <div className="flex items-start self-stretch">{children}</div>
      ) : null}
      <div className="flex grow shrink-0 basis-0 flex-col items-start gap-2 self-stretch border-b border-solid border-[#e5e5e5]" />
    </div>
  );
});

export const RegistrationRoleTabs = Object.assign(RegistrationRoleTabsRoot, {
  Item,
});
