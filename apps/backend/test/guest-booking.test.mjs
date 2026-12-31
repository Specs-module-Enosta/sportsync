import assert from "node:assert/strict";
import { test } from "node:test";
import { PgDialect } from "drizzle-orm/pg-core";
import { HTTPException } from "hono/http-exception";
import worker from "../dist/worker.js";
import { app } from "../dist/app.js";
import { bookingManualEvents } from "../dist/db/schema/index.js";
import { createGuestBookingSchema } from "../dist/modules/player/matches/matches.schema.js";
import { createGuestBooking as createGuestBookingService } from "../dist/modules/player/matches/matches.service.js";
import {
  createGuestBooking as createGuestBookingRecord,
  ownerBookings,
} from "../dist/modules/player/matches/matches.repository.js";

const actorId = "11111111-1111-4111-8111-111111111111";
const otherUserId = "22222222-2222-4222-8222-222222222222";
const courtSlotId = "33333333-3333-4333-8333-333333333333";
const bookingId = "44444444-4444-4444-8444-444444444444";
const validInput = {
  courtSlotId,
  guestName: "Nguyễn Minh",
  guestPhone: "0901234567",
  note: "Khách quen",
  paymentMethod: "CASH",
  paymentStatus: "UNCOLLECTED",
};

function makeSlot(overrides = {}) {
  const now = Date.now();
  return {
    id: courtSlotId,
    startsAt: new Date(now + 60 * 60_000),
    endsAt: new Date(now + 120 * 60_000),
    price: "120000.00",
    courtId: "55555555-5555-4555-8555-555555555555",
    courtName: "Pickleball 1",
    courtStatus: "ACTIVE",
    venueId: "66666666-6666-4666-8666-666666666666",
    venueName: "Cụm sân Hải Châu",
    venueStatus: "ACTIVE",
    ownerId: actorId,
    ...overrides,
  };
}

function mockCreateDb(slot, { conflict = false } = {}) {
  const state = { executeQuery: null, insertedValue: null, inserts: [], insertCalls: 0 };
  const selectChain = {
    innerJoin() { return selectChain; },
    where() { return Promise.resolve(slot ? [slot] : []); },
  };
  const tx = {
    execute: async (statement) => { state.executeQuery = statement; },
    select: () => ({ from: () => selectChain }),
    insert: (table) => ({
      values: (value) => {
        state.insertCalls += 1;
        state.insertedValue = value;
        state.inserts.push({ table, value });
        return {
          onConflictDoNothing: () => ({
            returning: async () => conflict ? [] : [{ id: bookingId, ...value }],
          }),
        };
      },
    }),
  };
  return { db: { transaction: (run) => run(tx) }, state };
}

async function rejectsWithStatus(promise, status, message) {
  await assert.rejects(promise,
    (error) => error instanceof HTTPException && error.status === status, message);
}

test("guest booking schema validates contact, payment, notes and rejects unknown fields", () => {
  const parsed = createGuestBookingSchema.parse({
    ...validInput,
    guestName: "  Nguyễn Minh  ",
    guestPhone: " 0901234567 ",
    note: "  Khách quen  ",
  });
  assert.equal(parsed.guestName, "Nguyễn Minh");
  assert.equal(parsed.guestPhone, "0901234567");
  assert.equal(parsed.note, "Khách quen");
  assert.equal(createGuestBookingSchema.parse({ ...validInput, note: undefined }).note, undefined);
  assert.equal(createGuestBookingSchema.parse({ ...validInput, note: "" }).note, "");

  for (const phone of ["0323456789", "0563456789", "0703456789", "0813456789", "0993456789"]) {
    assert.equal(createGuestBookingSchema.safeParse({ ...validInput, guestPhone: phone }).success, true, phone);
  }
  for (const phone of [
    "", "090123456", "09012345678", "0201234567", "0123456789", "090123456a",
    "+84901234567", "090 123 4567",
  ]) {
    assert.equal(createGuestBookingSchema.safeParse({ ...validInput, guestPhone: phone }).success, false, phone);
  }
  for (const guestName of ["A", " A ", "a".repeat(121)]) {
    assert.equal(createGuestBookingSchema.safeParse({ ...validInput, guestName }).success, false, guestName);
  }
  assert.equal(createGuestBookingSchema.safeParse({ ...validInput, guestName: "An" }).success, true);
  assert.equal(createGuestBookingSchema.safeParse({ ...validInput, guestName: "a".repeat(120) }).success, true);
  assert.equal(createGuestBookingSchema.safeParse({ ...validInput, note: "a".repeat(500) }).success, true);
  assert.equal(createGuestBookingSchema.safeParse({ ...validInput, note: "a".repeat(501) }).success, false);

  for (const payload of [
    { ...validInput, status: "CONFIRMED" },
    { ...validInput, bookingType: "GUEST" },
    { ...validInput, paymentMethod: "CARD" },
    { ...validInput, paymentStatus: "PAID" },
    { ...validInput, courtSlotId: "not-a-uuid" },
    { ...validInput, guestPhone: undefined },
    { ...validInput, paymentMethod: undefined },
  ]) {
    assert.equal(createGuestBookingSchema.safeParse(payload).success, false);
  }
});

