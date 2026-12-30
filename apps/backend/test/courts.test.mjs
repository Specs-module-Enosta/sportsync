import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createAdaptorServer } from "@hono/node-server";
import { app } from "../dist/app.js";
import worker from "../dist/worker.js";
import {
  autoGenerateWeekSlotsSchema,
  courtScheduleSchema,
  batchUpdatePricingSchema,
  createCourtSchema,
  createCourtSlotsSchema,
  updateCourtSchema,
  updateCourtSlotSchema,
  updateOwnerProfileSchema,
  updateVenueSchema,
} from "../dist/modules/venue/courts/courts.schema.js";
import { areMatchFormatsValid } from "../dist/modules/venue/courts/match-formats.js";

const ENV = { AUTH_SECRET: "a".repeat(32) };
const SAMPLE_UUID = "00000000-0000-4000-8000-000000000001";

let server;
let baseUrl;

before(async () => {
  server = createAdaptorServer({ fetch: (request) => app.fetch(request, ENV) });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
});

const protectedEndpoints = [
  ["GET", "/courts/owner-profile"],
  ["PATCH", "/courts/owner-profile"],
  ["GET", "/courts/sports"],
  ["GET", "/courts/venues"],
  ["PATCH", `/courts/venues/${SAMPLE_UUID}`],
  ["DELETE", `/courts/venues/${SAMPLE_UUID}`],
  ["GET", "/courts/owner"],
  ["POST", "/courts"],
  ["PATCH", `/courts/${SAMPLE_UUID}`],
  ["DELETE", `/courts/${SAMPLE_UUID}`],
  ["GET", `/courts/${SAMPLE_UUID}/schedule`],
  ["PUT", `/courts/${SAMPLE_UUID}/schedule`],
  ["PATCH", `/courts/${SAMPLE_UUID}/pricing`],
  ["POST", `/courts/${SAMPLE_UUID}/slots`],
  ["POST", `/courts/${SAMPLE_UUID}/slots/auto-week`],
  ["PATCH", `/courts/${SAMPLE_UUID}/slots/${SAMPLE_UUID}`],
  ["POST", `/courts/${SAMPLE_UUID}/slots/${SAMPLE_UUID}/remove`],
  ["POST", `/courts/${SAMPLE_UUID}/slots/${SAMPLE_UUID}/lock`],
  ["POST", `/courts/${SAMPLE_UUID}/slots/${SAMPLE_UUID}/unlock`],
];

test("Node runtime: all venue & court management endpoints require authentication", async () => {
  for (const [method, path] of protectedEndpoints) {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      ...(method === "GET" ? {} : { headers: { "Content-Type": "application/json" }, body: "{}" }),
    });
    assert.equal(response.status, 401, `${method} ${path} should return 401`);
    assert.deepEqual(await response.json(), { error: "Authentication required" });
  }
});

test("Cloudflare Worker runtime: all venue & court management endpoints require authentication", async () => {
  for (const [method, path] of protectedEndpoints) {
    const response = await worker.fetch(
      new Request(`https://sportsync.test${path}`, {
        method,
        ...(method === "GET" ? {} : { headers: { "Content-Type": "application/json" }, body: "{}" }),
      }),
      ENV,
    );
    assert.equal(response.status, 401, `Worker ${method} ${path} should return 401`);
    assert.deepEqual(await response.json(), { error: "Authentication required" });
  }
});

