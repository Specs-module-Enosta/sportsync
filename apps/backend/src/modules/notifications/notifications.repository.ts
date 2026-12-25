import { and, desc, eq, isNull, sql } from "drizzle-orm";
import type { Db } from "../../db/client.js";
import { fcmDeviceTokens, notifications } from "../../db/schema/index.js";

export async function listForUser(db: Db, userId: string) {
  const rows = await db.select({
    id: notifications.id,
    type: notifications.type,
    title: notifications.title,
    body: notifications.body,
    matchRoomId: notifications.matchRoomId,
    courtBookingId: notifications.courtBookingId,
    readAt: notifications.readAt,
    createdAt: notifications.createdAt,
  }).from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt)).limit(100);
  const [count] = await db.select({ value: sql<number>`count(*)::int` })
    .from(notifications).where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
  return { notifications: rows, unreadCount: count?.value ?? 0 };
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
