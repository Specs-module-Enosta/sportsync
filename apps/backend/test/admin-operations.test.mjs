import assert from "node:assert/strict";
import { test } from "node:test";
import { PgDialect } from "drizzle-orm/pg-core";
import { HTTPException } from "hono/http-exception";
import worker from "../dist/worker.js";
import { app } from "../dist/app.js";
import {
  adminMaintenanceSchema,
  adminPlayerStatusSchema,
  adminReportStatusSchema,
  adminSettingsUpdateSchema,
  createViolationReportSchema,
} from "../dist/modules/admin/admin/admin.schema.js";
import { adminVenueQuerySchema, venueModerationSchema } from "../dist/modules/venue/courts/admin-venues.schema.js";
import { createViolationReport, updateSettings } from "../dist/modules/admin/admin/admin.service.js";
import { setTeamVisibility } from "../dist/modules/admin/admin/admin.repository.js";
import { openRooms } from "../dist/modules/player/matches/matches.repository.js";

const uuid = "11111111-1111-4111-8111-111111111111";
const otherUuid = "22222222-2222-4222-8222-222222222222";

const settingsValues = {
  systemName: "SportSync",
  supportEmail: "",
  supportPhone: "",
  maintenanceStartAt: null,
  maintenanceEndAt: null,
  maintenanceMessage: "",
  paymentTimeoutMinutes: null,
  withdrawalCutoffHours: null,
  bookingCancelCutoffHours: null,
  sosPostingFee: 10_000,
  cancellationPolicy: "",
};

test("admin moderation and settings schemas validate strict payloads", () => {
  assert.equal(adminPlayerStatusSchema.safeParse({ action: "LOCK", note: " " }).success, false);
  assert.equal(adminPlayerStatusSchema.safeParse({ action: "LOCK", note: "Reason" }).success, true);
  assert.equal(adminReportStatusSchema.safeParse({ status: "UNDER_VERIFICATION", note: "" }).success, false);
  assert.equal(adminReportStatusSchema.safeParse({ status: "CLOSED", note: "Verified" }).success, true);
  assert.equal(adminReportStatusSchema.safeParse({ status: "PENDING", note: "Nope" }).success, false);
  assert.equal(createViolationReportSchema.safeParse({
    reportedUserId: uuid, category: "OTHER", description: "short",
  }).success, false);
  assert.equal(createViolationReportSchema.safeParse({
    reportedUserId: uuid, category: "FAKE_ATTENDANCE", description: "Player asked someone else to check in.",
  }).success, true);
  assert.equal(adminVenueQuerySchema.parse({ status: "ALL", search: "court" }).status, "ALL");
  assert.equal(adminVenueQuerySchema.parse({}).status, "PENDING_REVIEW");
  assert.equal(adminVenueQuerySchema.safeParse({ status: "WRONG" }).success, false);
  assert.equal(venueModerationSchema.safeParse({ note: " " }).success, false);
  assert.equal(venueModerationSchema.safeParse({ note: "Suspended pending review" }).success, true);
});

test("settings require a note to apply and a valid maintenance window", () => {
  for (const fee of [0, 10_000, 1_000_000]) {
    assert.equal(adminSettingsUpdateSchema.safeParse({
      action: "SAVE_DRAFT", values: { ...settingsValues, sosPostingFee: fee },
    }).success, true);
  }
  for (const fee of [-1, 1.5, 1_000_001]) {
    assert.equal(adminSettingsUpdateSchema.safeParse({
      action: "SAVE_DRAFT", values: { ...settingsValues, sosPostingFee: fee },
    }).success, false);
  }
  assert.equal(adminSettingsUpdateSchema.safeParse({
    action: "SAVE_DRAFT", values: settingsValues,
  }).success, true);
  assert.equal(adminSettingsUpdateSchema.safeParse({
    action: "APPLY", values: settingsValues,
  }).success, false);
  assert.equal(adminSettingsUpdateSchema.safeParse({
    action: "APPLY", note: "Checked", values: settingsValues,
  }).success, true);
  assert.equal(adminSettingsUpdateSchema.safeParse({
    action: "APPLY", note: "Checked", values: { ...settingsValues, supportEmail: "bad-email" },
  }).success, false);
  assert.equal(adminMaintenanceSchema.safeParse({
    startAt: "2026-12-25T03:00:00.000Z",
    endAt: "2026-12-25T02:00:00.000Z",
    message: "Maintenance",
    note: "Checked",
  }).success, false);
  assert.equal(adminMaintenanceSchema.safeParse({
    startAt: "2026-12-25T01:00:00.000Z",
    endAt: "2026-12-25T02:00:00.000Z",
    message: "Maintenance",
    note: "Checked",
  }).success, true);
});

