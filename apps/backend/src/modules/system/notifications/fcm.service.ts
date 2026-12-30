import { and, eq, isNull, lt, or } from "drizzle-orm";
import { withDb } from "../../../db/client.js";
import { fcmDeviceTokens, notifications, users } from "../../../db/schema/index.js";
import type { AppEnv } from "../../../types.js";
import { localizeNotificationContent } from "./notifications.service.js";

type Bindings = AppEnv["Bindings"];
type PendingNotification = typeof notifications.$inferSelect;

let cachedAccessToken: string | undefined;
let cachedAccessTokenExpiry = 0;
let warnedMissingConfiguration = false;

function base64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function encodeJson(value: unknown): string {
  return base64Url(new TextEncoder().encode(JSON.stringify(value)));
}

function decodePem(value: string): Uint8Array {
  const base64 = value.replace(/\\n/g, "\n").replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g, "");
  const binary = atob(base64);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function requiredFirebaseConfig(env: Bindings) {
  const projectId = env.FIREBASE_PROJECT_ID?.trim();
  const clientEmail = env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = env.FIREBASE_PRIVATE_KEY?.trim();
  if (!projectId || !clientEmail || !privateKey) {
    if (!warnedMissingConfiguration) {
      console.error("FCM is disabled: configure FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY.");
      warnedMissingConfiguration = true;
    }
    return null;
  }
  return { projectId, clientEmail, privateKey };
}

