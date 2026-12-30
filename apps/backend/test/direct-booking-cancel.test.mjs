import assert from "node:assert/strict";
import { test } from "node:test";
import { HTTPException } from "hono/http-exception";
import {
  bookingManualEvents,
  courtBookings,
  notifications,
  wallets,
  walletTransactions,
} from "../dist/db/schema/index.js";
import { cancelDirectBookingByPlayer } from "../dist/modules/venue/direct-bookings/direct-bookings.repository.js";
import { cancelOwnerBooking } from "../dist/modules/player/matches/matches.repository.js";

const playerId = "11111111-1111-4111-8111-111111111111";
const ownerId = "22222222-2222-4222-8222-222222222222";
const bookingId = "33333333-3333-4333-8333-333333333333";
const walletId = "44444444-4444-4444-8444-444444444444";

function makeBooking(overrides = {}) {
  return {
    id: bookingId,
    bookingType: "DIRECT",
    status: "CONFIRMED",
    totalPrice: "100000.00",
    paymentMethod: "WALLET",
    paymentStatus: "COLLECTED",
    bookedByUserId: playerId,
    guestName: null,
    guestPhone: null,
    note: null,
    startsAt: new Date(Date.now() + 60 * 60_000),
    endsAt: new Date(Date.now() + 90 * 60_000),
    venueId: "55555555-5555-4555-8555-555555555555",
    venueName: "Sân Hải Châu",
    courtName: "Sân 1",
    ownerUserId: ownerId,
    ownerId,
    ...overrides,
  };
}

function mockDb(booking, walletBalance = 50000) {
  const inserts = [];
  const updates = [];
  const tx = {
    execute: async () => [],
    select: () => ({
      from: (table) => {
        const rows = table === wallets
          ? [{ id: walletId, userId: playerId, status: "ACTIVE", balance: String(walletBalance) }]
          : table === courtBookings
            ? (booking ? [booking] : [])
            : [];
        const chain = {
          innerJoin: () => chain,
          leftJoin: () => chain,
          where: () => chain,
          for: async () => rows,
          limit: async () => rows,
          then: (res, rej) => Promise.resolve(rows).then(res, rej),
        };
        return chain;
      },
    }),
    update: (table) => ({
      set: (values) => {
        updates.push({ table, values });
        return {
          where: () => ({
            returning: async () => [{ ...(booking ?? {}), ...values }],
            then: (res, rej) => Promise.resolve().then(res, rej),
          }),
        };
      },
    }),
    insert: (table) => ({
      values: (values) => {
        inserts.push({ table, values });
        return {
          onConflictDoNothing: () => ({
            returning: async () => [{ id: "inserted-1", ...values }],
            then: (res, rej) => Promise.resolve().then(res, rej),
          }),
          returning: async () => [{ id: "inserted-1", ...values }],
          then: (res, rej) => Promise.resolve().then(res, rej),
        };
      },
    }),
  };
  return {
    db: { transaction: (fn) => fn(tx) },
    inserts,
    updates,
  };
}

test("player cancelling >= 30 minutes before start gets 100% wallet refund", async () => {
  const now = new Date("2026-12-30T10:00:00Z");
  const booking = makeBooking({ startsAt: new Date("2026-12-30T10:45:00Z"), totalPrice: "100000.00" });
  const { db, inserts } = mockDb(booking, 50000);

  const result = await cancelDirectBookingByPlayer(db, playerId, bookingId, "Bận đột xuất", now);
  assert.equal(result.booking.status, "CANCELLED");
  assert.equal(result.refundPercent, 100);
  assert.equal(result.refundAmount, 100000);
  assert.equal(result.walletBalance, 150000);
  assert.equal(inserts.filter((i) => i.table === walletTransactions).length, 1);
  assert.equal(inserts.filter((i) => i.table === notifications).length, 2);
});

test("player cancelling < 30 minutes before start gets 80% wallet refund", async () => {
  const now = new Date("2026-12-30T10:00:00Z");
  const booking = makeBooking({ startsAt: new Date("2026-12-30T10:15:00Z"), totalPrice: "100000.00" });
  const { db, inserts } = mockDb(booking, 50000);

  const result = await cancelDirectBookingByPlayer(db, playerId, bookingId, "Kẹt xe", now);
  assert.equal(result.booking.status, "CANCELLED");
  assert.equal(result.refundPercent, 80);
  assert.equal(result.refundAmount, 80000);
  assert.equal(result.walletBalance, 130000);
  const refundEvent = inserts.find((i) => i.table === bookingManualEvents && i.values.action === "REFUND_RECORDED");
  assert.equal(refundEvent.values.amount, "80000.00");
});

test("player cannot cancel after booking has started", async () => {
  const now = new Date("2026-12-30T10:00:00Z");
  const booking = makeBooking({ startsAt: new Date("2026-12-30T09:55:00Z") });
  const { db } = mockDb(booking);

  await assert.rejects(
    () => cancelDirectBookingByPlayer(db, playerId, bookingId, "Quá giờ", now),
    (err) => err instanceof HTTPException && err.status === 409,
  );
});

test("owner cancelling after play start time forfeits player payment (no refund)", async () => {
  const booking = makeBooking({
    startsAt: new Date(Date.now() - 10 * 60_000),
    endsAt: new Date(Date.now() + 20 * 60_000),
  });
  const { db, inserts } = mockDb(booking, 50000);

  const result = await cancelOwnerBooking(db, bookingId, ownerId, { reason: "Khách không đến sân" });
  assert.equal(result.booking.status, "CANCELLED");
  assert.equal(inserts.filter((i) => i.table === walletTransactions).length, 0);
  assert.equal(
    inserts.filter((i) => i.table === bookingManualEvents && i.values.action === "REFUND_RECORDED").length,
    0,
  );
  const notif = inserts.find((i) => i.table === notifications);
  assert.match(notif.values.body, /Không hoàn tiền/);
});
