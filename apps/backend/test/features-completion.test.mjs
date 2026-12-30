import assert from "node:assert/strict";
import { test } from "node:test";
import { HTTPException } from "hono/http-exception";
import worker from "../dist/worker.js";
import { app } from "../dist/app.js";
import { adminAuditQuerySchema, adminBroadcastSchema } from "../dist/modules/admin/admin/admin.schema.js";
import { createReviewSchema } from "../dist/modules/player/reviews/reviews.schema.js";
import { createReview } from "../dist/modules/player/reviews/reviews.repository.js";
import { broadcastNotifications } from "../dist/modules/admin/admin/admin.repository.js";
import { maintenanceWindow, publicSettings } from "../dist/modules/system/settings/settings.service.js";

const uuid = "11111111-1111-4111-8111-111111111111";
const baseSettings = {
  systemName: "SportSync",
  supportEmail: "support@sportsync.dev",
  supportPhone: "0900000000",
  maintenanceActive: false,
  maintenanceStartAt: null,
  maintenanceEndAt: null,
  maintenanceMessage: "",
  paymentTimeoutMinutes: null,
  withdrawalCutoffHours: null,
  bookingCancelCutoffHours: null,
  cancellationPolicy: "",
};

test("new admin and community schemas validate strict payloads", () => {
  assert.equal(adminAuditQuerySchema.parse({}).search, "");
  assert.equal(adminAuditQuerySchema.safeParse({ limit: "10" }).success, false);
  assert.equal(adminBroadcastSchema.safeParse({ audience: "ALL", title: "Hi", body: "Body" }).success, true);
  assert.equal(adminBroadcastSchema.safeParse({ audience: "GUEST", title: "Hi", body: "Body" }).success, false);
  assert.equal(adminBroadcastSchema.safeParse({ audience: "ALL", title: " ", body: "Body" }).success, false);
  assert.equal(createReviewSchema.safeParse({ revieweeParticipantId: uuid, rating: 5 }).success, true);
  assert.equal(createReviewSchema.safeParse({ revieweeParticipantId: uuid, rating: 6 }).success, false);
  assert.equal(createReviewSchema.safeParse({ revieweeParticipantId: uuid, rating: 5, extra: true }).success, false);
});

test("maintenance window is active only inside the scheduled range", () => {
  const start = new Date("2026-12-25T01:00:00.000Z");
  const end = new Date("2026-12-25T03:00:00.000Z");
  const enabled = { ...baseSettings, maintenanceActive: true, maintenanceStartAt: start, maintenanceEndAt: end, maintenanceMessage: "Bảo trì hệ thống" };
  assert.equal(maintenanceWindow(enabled, new Date("2026-12-25T02:00:00.000Z")).active, true);
  assert.equal(maintenanceWindow(enabled, new Date("2026-12-25T04:00:00.000Z")).active, false);
  assert.equal(maintenanceWindow({ ...enabled, maintenanceActive: false }, new Date("2026-12-25T02:00:00.000Z")).active, false);
  assert.equal(publicSettings(enabled, new Date("2026-12-25T02:00:00.000Z")).maintenanceMessage, "Bảo trì hệ thống");
  assert.equal(publicSettings(enabled, new Date("2026-12-25T04:00:00.000Z")).maintenanceMessage, "");
});

test("new admin and community endpoints require sessions in both shared runtimes", async () => {
  const endpoints = [
    ["GET", "/admin/sports"],
    ["GET", "/admin/audit-log"],
    ["POST", "/admin/notifications/broadcast"],
    ["GET", "/reports/options"],
    ["POST", "/reports"],
    ["GET", "/reputation/me"],
    ["POST", "/reputation/appeals"],
    ["GET", "/reviews/me"],
    ["POST", "/reviews"],
  ];
  for (const [method, path] of endpoints) {
    const request = () => new Request(`https://sportsync.test${path}`, {
      method,
      headers: { Origin: "https://sportsync.test", "Content-Type": "application/json" },
      ...(method === "GET" ? {} : { body: JSON.stringify({}) }),
    });
    for (const response of [
      await worker.fetch(request(), { AUTH_SECRET: "a".repeat(32) }),
      await app.fetch(request(), { AUTH_SECRET: "a".repeat(32) }),
    ]) {
      assert.equal(response.status, 401, path);
    }
  }
});

test("review creation rejects self review before writes", async () => {
  const tx = {
    select: () => ({ from: () => ({ where: async () => [{ id: uuid, matchRoomId: uuid, userId: uuid }] }) }),
    insert: () => { throw new Error("unexpected insert"); },
    update: () => { throw new Error("unexpected update"); },
  };
  await assert.rejects(
    createReview({ transaction: (run) => run(tx) }, uuid, { revieweeParticipantId: uuid, rating: 5 }),
    (error) => error instanceof HTTPException && error.status === 409,
  );
});

test("broadcast creates notifications for active recipients and writes audit", async () => {
  const inserted = [];
  const tx = {
    select: () => ({
      from: () => ({
        where: async () => [{ id: uuid }, { id: "22222222-2222-4222-8222-222222222222" }],
      }),
    }),
    insert: () => ({
      values: (value) => {
        inserted.push(value);
        return Promise.resolve();
      },
    }),
  };
  const result = await broadcastNotifications({ transaction: (run) => run(tx) }, uuid, {
    audience: "PLAYER", title: "Thông báo", body: "Nội dung", note: "Kiểm tra",
  });
  assert.equal(result.recipientCount, 2);
  assert.equal(inserted.length, 2);
  const rows = inserted[0];
  assert.equal(rows.length, 2);
  assert.equal(rows[0].type, "ADMIN_BROADCAST");
  assert.equal(inserted[1].action, "NOTIFICATION_BROADCAST");
});