test("Courts & venues Zod schemas validate payloads accurately", () => {
  assert.equal(updateVenueSchema.safeParse({}).success, false);
  assert.equal(updateVenueSchema.safeParse({ name: "Cụm sân Sơn Trà" }).success, true);

  assert.equal(
    createCourtSchema.safeParse({
      venueId: SAMPLE_UUID,
      sportId: 1,
      name: "Cầu lông 1",
      surfaceType: "Thảm PVC",
      matchFormats: ["1v1", "2v2"],
    }).success,
    true,
  );
  assert.equal(createCourtSchema.safeParse({
    venueId: SAMPLE_UUID, sportId: 1, name: "Cầu lông 1", matchFormats: ["1v1", "1v1"],
  }).success, false);
  assert.equal(createCourtSchema.safeParse({
    venueId: SAMPLE_UUID, sportId: 1, name: "Cầu lông 1", matchFormats: ["3v3"],
  }).success, false);
  assert.equal(createCourtSchema.safeParse({
    venueId: SAMPLE_UUID, sportId: 1, name: "Cầu lông 1", matchFormats: [],
  }).success, false);
  assert.equal(areMatchFormatsValid("BADMINTON", ["1v1", "2v2"]), true);
  assert.equal(areMatchFormatsValid("PICKLEBALL", ["5v5"]), false);
  assert.equal(areMatchFormatsValid("FOOTBALL", ["5v5", "7v7", "11v11"]), true);
  assert.equal(areMatchFormatsValid("FOOTBALL", ["2v2"]), false);
  assert.equal(areMatchFormatsValid("UNKNOWN", ["1v1"]), false);
  assert.equal(updateCourtSchema.safeParse({ matchFormats: ["5v5"] }).success, true);
  assert.equal(updateCourtSchema.safeParse({}).success, false);
  assert.equal(updateCourtSchema.safeParse({ status: "MAINTENANCE" }).success, true);
  assert.equal(updateCourtSchema.safeParse({ status: "UNKNOWN" }).success, false);

  assert.equal(
    createCourtSlotsSchema.safeParse({
      slots: [
        {
          startsAt: "2026-12-25T08:00:00+07:00",
          endsAt: "2026-12-25T09:00:00+07:00",
          price: 120000,
        },
      ],
    }).success,
    true,
  );
  assert.equal(updateCourtSlotSchema.safeParse({}).success, false);
  assert.equal(updateCourtSlotSchema.safeParse({ price: 150000 }).success, true);
  assert.equal(
    batchUpdatePricingSchema.safeParse({
      price: 140000,
      fromDate: "2026-12-25",
      startHour: 17,
      endHour: 22,
    }).success,
    true,
  );
  assert.equal(batchUpdatePricingSchema.safeParse({ price: -5 }).success, false);
  assert.equal(updateOwnerProfileSchema.safeParse({}).success, false);
  assert.equal(updateOwnerProfileSchema.safeParse({ displayName: "Chủ sân Hải Châu", phone: "0905 123 456" }).success, true);
  assert.equal(updateOwnerProfileSchema.safeParse({ phone: "123" }).success, false);

  assert.equal(autoGenerateWeekSlotsSchema.safeParse({ days: 7 }).success, true);
  assert.equal(autoGenerateWeekSlotsSchema.safeParse({ price: 100000 }).success, false);
  assert.equal(autoGenerateWeekSlotsSchema.safeParse({ startDate: "2027-02-29" }).success, false);
  assert.equal(courtScheduleSchema.safeParse({
    enabled: true,
    days: [{ dayOfWeek: 1, openTime: "06:00", closeTime: "22:00",
      durationMinutes: 60, price: 150000 }],
    closedDates: ["2027-01-04"],
  }).success, true);
  assert.equal(courtScheduleSchema.safeParse({
    enabled: true, days: [], closedDates: [],
  }).success, false);
  assert.equal(courtScheduleSchema.safeParse({
    enabled: true,
    days: [{ dayOfWeek: 1, openTime: "06:00", closeTime: "22:00",
      durationMinutes: 60, price: 150000.5 }],
    closedDates: [],
  }).success, false);
  assert.equal(
    autoGenerateWeekSlotsSchema.safeParse({
      days: 10,
    }).success,
    false,
  );
  assert.equal(
    autoGenerateWeekSlotsSchema.safeParse({
      openTime: "22:00",
      closeTime: "06:00",
      price: 100000,
    }).success,
    false,
  );
});
