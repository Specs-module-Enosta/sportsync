import assert from "node:assert/strict";
import { test } from "node:test";
import { PgDialect } from "drizzle-orm/pg-core";
import { HTTPException } from "hono/http-exception";
import worker from "../dist/worker.js";
import { app } from "../dist/app.js";
import { createVenueSchema, updateVenueSchema } from "../dist/modules/venue/courts/courts.schema.js";
import { adminVenueQuerySchema, venueDecisionSchema } from "../dist/modules/venue/courts/admin-venues.schema.js";
import { createVenue } from "../dist/modules/venue/courts/courts.service.js";
import { decideVenue } from "../dist/modules/venue/courts/admin-venues.service.js";
import { updateVenueById } from "../dist/modules/venue/courts/courts.repository.js";
import { availableSlots, createRoom } from "../dist/modules/player/matches/matches.repository.js";
import { venues } from "../dist/db/schema/venue/venues.js";

const uuid = "11111111-1111-4111-8111-111111111111";
const input = { name: "Court House", address: "1 Main St", areaName: "Center", city: "Da Nang", openTime: "00:00", closeTime: "24:00" };

test("venue creation requires identity and opening hours; owner cannot submit a status", () => {
  assert.deepEqual(createVenueSchema.parse(input), input);
  for (const body of [{ ...input, status: "ACTIVE" }, { ...input, address: " " }, {}]) {
    assert.equal(createVenueSchema.safeParse(body).success, false);
  }
  assert.equal(updateVenueSchema.safeParse({ name: "Edited" }).success, true);
  assert.equal(updateVenueSchema.safeParse({ status: "ACTIVE" }).success, false);
  assert.equal(updateVenueSchema.safeParse({}).success, false);
});

test("venue coordinates must be valid and sent as a pair", () => {
  assert.equal(createVenueSchema.safeParse({ ...input, latitude: 16.05, longitude: 108.2 }).success, true);
  for (const body of [
    { ...input, latitude: 16.05 },
    { ...input, longitude: 108.2 },
    { ...input, latitude: 91, longitude: 108.2 },
    { ...input, latitude: 16.05, longitude: 181 },
    { ...input, latitude: Number.NaN, longitude: 108.2 },
  ]) {
    assert.equal(createVenueSchema.safeParse(body).success, false, JSON.stringify(body));
  }
  assert.equal(updateVenueSchema.safeParse({ latitude: 16.05, longitude: 108.2 }).success, true);
  assert.equal(updateVenueSchema.safeParse({ latitude: 16.05 }).success, false);
});

test("admin decision validates status and a nonblank rejection reason", () => {
  assert.equal(adminVenueQuerySchema.parse({ status: "PENDING_REVIEW" }).status, "PENDING_REVIEW");
  assert.equal(adminVenueQuerySchema.safeParse({ status: "WRONG" }).success, false);
  assert.equal(venueDecisionSchema.safeParse({ decision: "REJECTED" }).success, false);
  assert.equal(venueDecisionSchema.safeParse({ decision: "REJECTED", reason: "  " }).success, false);
  assert.equal(venueDecisionSchema.safeParse({ decision: "REJECTED", reason: "Location unverifiable" }).success, true);
  assert.equal(venueDecisionSchema.safeParse({ decision: "APPROVED" }).success, true);
});

