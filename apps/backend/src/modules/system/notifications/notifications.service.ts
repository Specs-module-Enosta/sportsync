import type { Tx } from "../../../db/client.js";
import { notifications } from "../../../db/schema/index.js";

export type NotificationCategory = "BOOKING" | "VENUE" | "WALLET" | "PAYMENT" | "MATCH" | "INVITATION" | "ACCOUNT" | "SYSTEM";

export type CreateNotificationInput = {
  userId: string;
  type: string;
  title: string;
  body: string;
  category?: NotificationCategory;
  entityType?: string;
  entityId?: string;
  targetUrl?: string;
  matchRoomId?: string;
  courtBookingId?: string;
  dedupeKey?: string;
};

const matchReasonLabels: Record<string, string> = {
  HOST_DEPOSIT_EXPIRED: "đội trưởng quá hạn đóng cọc",
  SETTLEMENT_EXPIRED: "quá hạn thanh toán phần còn lại",
  VENUE_NOT_APPROVED: "sân chưa duyệt yêu cầu đặt sân",
  NOT_ENOUGH_PAID_PLAYERS: "chưa đủ người chơi đã thanh toán",
  VENUE_REJECTED: "sân từ chối yêu cầu đặt sân",
  LATE_OR_CANCELLED_PAYMENT: "thanh toán quá hạn hoặc trận đã bị hủy",
  EXCESS_SETTLEMENT: "thanh toán vượt số tiền cần thiết",
};

export function localizeNotificationContent(type: string, title: string, body: string) {
  if (type === "ACCOUNT_REGISTERED" &&
    (title === "Account created" || body.startsWith("Welcome to Sport Sync."))) {
    return {
      title: "Tài khoản đã được tạo",
      body: "Chào mừng bạn đến với Sport Sync. Tài khoản của bạn đã sẵn sàng.",
    };
  }
  if (type === "VENUE_CREATED" && (title === "Venue created successfully" || body.includes("is ready to manage on Sport Sync."))) {
    const venueName = body.match(/^(.+?) is ready to manage on Sport Sync\.$/)?.[1];
    return {
      title: "Cụm sân đã được tạo",
      body: venueName ? `Cụm sân ${venueName} đã sẵn sàng hoạt động.` : "Cụm sân đã sẵn sàng hoạt động.",
    };
  }
  if (type === "VENUE_UPDATED" && (title === "Venue information updated" || body.includes("venue details were updated successfully."))) {
    const venueName = body.match(/^(.+?) venue details were updated successfully\.$/)?.[1];
    return {
      title: "Đã lưu thay đổi cụm sân",
      body: venueName
        ? `Thông tin cụm sân ${venueName} đã được cập nhật thành công.`
        : "Thông tin cụm sân đã được cập nhật thành công.",
    };
  }
  if (type === "BOOKING_CONFIRMED" && title === "Booking confirmed" && body === "The booking was confirmed.") {
    return { title: "Đặt sân thành công", body: "Lượt đặt sân đã được xác nhận." };
  }
  if (type === "MATCH_CANCELLED" || type === "REFUND") {
    const localizedBody = body.replace(
      /(?:Trận đã hủy: |Yêu cầu đặt sân đã hủy: |Đã hoàn \d+ VND vào ví do )(HOST_DEPOSIT_EXPIRED|SETTLEMENT_EXPIRED|VENUE_NOT_APPROVED|NOT_ENOUGH_PAID_PLAYERS|VENUE_REJECTED|LATE_OR_CANCELLED_PAYMENT|EXCESS_SETTLEMENT)(?=\.)/g,
      (match, reason: string) => match.replace(reason, matchReasonLabels[reason]),
    );
    return { title, body: localizedBody };
  }
  return { title, body };
}

function notificationValues(input: CreateNotificationInput) {
  const targetUrl = input.targetUrl;
  if (targetUrl) {
    const target = new URL(targetUrl, "https://sportsync.invalid");
    if (!targetUrl.startsWith("/") || targetUrl.startsWith("//") || target.origin !== "https://sportsync.invalid") {
      throw new Error("Notification target must be a same-origin path");
    }
  }
  const localized = localizeNotificationContent(input.type, input.title.trim(), input.body.trim());
  return {
    userId: input.userId,
    type: input.type,
    category: input.category ?? "SYSTEM",
    title: localized.title.slice(0, 160),
    body: localized.body,
    entityType: input.entityType ?? null,
    entityId: input.entityId ?? null,
    targetUrl: targetUrl ?? null,
    matchRoomId: input.matchRoomId ?? null,
    courtBookingId: input.courtBookingId ?? null,
    dedupeKey: input.dedupeKey ?? null,
  };
}

export async function createNotification(tx: Tx, input: CreateNotificationInput) {
  const values = notificationValues(input);
  const insert = tx.insert(notifications).values(values);
  if (input.dedupeKey) {
    const conflictAware = insert as typeof insert & {
      onConflictDoNothing?: (options: { target: typeof notifications.dedupeKey }) => typeof insert;
    };
    const query = typeof conflictAware.onConflictDoNothing === "function"
      ? conflictAware.onConflictDoNothing({ target: notifications.dedupeKey })
      : conflictAware;
    if (typeof query.returning !== "function") return await (query as unknown as Promise<Array<{ id: string }>>);
    const [created] = await query.returning({ id: notifications.id });
    return created ?? null;
  }
  const [created] = await tx.insert(notifications).values(values).returning({ id: notifications.id });
  return created ?? null;
}

export async function createNotifications(tx: Tx, inputs: CreateNotificationInput[]) {
  if (!inputs.length) return [];
  const values = inputs.map(notificationValues);
  const insert = tx.insert(notifications).values(values);
  const conflictAware = insert as typeof insert & {
    onConflictDoNothing?: (options: { target: typeof notifications.dedupeKey }) => typeof insert;
  };
  const query = values.some((value) => value.dedupeKey) && typeof conflictAware.onConflictDoNothing === "function"
    ? conflictAware.onConflictDoNothing({ target: notifications.dedupeKey })
    : conflictAware;
  if (typeof query.returning !== "function") return await (query as unknown as Promise<Array<{ id: string }>>);
  return query.returning({ id: notifications.id });
}
