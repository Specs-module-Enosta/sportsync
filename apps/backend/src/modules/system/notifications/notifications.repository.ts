import { and, desc, eq, isNull, lt, or, sql } from "drizzle-orm";
import type { Db } from "../../../db/client.js";
import { fcmDeviceTokens, notifications } from "../../../db/schema/index.js";
import { localizeNotificationContent } from "./notifications.service.js";

export async function listForUser(db: Db, userId: string, input: { limit: number; cursor?: string }) {
  const [cursorRow] = input.cursor ? await db.select({
    id: notifications.id,
    createdAt: notifications.createdAt,
  }).from(notifications).where(and(
    eq(notifications.id, input.cursor),
    eq(notifications.userId, userId),
  )).limit(1) : [];
  if (input.cursor && !cursorRow) return { invalidCursor: true as const };

  const conditions = [eq(notifications.userId, userId)];
  if (cursorRow) conditions.push(or(
    lt(notifications.createdAt, cursorRow.createdAt),
    and(eq(notifications.createdAt, cursorRow.createdAt), lt(notifications.id, cursorRow.id)),
  )!);

  const rows = await db.select({
    id: notifications.id,
    type: notifications.type,
    category: notifications.category,
    title: notifications.title,
    body: notifications.body,
    entityType: notifications.entityType,
    entityId: notifications.entityId,
    targetUrl: notifications.targetUrl,
    matchRoomId: notifications.matchRoomId,
    courtBookingId: notifications.courtBookingId,
    readAt: notifications.readAt,
    createdAt: notifications.createdAt,
  }).from(notifications)
    .where(and(...conditions))
    .orderBy(desc(notifications.createdAt), desc(notifications.id)).limit(input.limit + 1);
  const [count] = await db.select({ value: sql<number>`count(*)::int` })
    .from(notifications).where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
  const hasMore = rows.length > input.limit;
  const items = hasMore ? rows.slice(0, input.limit) : rows;
  return {
    invalidCursor: false as const,
    notifications: items.map((item) => ({
      ...item,
      ...localizeNotificationContent(item.type, item.title, item.body),
    })),
    unreadCount: count?.value ?? 0,
    nextCursor: hasMore ? items.at(-1)?.id ?? null : null,
  };
}

export async function unreadCountForUser(db: Db, userId: string) {
  const [count] = await db.select({ value: sql<number>`count(*)::int` })
    .from(notifications).where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
  return count?.value ?? 0;
}

export async function markRead(db: Db, userId: string, notificationId: string) {
  const [row] = await db.update(notifications).set({ readAt: new Date() })
    .where(and(eq(notifications.id, notificationId), eq(notifications.userId, userId)))
    .returning({ id: notifications.id });
  return Boolean(row);
}

export async function markAllRead(db: Db, userId: string) {
  const rows = await db.update(notifications).set({ readAt: new Date() })
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)))
    .returning({ id: notifications.id });
  return rows.length;
}

export async function registerToken(db: Db, userId: string, token: string, deviceLabel?: string) {
  const now = new Date();
  await db.insert(fcmDeviceTokens).values({
    userId, token, deviceLabel: deviceLabel ?? null, active: true,
    updatedAt: now, lastUsedAt: now,
  }).onConflictDoUpdate({
    target: fcmDeviceTokens.token,
    set: { userId, deviceLabel: deviceLabel ?? null, active: true, updatedAt: now, lastUsedAt: now },
  });
}

export async function unregisterToken(db: Db, userId: string, token: string) {
  const rows = await db.update(fcmDeviceTokens).set({ active: false, updatedAt: new Date() })
    .where(and(eq(fcmDeviceTokens.userId, userId), eq(fcmDeviceTokens.token, token)))
    .returning({ id: fcmDeviceTokens.id });
  return rows.length > 0;
}