test("admin and user moderation endpoints require sessions in both shared runtimes", async () => {
  const endpoints = [
    ["GET", "/admin/overview"],
    ["GET", "/admin/players"],
    ["GET", "/admin/teams"],
    ["GET", "/admin/transactions"],
    ["GET", "/admin/trust-score"],
    ["GET", "/admin/reviews"],
    ["GET", "/admin/violation-reports"],
    ["GET", "/admin/settings"],
    ["POST", `/admin/players/${uuid}/status`],
    ["POST", `/admin/teams/${uuid}/visibility`],
    ["POST", `/admin/refunds/${uuid}/reconcile`],
    ["POST", `/admin/trust-score/appeals/${uuid}/decision`],
    ["POST", `/admin/reviews/${uuid}/moderate`],
    ["POST", `/admin/violation-reports/${uuid}/status`],
    ["POST", `/admin/venues/${uuid}/suspend`],
    ["POST", `/admin/venues/${uuid}/restore`],
    ["PATCH", "/admin/settings"],
    ["PATCH", "/admin/settings/maintenance"],
    ["POST", "/reports"],
    ["POST", "/reputation/appeals"],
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
      assert.deepEqual(await response.json(), { error: "Authentication required" });
    }
  }
});

test("moderation services reject invalid input before touching the database", async () => {
  await assert.rejects(createViolationReport({}, uuid, {
    reportedUserId: uuid, category: "OTHER", description: "Self report attempt",
  }), (error) => error instanceof HTTPException && error.status === 400);
  await assert.rejects(updateSettings({}, uuid, {
    action: "APPLY",
    note: "Checked",
    values: {
      ...settingsValues,
      maintenanceStartAt: "2026-12-25T01:00:00.000Z",
      maintenanceEndAt: null,
    },
  }), (error) => error instanceof HTTPException && error.status === 400);
});

test("open match discovery excludes admin-hidden teams", async () => {
  let predicate;
  const chain = {
    innerJoin: () => chain,
    where: (where) => { predicate = where; return chain; },
    orderBy: () => chain,
    limit: async () => [],
  };
  const db = { select: () => ({ from: () => chain }) };
  assert.deepEqual(await openRooms(db, new Date("2026-12-25T00:00:00.000Z")), { matches: [] });
  const query = new PgDialect().sqlToQuery(predicate);
  assert.match(query.sql, /hidden_at/);
  assert.ok(query.params.includes("OPEN"));
});

test("hiding a team records audit and host notification without cancelling it", async () => {
  const inserts = [];
  const hiddenAt = new Date();
  const tx = {
    execute: async () => {},
    select: () => ({
      from: () => ({
        where: async () => [{ id: uuid, hostUserId: otherUuid, hiddenAt: null, hiddenReason: null, status: "OPEN" }],
      }),
    }),
    update: () => ({
      set: (values) => ({
        where: () => ({
          returning: async () => [
            { id: uuid, hiddenAt: values.hiddenAt, hiddenReason: values.hiddenReason, status: "OPEN" },
          ],
        }),
      }),
    }),
    insert: () => ({
      values: (values) => { inserts.push(values); return Promise.resolve(); },
    }),
  };
  const db = { transaction: (run) => run(tx) };
  const result = await setTeamVisibility(db, uuid, otherUuid, {
    action: "HIDE", note: "Reported content",
  });
  assert.ok(result.hiddenAt instanceof Date);
  assert.equal(result.hiddenReason, "Reported content");
  assert.ok(inserts.some((value) => value.action === "TEAM_HIDDEN"));
  assert.ok(inserts.some((value) => value.type === "MATCH_MODERATION"));

  const alreadyHidden = {
    ...tx,
    select: () => ({
      from: () => ({
        where: async () => [{
          id: uuid, hostUserId: otherUuid, hiddenAt, hiddenReason: "Old", status: "OPEN",
        }],
      }),
    }),
  };
  await assert.rejects(
    setTeamVisibility({ transaction: (run) => run(alreadyHidden) }, uuid, otherUuid, {
      action: "HIDE", note: "Again",
    }),
    (error) => error instanceof HTTPException && error.status === 409,
  );
});