async function accessToken(env: Bindings): Promise<string> {
  if (cachedAccessToken && cachedAccessTokenExpiry > Date.now() + 60_000) return cachedAccessToken;
  const config = requiredFirebaseConfig(env);
  if (!config) throw new Error("FCM service account is not configured");

  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${encodeJson({ alg: "RS256", typ: "JWT" })}.${encodeJson({
    iss: config.clientEmail,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  })}`;
  const pemBytes = decodePem(config.privateKey);
  const pemBuffer = new ArrayBuffer(pemBytes.byteLength);
  new Uint8Array(pemBuffer).set(pemBytes);
  const key = await crypto.subtle.importKey("pkcs8", pemBuffer, {
    name: "RSASSA-PKCS1-v1_5", hash: "SHA-256",
  }, false, ["sign"]);
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned));
  const assertion = `${unsigned}.${base64Url(new Uint8Array(signature))}`;
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  if (!response.ok) throw new Error(`FCM OAuth token request failed (${response.status})`);
  const result = await response.json() as { access_token?: string; expires_in?: number };
  if (!result.access_token) throw new Error("FCM OAuth response did not include an access token");
  cachedAccessToken = result.access_token;
  cachedAccessTokenExpiry = Date.now() + Math.max(60, result.expires_in ?? 3600) * 1000;
  return cachedAccessToken;
}

async function sendToToken(env: Bindings, token: string, notification: PendingNotification, role: string) {
  const config = requiredFirebaseConfig(env);
  if (!config) return { sent: false, invalid: false, retry: true };
  const matchUrl = notification.matchRoomId
    ? `/nguoi-choi/chi-tiet-doi-cua-toi?matchId=${encodeURIComponent(notification.matchRoomId)}`
    : "/nguoi-choi/trung-tam-thong-bao";
  const url = role === "ADMIN" || notification.type === "PAYMENT_RECONCILIATION"
    ? notification.type === "PAYMENT_RECONCILIATION" ? "/quan-tri/giao-dich-hoan-tien" : "/quan-tri/thong-bao"
    : role === "VENUE_OWNER" || notification.type === "BOOKING_REQUEST"
    ? notification.courtBookingId
      ? `/doi-tac/chi-tiet-luot-dat?bookingId=${encodeURIComponent(notification.courtBookingId)}`
      : "/doi-tac/quan-ly-luot-dat"
    : notification.category === "WALLET" || notification.category === "PAYMENT" || notification.type === "TOPUP"
    ? "/nguoi-choi/giao-dich-cua-toi"
    : notification.courtBookingId
    ? `/nguoi-choi/trang-thai-dat-san?bookingId=${encodeURIComponent(notification.courtBookingId)}`
    : matchUrl;
  const targetUrl = notification.targetUrl?.startsWith("/") && !notification.targetUrl.startsWith("//") &&
    !notification.targetUrl.includes("\\") ? notification.targetUrl : url;
  const isFinancialNotification = ["PAYMENT", "WALLET"].includes(notification.category) ||
    ["TOPUP", "REFUND", "PAYMENT_CONFIRMED", "SETTLEMENT_REQUIRED", "PAYMENT_RECONCILIATION"].includes(notification.type);
  const localized = localizeNotificationContent(notification.type, notification.title, notification.body);
  const pushBody = isFinancialNotification
    ? "Có cập nhật giao dịch. Mở Sport Sync để xem chi tiết."
    : localized.body;
  const tokenValue = await accessToken(env);
  const response = await fetch(`https://fcm.googleapis.com/v1/projects/${encodeURIComponent(config.projectId)}/messages:send`, {
    method: "POST",
    headers: { Authorization: `Bearer ${tokenValue}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      message: {
        token,
        notification: { title: localized.title, body: pushBody },
        data: {
          notificationId: notification.id,
          type: notification.type,
          url: targetUrl,
        },
        webpush: { headers: { TTL: "86400", Urgency: "normal" } },
      },
    }),
  });
  if (response.ok) return { sent: true, invalid: false, retry: false };

  let errorCode = "FCM_SEND_FAILED";
  try {
    const payload = await response.json() as { error?: { status?: string; details?: Array<{ errorCode?: string }> } };
    errorCode = payload.error?.details?.find((detail) => detail.errorCode)?.errorCode ?? payload.error?.status ?? errorCode;
  } catch { /* Keep a safe generic error code. */ }
  const invalid = ["UNREGISTERED", "INVALID_ARGUMENT"].includes(errorCode);
  console.error("FCM push delivery failed", { status: response.status, code: errorCode });
  return { sent: false, invalid, retry: !invalid && ([401, 403, 408, 429].includes(response.status) || response.status >= 500) };
}

export async function dispatchPendingNotifications(env: Bindings): Promise<void> {
  if (!env.DATABASE_URL || !requiredFirebaseConfig(env)) return;
  try {
    const pending = await withDb(env.DATABASE_URL, (db) => db.select().from(notifications)
      .where(and(isNull(notifications.pushSentAt), or(
        isNull(notifications.pushClaimedAt),
        lt(notifications.pushClaimedAt, new Date(Date.now() - 5 * 60_000)),
      )))
      .orderBy(notifications.createdAt).limit(50));

    for (const notification of pending) {
      const claimed = await withDb(env.DATABASE_URL, async (db) => db.update(notifications)
        .set({ pushClaimedAt: new Date() })
        .where(and(eq(notifications.id, notification.id), isNull(notifications.pushSentAt), or(
          isNull(notifications.pushClaimedAt),
          lt(notifications.pushClaimedAt, new Date(Date.now() - 5 * 60_000)),
        )))
        .returning({ id: notifications.id }));
      if (!claimed.length) continue;

      try {
        const devices = await withDb(env.DATABASE_URL, (db) => db.select({
          id: fcmDeviceTokens.id, token: fcmDeviceTokens.token, role: users.role,
        }).from(fcmDeviceTokens).innerJoin(users, eq(users.id, fcmDeviceTokens.userId))
          .where(and(eq(fcmDeviceTokens.userId, notification.userId), eq(fcmDeviceTokens.active, true))));
        let retry = false;
        for (const device of devices) {
          const result = await sendToToken(env, device.token, notification, device.role);
          if (result.invalid) {
            await withDb(env.DATABASE_URL, (db) => db.update(fcmDeviceTokens)
              .set({ active: false, updatedAt: new Date() }).where(eq(fcmDeviceTokens.id, device.id)));
          } else if (result.retry) retry = true;
        }
        await withDb(env.DATABASE_URL, (db) => db.update(notifications).set({
          pushSentAt: retry ? null : new Date(),
          pushClaimedAt: retry ? null : notification.pushClaimedAt,
        }).where(eq(notifications.id, notification.id)));
      } catch (error) {
        console.error("FCM notification dispatch failed", error instanceof Error ? error.message : "unknown error");
        await withDb(env.DATABASE_URL, (db) => db.update(notifications)
          .set({ pushClaimedAt: null }).where(eq(notifications.id, notification.id)));
      }
    }
  } catch (error) {
    console.error("FCM pending notification scan failed", error instanceof Error ? error.message : "unknown error");
  }
}

export function schedulePendingNotificationDispatch(
  env: Bindings,
  context?: { waitUntil(promise: Promise<unknown>): void },
) {
  const task = dispatchPendingNotifications(env);
  try {
    if (context) context.waitUntil(task);
    else void task;
  } catch { void task; }
}