test("owner registration automatically approves a valid venue with authenticated owner", async () => {
  let saved;
  const db = { transaction: (run) => run(db),
    select: () => ({ from: () => ({ where: async () => [] }) }),
    insert: (table) => ({ values: (value) => {
    if (table === venues) saved = value;
    return { returning: async () => [{ id: uuid, ...value }] };
  } }) };
  db.transaction = (run) => run(db);
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => Response.json([{ lat: "16.05", lon: "108.2" }]);
  try {
    const result = await createVenue(db, uuid, input);
    assert.equal(saved.ownerUserId, uuid);
    assert.equal(saved.status, "ACTIVE");
    assert.equal(saved.latitude, 16.05);
    assert.equal(saved.longitude, 108.2);
    assert.equal(result.status, "ACTIVE");
    assert.equal(result.openTime, "00:00");
    assert.equal(result.closeTime, "24:00");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("owner registration persists the uploaded Cloudinary image reference", async () => {
  let saved;
  const db = { insert: (table) => ({ values: (value) => {
    if (table === venues) saved = value;
    return { returning: async () => [{ id: uuid, ...value }] };
  } }) };
  db.transaction = (run) => run(db);
  const image = { imageUrl: "https://res.cloudinary.com/demo/image/upload/venue.jpg", imagePublicId: "sportsync/venues/test" };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => Response.json([{ lat: "16.05", lon: "108.2" }]);
  try {
    await createVenue(db, uuid, input, image);
    assert.equal(saved.imageUrl, image.imageUrl);
    assert.equal(saved.imagePublicId, image.imagePublicId);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("editing a venue keeps its status and suspension unchanged without touching bookings", async () => {
  let values;
  let where;
  let selectCalls = 0;
  const tx = { select: () => ({ from: () => ({ where: async () => selectCalls++ === 0 ? [{ status: "ACTIVE" }] : [] }) }),
    insert: () => ({ values: async () => undefined }),
    update: () => ({ set: (value) => {
    values = value;
    return { where: (condition) => {
      where = condition;
      return { returning: async () => [{ id: uuid, status: "ACTIVE" }] };
    } };
  } }) };
  const db = { transaction: (run) => run(tx) };
  await updateVenueById(db, uuid, uuid, { name: "New name" });
  const dialect = new PgDialect();
  const whereSql = dialect.sqlToQuery(where).sql;
  assert.match(whereSql, /owner_user_id/);
  assert.deepEqual(values, { name: "New name" });
});

test("admin decision is conditional on PENDING_REVIEW and maps outcomes", async () => {
  for (const [decision, status] of [["APPROVED", "ACTIVE"], ["REJECTED", "INACTIVE"]]) {
    let update;
    let audit;
  let selectCalls = 0;
  const tx = {
      execute: async () => {},
      select: () => ({ from: () => ({ where: async () => selectCalls++ === 0
        ? [{ id: uuid, name: "Court House", ownerUserId: uuid }] : [] }) }),
      insert: () => ({ values: async () => undefined }),
      update: () => ({ set: (values) => {
        update = values;
        return { where: (condition) => ({ returning: async () => {
          const query = new PgDialect().sqlToQuery(condition);
          assert.match(query.sql, /venues.*status/);
          assert.ok(query.params.includes("PENDING_REVIEW"));
          return [{ id: uuid, status: values.status }];
        } }) };
      } }),
      insert: () => ({ values: (values) => {
        if ("action" in values) audit = values;
        return Promise.resolve();
      } }),
    };
    const db = { transaction: (run) => run(tx) };
    const reason = decision === "REJECTED" ? "Location unverifiable" : "Checked documents";
    assert.equal((await decideVenue(db, uuid, uuid, decision, reason)).status, status);
    assert.equal(update.status, status);
    assert.equal(update.reviewedByUserId, uuid);
    assert.equal(update.reviewNote, reason);
    assert.equal(audit.action, decision === "REJECTED" ? "VENUE_REJECTED" : "VENUE_APPROVED");
    assert.equal(audit.note, reason);
  }
});

test("slot discovery filters inactive venues and courts before limiting results", async () => {
  let predicate;
  const db = {
    select: () => ({ from: () => ({
      innerJoin: () => chain,
    }) }),
  };
  const chain = {
    innerJoin: () => chain,
    where: (where) => { predicate = where; return chain; },
    orderBy: () => chain,
    limit: async () => [],
  };
  assert.deepEqual(await availableSlots(db), { slots: [] });
  const query = new PgDialect().sqlToQuery(predicate);
  assert.match(query.sql, /venues.*status/);
  assert.match(query.sql, /courts.*status/);
  assert.equal(query.params.filter((value) => value === "ACTIVE").length, 2);
});

test("match creation rejects a pending venue or inactive court before booking/payment writes", async () => {
  for (const [venueStatus, courtStatus] of [
    ["PENDING_REVIEW", "ACTIVE"], ["INACTIVE", "ACTIVE"], ["ACTIVE", "MAINTENANCE"],
  ]) {
    let written = false;
    const slot = { id: uuid, courtId: uuid, venueId: uuid, venueStatus, courtStatus };
    const rows = [slot];
    const selectChain = {
      innerJoin: () => selectChain, where: () => selectChain, orderBy: () => selectChain,
      for: async () => [], then: (resolve, reject) => Promise.resolve(rows).then(resolve, reject),
    };
    const tx = {
      execute: async () => {},
      select: () => ({ from: () => selectChain }),
      insert: () => { written = true; throw new Error("unexpected insert"); },
    };
    const db = { transaction: (run) => run(tx) };
    await assert.rejects(createRoom(db, uuid, { courtSlotId: uuid, minPlayers: 2, maxPlayers: 4 }),
      (error) => error instanceof HTTPException && error.status === 409);
    assert.equal(written, false);
  }
});

test("stale decisions conflict and missing venue returns 404", async () => {
  const tx = {
    execute: async () => {},
    select: () => ({ from: () => ({ where: async () => [{ id: uuid, name: "Court House", ownerUserId: uuid }] }) }),
    update: () => ({ set: () => ({ where: () => ({ returning: async () => [] }) }) }),
  };
  const db = {
    transaction: (run) => run(tx),
    select: () => ({ from: () => ({ where: () => Promise.resolve([{ id: uuid }]) }) }),
  };
  await assert.rejects(decideVenue(db, uuid, uuid, "APPROVED", "Checked"),
    (error) => error instanceof HTTPException && error.status === 409);
  db.select = () => ({ from: () => ({ where: () => Promise.resolve([]) }) });
  await assert.rejects(decideVenue(db, uuid, uuid, "APPROVED", "Checked"),
    (error) => error instanceof HTTPException && error.status === 404);
});

test("admin and owner endpoints require sessions in both shared runtimes", async () => {
  const endpoints = [
    ["GET", "/admin/venues?status=PENDING_REVIEW"],
    ["POST", `/admin/venues/${uuid}/decision`],
    ["GET", "/courts/venues"],
    ["POST", "/courts/venues"],
    ["PATCH", `/courts/venues/${uuid}`],
  ];
  for (const [method, path] of endpoints) {
    const url = `https://sportsync.test${path}`;
    const request = () => new Request(url, {
      method, headers: { Origin: "https://sportsync.test", "Content-Type": "application/json" },
      ...(method === "GET" ? {} : { body: JSON.stringify(input) }),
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
