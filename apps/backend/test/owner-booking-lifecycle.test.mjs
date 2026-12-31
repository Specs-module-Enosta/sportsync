import assert from "node:assert/strict";
import { test } from "node:test";
import { PgDialect } from "drizzle-orm/pg-core";
import { HTTPException } from "hono/http-exception";
import worker from "../dist/worker.js";
import { app } from "../dist/app.js";
import {
  bookingManualEvents, courtBookings, notifications,
} from "../dist/db/schema/index.js";
import {
  bookingRefundRecordSchema, cancelOwnerBookingSchema, collectBookingPaymentSchema,
} from "../dist/modules/player/matches/matches.schema.js";
import {
  cancelOwnerBooking, collectOwnerBookingPayment, getOwnerBooking,
} from "../dist/modules/player/matches/matches.repository.js";
import {
  bookingDetails, cancelOwnerBookingById, collectBookingPayment,
} from "../dist/modules/player/matches/matches.service.js";

const ownerId = "11111111-1111-4111-8111-111111111111";
const playerId = "22222222-2222-4222-8222-222222222222";
const bookingId = "33333333-3333-4333-8333-333333333333";
const venueId = "44444444-4444-4444-8444-444444444444";

async function rejectsWithStatus(promise, status, message) {
  await assert.rejects(promise,
    (error) => error instanceof HTTPException && error.status === status, message);
}

function bookingRow(overrides = {}) {
  return {
    id: bookingId,
    bookingType: "DIRECT",
    status: "CONFIRMED",
    totalPrice: "120000.00",
    paymentMethod: null,
    paymentStatus: "UNCOLLECTED",
    guestName: null,
    guestPhone: null,
    note: null,
    bookedByUserId: playerId,
    startsAt: new Date(Date.now() + 60 * 60_000),
    endsAt: new Date(Date.now() + 120 * 60_000),
    venueId,
    venueName: "Cụm sân Trung tâm",
    courtName: "Sân 1",
    ownerId,
    ...overrides,
  };
}

function lifecycleDb(booking, { updateReturns = true } = {}) {
  const state = { locks: [], updates: [], inserts: [], eventCount: 0 };
  const tx = {
    select: () => ({
      from: () => {
        const chain = {
          leftJoin: () => chain,
          innerJoin: () => chain,
          where: (condition) => {
            state.locks.push(condition);
            return {
              for: async (mode, options) => {
                state.lockMode = mode;
                state.lockOptions = options;
                return booking ? [booking] : [];
              },
            };
          },
        };
        return chain;
      },
    }),
    update: (table) => ({
      set: (values) => {
        state.updates.push({ table, values });
        return {
          where: (condition) => {
            state.updateWhere = condition;
            return {
              returning: async () => updateReturns ? [{ ...booking, ...values }] : [],
            };
          },
        };
      },
    }),
    insert: (table) => ({
      values: (value) => {
        state.inserts.push({ table, value });
        return {
          returning: async () => {
            if (table === bookingManualEvents) {
              state.eventCount += 1;
              return [{ id: `event-${state.eventCount}`, createdAt: new Date(), ...value }];
            }
            if (table === notifications) return [{ id: "notification-1", ...value }];
            return [value];
          },
        };
      },
    }),
  };
  return { db: { transaction: (run) => run(tx) }, state };
}