test("guest booking creates a confirmed direct booking for the owner's active future slot", async () => {
  const parsed = createGuestBookingSchema.parse({
    ...validInput,
    guestName: "  Nguyễn Minh  ",
    note: "  Khách quen  ",
  });
  const slot = makeSlot();
  const { db, state } = mockCreateDb(slot);
  const result = await createGuestBookingRecord(db, actorId, parsed);

  assert.ok(state.executeQuery);
  assert.match(new PgDialect().sqlToQuery(state.executeQuery).sql, /FOR UPDATE/);
  assert.equal(state.insertCalls, 1);
  assert.equal(state.insertedValue.courtSlotId, courtSlotId);
  assert.equal(state.insertedValue.bookedByUserId, actorId);
  assert.equal(state.insertedValue.bookingType, "GUEST");
  assert.equal(state.insertedValue.status, "CONFIRMED");
  assert.equal(state.insertedValue.totalPrice, "120000.00");
  assert.equal(state.insertedValue.depositAmount, "0");
  assert.equal(state.insertedValue.guestName, "Nguyễn Minh");
  assert.equal(state.insertedValue.guestPhone, "0901234567");
  assert.equal(state.insertedValue.note, "Khách quen");
  assert.equal(state.insertedValue.paymentMethod, "CASH");
  assert.equal(state.insertedValue.paymentStatus, "UNCOLLECTED");
  assert.equal("holdExpiresAt" in state.insertedValue, false);

  assert.equal(result.id, bookingId);
  assert.equal(result.bookingType, "GUEST");
  assert.equal(result.matchId, null);
  assert.equal(result.status, "CONFIRMED");
  assert.equal(result.startsAt, slot.startsAt);
  assert.equal(result.endsAt, slot.endsAt);
  assert.equal(result.venueName, slot.venueName);
  assert.equal(result.courtName, slot.courtName);
  assert.equal(result.totalPrice, "120000.00");
  assert.equal(result.guestName, "Nguyễn Minh");
  assert.equal(result.guestPhone, "0901234567");
  assert.equal(result.note, "Khách quen");
  assert.equal(result.paymentMethod, "CASH");
  assert.equal(result.paymentStatus, "UNCOLLECTED");
});

test("guest booking records a manual collection event only when payment was marked collected", async () => {
  const { db, state } = mockCreateDb(makeSlot());
  await createGuestBookingRecord(db, actorId, { ...validInput, paymentStatus: "COLLECTED" });
  assert.equal(state.insertCalls, 2);
  assert.equal(state.inserts[0].value.bookingType, "GUEST");
  assert.equal(state.inserts[1].table, bookingManualEvents);
  assert.deepEqual(state.inserts[1].value, {
    bookingId,
    actorUserId: actorId,
    action: "PAYMENT_COLLECTED",
    paymentMethod: "CASH",
    amount: "120000.00",
    note: "Khách quen",
  });
});

test("guest booking rejects missing or foreign slots with 404 before any insert", async () => {
  for (const [label, slot] of [["missing", null], ["foreign", makeSlot({ ownerId: otherUserId })]]) {
    const { db, state } = mockCreateDb(slot);
    await rejectsWithStatus(createGuestBookingRecord(db, actorId, validInput), 404, label);
    assert.equal(state.insertCalls, 0, label);
  }
});

