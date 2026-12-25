import React from "react";
import { NotificationMenu } from "../NotificationMenu";

export const AdminNotificationMenu = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  function AdminNotificationMenu({ className }, ref) {
    return <NotificationMenu ref={ref} className={className} />;
  },
);