test("manual payment and refund schemas enforce strict, sufficient records", () => {
  assert.deepEqual(collectBookingPaymentSchema.parse({
    paymentMethod: "CASH", note: "  Thu tại quầy  ",
  }), { paymentMethod: "CASH", note: "Thu tại quầy" });
  for (const input of [
    {}, { paymentMethod: "CARD" }, { paymentMethod: "CASH", amount: 1 },
    { paymentMethod: "CASH", note: "a".repeat(501) },
  ]) assert.equal(collectBookingPaymentSchema.safeParse(input).success, false);

  assert.equal(bookingRefundRecordSchema.safeParse({
    method: "BANK_TRANSFER", reference: "FT2612", note: "Đã chuyển lại",
  }).success, true);
  for (const refund of [
    { method: "CASH", reference: "" },
    { method: "CASH", reference: "ab" },
    { method: "CARD", reference: "FT2612" },
    { method: "CASH", reference: "FT2612", amount: 50000 },
  ]) assert.equal(bookingRefundRecordSchema.safeParse(refund).success, false);

  assert.deepEqual(cancelOwnerBookingSchema.parse({ reason: "  Sân bảo trì  " }),
    { reason: "Sân bảo trì" });
  assert.equal(cancelOwnerBookingSchema.safeParse({
    reason: "Sân bảo trì",
    refund: { method: "CASH", reference: "PT-01" },
  }).success, true);
  assert.equal(cancelOwnerBookingSchema.safeParse({ reason: "ab" }).success, false);
  assert.equal(cancelOwnerBookingSchema.safeParse({
    reason: "Sân bảo trì", refund: { method: "CASH" },
  }).success, false);
});

test("owner can record manual collection once for an active uncollected direct/guest booking", async () => {
  const booking = bookingRow({ note: "Khách quen" });
  const { db, state } = lifecycleDb(booking);
  const result = await collectOwnerBookingPayment(db, bookingId, ownerId, {
    paymentMethod: "BANK_TRANSFER", note: "  Nhận chuyển khoản lúc 09:00  ",
  });

  assert.equal(state.lockMode, "update");
  assert.equal(state.lockOptions.of, courtBookings);
  const lockSql = new PgDialect().sqlToQuery(state.locks[0]);
  assert.match(lockSql.sql, /"court_bookings"\."id" = /);
  assert.ok(lockSql.params.includes(bookingId));
  assert.deepEqual(state.updates, [{
    table: courtBookings,
    values: { paymentStatus: "COLLECTED", paymentMethod: "BANK_TRANSFER" },
  }]);
  assert.equal(state.inserts.length, 1);
  assert.equal(state.inserts[0].table, bookingManualEvents);
  assert.deepEqual(state.inserts[0].value, {
    bookingId, actorUserId: ownerId, action: "PAYMENT_COLLECTED",
    paymentMethod: "BANK_TRANSFER", amount: "120000.00", note: "Nhận chuyển khoản lúc 09:00",
  });
  assert.equal(result.booking.paymentStatus, "COLLECTED");
  assert.equal(result.booking.paymentMethod, "BANK_TRANSFER");
  assert.equal(result.event.action, "PAYMENT_COLLECTED");
});

test("manual collection rejects foreign, non-manual, inactive, already-collected or failed updates", async () => {
  for (const [label, booking, expected] of [
    ["missing", null, 404],
    ["foreign", bookingRow({ ownerId: "99999999-9999-4999-8999-999999999999" }), 404],
    ["match", bookingRow({ bookingType: "MATCH", paymentStatus: "PENDING" }), 409],
    ["cancelled", bookingRow({ status: "CANCELLED" }), 409],
    ["collected", bookingRow({ paymentStatus: "COLLECTED", paymentMethod: "CASH" }), 409],
    ["unknown payment", bookingRow({ paymentStatus: null }), 409],
  ]) {
    const { db, state } = lifecycleDb(booking);
    await rejectsWithStatus(collectOwnerBookingPayment(db, bookingId, ownerId, {
      paymentMethod: "CASH",
    }), expected, label);
    assert.equal(state.updates.length, 0, label);
    assert.equal(state.inserts.length, 0, label);
  }
  const lost = lifecycleDb(bookingRow(), { updateReturns: false });
  await rejectsWithStatus(collectOwnerBookingPayment(lost.db, bookingId, ownerId, {
    paymentMethod: "CASH",
  }), 409);
  assert.equal(lost.state.inserts.length, 0);
});