test("guest booking rejects inactive venues/courts, past slots and bad prices with 409", async () => {
  const cases = [
    ["pending venue", makeSlot({ venueStatus: "PENDING_REVIEW" })],
    ["inactive venue", makeSlot({ venueStatus: "INACTIVE" })],
    ["maintenance court", makeSlot({ courtStatus: "MAINTENANCE" })],
    ["inactive court", makeSlot({ courtStatus: "INACTIVE" })],
    ["past slot", makeSlot({ startsAt: new Date(Date.now() - 60_000) })],
    ["zero price", makeSlot({ price: "0.00" })],
    ["invalid price", makeSlot({ price: "not-a-number" })],
  ];
  for (const [label, slot] of cases) {
    const { db, state } = mockCreateDb(slot);
    await rejectsWithStatus(createGuestBookingRecord(db, actorId, validInput), 409, label);
    assert.equal(state.insertCalls, 0, label);
  }
});

test("guest booking maps a concurrent unique conflict to 409 without returning a booking", async () => {
  const { db, state } = mockCreateDb(makeSlot(), { conflict: true });
  await rejectsWithStatus(createGuestBookingRecord(db, actorId, validInput), 409);
  assert.equal(state.insertCalls, 1);
});

test("owner booking list left-joins match rooms and exposes guest and manual payment fields", async () => {
  let selectFields;
  let leftJoins = 0;
  let innerJoins = 0;
  let whereClause;
  let limitValue;
  const row = {
    id: bookingId,
    bookingType: "GUEST",
    matchId: null,
    status: "CONFIRMED",
    startsAt: new Date(),
    endsAt: new Date(Date.now() + 60_000),
    venueName: "Cụm sân Hải Châu",
    courtName: "Pickleball 1",
    totalPrice: "120000.00",
    guestName: "Nguyễn Minh",
    guestPhone: "0901234567",
    note: "Khách quen",
    paymentMethod: "BANK_TRANSFER",
    paymentStatus: "COLLECTED",
  };
  const chain = {
    from() { return chain; },
    leftJoin() { leftJoins += 1; return chain; },
    innerJoin() { innerJoins += 1; return chain; },
    where(condition) { whereClause = condition; return chain; },
    orderBy() { return chain; },
    limit(value) { limitValue = value; return Promise.resolve([row]); },
  };
  const db = { select(fields) { selectFields = fields; return chain; } };
  const result = await ownerBookings(db, actorId);

  assert.equal(leftJoins, 2);
  assert.equal(innerJoins, 3);
  assert.equal(limitValue, 100);
  for (const key of [
    "id", "bookingType", "matchId", "status", "startsAt", "endsAt", "venueName", "courtName",
    "totalPrice", "guestName", "guestPhone", "bookerName", "bookerPhone", "bookerEmail",
    "note", "paymentMethod", "paymentStatus",
  ]) {
    assert.ok(key in selectFields, key);
  }
  const whereQuery = new PgDialect().sqlToQuery(whereClause);
  assert.match(whereQuery.sql, /owner_user_id/);
  assert.ok(whereQuery.params.includes(actorId));
  assert.deepEqual(result, { bookings: [row] });
});

test("guest booking service only allows venue owners before touching the database", async () => {
  for (const role of ["PLAYER", "ADMIN", "GUEST"]) {
    await rejectsWithStatus(
      createGuestBookingService({}, { id: actorId, role }, validInput),
      403,
      role,
    );
  }
});

test("guest booking endpoint requires authentication in Node and Worker", async () => {
  const url = "https://sportsync.test/bookings/guest";
  const request = () => new Request(url, {
    method: "POST",
    headers: { Origin: "https://sportsync.test", "Content-Type": "application/json" },
    body: JSON.stringify(validInput),
  });
  for (const response of [
    await worker.fetch(request(), { AUTH_SECRET: "a".repeat(32) }),
    await app.fetch(request(), { AUTH_SECRET: "a".repeat(32) }),
  ]) {
    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), { error: "Authentication required" });
  }
});