test("uncollected booking can be cancelled before start without a refund record", async () => {
  const booking = bookingRow();
  const { db, state } = lifecycleDb(booking);
  const result = await cancelOwnerBooking(db, bookingId, ownerId, { reason: "  Sân sự cố  " });

  assert.deepEqual(state.updates, [{
    table: courtBookings, values: { status: "CANCELLED" },
  }]);
  const manualEvents = state.inserts.filter((item) => item.table === bookingManualEvents);
  assert.equal(manualEvents.length, 1);
  assert.deepEqual(manualEvents[0].value, {
    bookingId, actorUserId: ownerId, action: "CANCELLED", note: "Sân sự cố",
  });
  const sent = state.inserts.filter((item) => item.table === notifications);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].value.userId, playerId);
  assert.equal(sent[0].value.courtBookingId, bookingId);
  assert.equal(sent[0].value.type, "BOOKING_CANCELLED");
  assert.match(sent[0].value.body, /Sân sự cố/);
  assert.doesNotMatch(sent[0].value.body, /hoàn tiền/);
  assert.equal(result.booking.status, "CANCELLED");
});

test("collected booking requires a full manual refund record before cancellation", async () => {
  const booking = bookingRow({ paymentStatus: "COLLECTED", paymentMethod: "CASH" });
  const missing = lifecycleDb(booking);
  await rejectsWithStatus(cancelOwnerBooking(missing.db, bookingId, ownerId, {
    reason: "Sân bảo trì",
  }), 409);
  assert.equal(missing.state.updates.length, 0);
  assert.equal(missing.state.inserts.length, 0);

  const { db, state } = lifecycleDb(booking);
  const result = await cancelOwnerBooking(db, bookingId, ownerId, {
    reason: "Sân bảo trì",
    refund: { method: "BANK_TRANSFER", reference: "  FT-261224-01  ", note: "  Đã hoàn đủ  " },
  });
  const manualEvents = state.inserts.filter((item) => item.table === bookingManualEvents);
  assert.equal(manualEvents.length, 2);
  assert.deepEqual(manualEvents[0].value, {
    bookingId, actorUserId: ownerId, action: "REFUND_RECORDED",
    paymentMethod: "BANK_TRANSFER", amount: "120000.00",
    reference: "FT-261224-01", note: "Đã hoàn đủ",
  });
  assert.deepEqual(manualEvents[1].value, {
    bookingId, actorUserId: ownerId, action: "CANCELLED", note: "Sân bảo trì",
  });
  assert.equal(result.events.length, 2);
  assert.equal(result.booking.status, "CANCELLED");
  const sent = state.inserts.filter((item) => item.table === notifications);
  assert.equal(sent.length, 1);
  assert.match(sent[0].value.body, /hoàn tiền thủ công/i);
});

test("refund record is rejected for uncollected bookings and cancellation is rejected once started", async () => {
  const uncollected = lifecycleDb(bookingRow());
  await rejectsWithStatus(cancelOwnerBooking(uncollected.db, bookingId, ownerId, {
    reason: "Sân bảo trì", refund: { method: "CASH", reference: "PT-01" },
  }), 409);
  assert.equal(uncollected.state.updates.length, 0);
  assert.equal(uncollected.state.inserts.length, 0);

  const started = lifecycleDb(bookingRow({
    paymentStatus: "COLLECTED", paymentMethod: "CASH",
    startsAt: new Date(Date.now() - 60_000), endsAt: new Date(Date.now() + 60 * 60_000),
  }));
  await rejectsWithStatus(cancelOwnerBooking(started.db, bookingId, ownerId, {
    reason: "Sân bảo trì", refund: { method: "CASH", reference: "PT-01" },
  }), 409);
  assert.equal(started.state.updates.length, 0);
  assert.equal(started.state.inserts.length, 0);
});

test("cancellation rejects foreign bookings, match bookings, repeated calls and guest self-notifications", async () => {
  for (const [label, booking, expected] of [
    ["missing", null, 404],
    ["foreign", bookingRow({ ownerId: "99999999-9999-4999-8999-999999999999" }), 404],
    ["match", bookingRow({ bookingType: "MATCH" }), 409],
    ["already cancelled", bookingRow({ status: "CANCELLED" }), 409],
  ]) {
    const { db, state } = lifecycleDb(booking);
    await rejectsWithStatus(cancelOwnerBooking(db, bookingId, ownerId, {
      reason: "Sân bảo trì",
    }), expected, label);
    assert.equal(state.updates.length, 0, label);
    assert.equal(state.inserts.length, 0, label);
  }

  const guest = lifecycleDb(bookingRow({ bookingType: "GUEST", bookedByUserId: ownerId, guestName: "An" }));
  await cancelOwnerBooking(guest.db, bookingId, ownerId, { reason: "Khách báo hủy" });
  assert.equal(guest.state.inserts.filter((item) => item.table === notifications).length, 0);
});

test("owner booking detail returns only owned bookings with system manual history", async () => {
  const events = [{
    id: "event-1", bookingId, actorUserId: ownerId, action: "PAYMENT_COLLECTED",
    paymentMethod: "CASH", amount: "120000.00", reference: null, note: null,
    createdAt: new Date("2026-12-24T02:00:00Z"),
  }];
  const makeDb = (row) => ({
    select: () => ({
      from: (table) => {
        if (table === bookingManualEvents) {
          return { where: () => ({ orderBy: async () => events }) };
        }
        const chain = {
          leftJoin: () => chain, innerJoin: () => chain,
          where: async () => row ? [row] : [],
        };
        return chain;
      },
    }),
  });
  const result = await getOwnerBooking(makeDb({ ...bookingRow(), matchId: null }), bookingId, ownerId);
  assert.equal(result.booking.id, bookingId);
  assert.deepEqual(result.events, events);
  await rejectsWithStatus(getOwnerBooking(makeDb(null), bookingId, ownerId), 404);
});

test("lifecycle services require VENUE_OWNER before touching the database", async () => {
  for (const role of ["PLAYER", "ADMIN", "GUEST"]) {
    const actor = { id: ownerId, role };
    for (const call of [
      () => bookingDetails({}, actor, bookingId),
      () => collectBookingPayment({}, actor, bookingId, { paymentMethod: "CASH" }),
      () => cancelOwnerBookingById({}, actor, bookingId, { reason: "Sân bảo trì" }),
    ]) {
      assert.throws(call, (error) => error instanceof HTTPException && error.status === 403, role);
    }
  }
  await rejectsWithStatus(bookingDetails({}, { id: ownerId, role: "VENUE_OWNER" }, bookingId), 503);
});

test("booking lifecycle endpoints require authentication and trusted origin", async () => {
  const paths = [
    ["GET", `/bookings/${bookingId}`],
    ["POST", `/bookings/${bookingId}/payment`],
    ["POST", `/bookings/${bookingId}/cancel`],
  ];
  for (const [method, path] of paths) {
    const init = {
      method,
      ...(method === "POST"
        ? { headers: { Origin: "https://sportsync.test", "Content-Type": "application/json" }, body: "{}" }
        : {}),
    };
    const workerResponse = await worker.fetch(
      new Request(`https://sportsync.test${path}`, init),
      { AUTH_SECRET: "a".repeat(32) },
    );
    assert.equal(workerResponse.status, 401, `Worker ${method} ${path}`);
    assert.deepEqual(await workerResponse.json(), { error: "Authentication required" });

    const appResponse = await app.fetch(new Request(`https://sportsync.test${path}`, init), {
      AUTH_SECRET: "a".repeat(32),
    });
    assert.equal(appResponse.status, 401, `Node ${method} ${path}`);
    assert.deepEqual(await appResponse.json(), { error: "Authentication required" });
  }
});
