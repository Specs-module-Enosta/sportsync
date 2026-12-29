import assert from "node:assert/strict";
import { test } from "node:test";
import { PgDialect } from "drizzle-orm/pg-core";
import { HTTPException } from "hono/http-exception";
import { courtBookings, courtSlots } from "../dist/db/schema/index.js";
import {
  lockCourtSlot, removeCourtSlot, unlockCourtSlot, updateCourtSlot,
} from "../dist/modules/venue/courts/courts.service.js";
import { insertDirectBooking } from "../dist/modules/venue/direct-bookings/direct-bookings.repository.js";
import {
  createGuestBooking as createGuestBookingRecord, ownerBookings,
} from "../dist/modules/player/matches/matches.repository.js";

const ownerId = "11111111-1111-4111-8111-111111111111";
const courtId = "22222222-2222-4222-8222-222222222222";
const slotId = "33333333-3333-4333-8333-333333333333";

function ownedSlot(overrides = {}) {
  return {
    id: slotId,
    courtId,
    startsAt: new Date("2099-01-01T10:00:00+07:00"),
    endsAt: new Date("2099-01-01T11:00:00+07:00"),
    openTime: "00:00", closeTime: "24:00",
    price: "120000.00",
    lockedAt: null,
    lockReason: null,
    ...overrides,
  };
}

function rejectStatus(status) {
  return (error) => error instanceof HTTPException && error.status === status;
}

function chain(rows) {
  const value = {
    innerJoin: () => value,
    where: () => value,
    orderBy: () => value,
    limit: () => Promise.resolve(rows),
    then: (resolve, reject) => Promise.resolve(rows).then(resolve, reject),
  };
  return value;
}

function lockDb({ slot = null, activeBooking = false } = {}) {
  const state = { updates: [] };
  const db = {
    select: () => ({
      from: (table) => {
        if (table === courtBookings) return chain(activeBooking ? [{ id: "booking-1" }] : []);
        return chain(slot ? [slot] : []);
      },
    }),
    update: (table) => ({
      set: (values) => {
        state.updates.push({ table, values });
        return { where: () => ({ returning: async () => [{ ...(slot ?? {}), ...values }] }) };
      },
    }),
  };
  return { db, state };
}

test("owner locks a free future slot with a reason", async () => {
  const { db, state } = lockDb({ slot: ownedSlot() });
  const locked = await lockCourtSlot(db, ownerId, courtId, slotId, { reason: "Sân đang sửa đèn" });
  assert.equal(state.updates.length, 1);
  assert.equal(state.updates[0].table, courtSlots);
  assert.ok(state.updates[0].values.lockedAt instanceof Date);
  assert.equal(state.updates[0].values.lockReason, "Sân đang sửa đèn");
  assert.equal(state.updates[0].values.lockedByUserId, ownerId);
  assert.ok(locked.lockedAt instanceof Date);
});

test("lock without a reason keeps the reason empty", async () => {
  const { db, state } = lockDb({ slot: ownedSlot() });
  await lockCourtSlot(db, ownerId, courtId, slotId, {});
  assert.equal(state.updates[0].values.lockReason, null);
});

test("a slot with an active booking cannot be locked", async () => {
  const { db, state } = lockDb({ slot: ownedSlot(), activeBooking: true });
  await assert.rejects(lockCourtSlot(db, ownerId, courtId, slotId, {}), rejectStatus(409));
  assert.equal(state.updates.length, 0);
});

test("an already locked slot cannot be locked again", async () => {
  const { db, state } = lockDb({ slot: ownedSlot({ lockedAt: new Date() }) });
  await assert.rejects(lockCourtSlot(db, ownerId, courtId, slotId, {}), rejectStatus(409));
  assert.equal(state.updates.length, 0);
});

test("a slot that already started cannot be locked", async () => {
  const { db } = lockDb({ slot: ownedSlot({ startsAt: new Date(Date.now() - 60_000) }) });
  await assert.rejects(lockCourtSlot(db, ownerId, courtId, slotId, {}), rejectStatus(409));
});

test("a slot of another owner is not found", async () => {
  const { db, state } = lockDb({ slot: null });
  await assert.rejects(lockCourtSlot(db, ownerId, courtId, slotId, {}), rejectStatus(404));
  assert.equal(state.updates.length, 0);
});

test("unlock clears the lock fields and refuses a slot that is not locked", async () => {
  const { db, state } = lockDb({ slot: ownedSlot({ lockedAt: new Date(), lockReason: "Sửa sân" }) });
  await unlockCourtSlot(db, ownerId, courtId, slotId);
  assert.deepEqual(state.updates[0].values, { lockedAt: null, lockReason: null, lockedByUserId: null });

  const notLocked = lockDb({ slot: ownedSlot() });
  await assert.rejects(unlockCourtSlot(notLocked.db, ownerId, courtId, slotId), rejectStatus(409));
  assert.equal(notLocked.state.updates.length, 0);
});

function guestBookingDb(slot) {
  const state = { inserts: 0 };
  const selectChain = {
    innerJoin: () => selectChain,
    where: () => Promise.resolve(slot ? [slot] : []),
  };
  const tx = {
    execute: async () => undefined,
    select: () => ({ from: () => selectChain }),
    insert: () => {
      state.inserts += 1;
      return { values: () => ({ onConflictDoNothing: () => ({ returning: async () => [] }) }) };
    },
  };
  return { db: { transaction: (run) => run(tx) }, state };
}

test("a guest booking cannot use a locked slot", async () => {
  const { db, state } = guestBookingDb({
    id: slotId,
    startsAt: new Date(Date.now() + 60 * 60_000),
    endsAt: new Date(Date.now() + 120 * 60_000),
    price: "120000.00",
    lockedAt: new Date(),
    courtId,
    courtName: "Sân 1",
    courtStatus: "ACTIVE",
    venueId: "44444444-4444-4444-8444-444444444444",
    venueName: "Cụm sân Trung tâm",
    venueStatus: "ACTIVE",
    ownerId,
  });
  await assert.rejects(createGuestBookingRecord(db, ownerId, {
    courtSlotId: slotId,
    guestName: "Nguyễn Minh",
    guestPhone: "0901234567",
    paymentMethod: "CASH",
    paymentStatus: "UNCOLLECTED",
  }), rejectStatus(409));
  assert.equal(state.inserts, 0);
});

test("a direct booking cannot use a locked slot", async () => {
  const state = { inserts: 0 };
  const selectChain = {
    innerJoin: () => selectChain,
    where: () => Promise.resolve([{
      id: slotId,
      startsAt: new Date(Date.now() + 60 * 60_000),
      endsAt: new Date(Date.now() + 120 * 60_000),
      price: "120000.00",
      lockedAt: new Date(),
      courtId,
      courtName: "Sân 1",
      courtStatus: "ACTIVE",
      venueId: "44444444-4444-4444-8444-444444444444",
      venueName: "Cụm sân Trung tâm",
      venueStatus: "ACTIVE",
      sportActive: true,
      sportCode: "PICKLEBALL",
    }]),
  };
  const tx = {
    execute: async () => undefined,
    select: () => ({ from: () => selectChain }),
    insert: () => {
      state.inserts += 1;
      return { values: () => ({ onConflictDoNothing: () => ({ returning: async () => [] }) }) };
    },
  };
  const db = { transaction: (run) => run(tx) };
  await assert.rejects(insertDirectBooking(db, ownerId, slotId), rejectStatus(409));
  assert.equal(state.inserts, 0);
});

test("owner booking list adds a day range to the filter when a date is given", async () => {
  const state = { conditions: [] };
  const db = {
    select: () => ({
      from: () => {
        const value = {
          leftJoin: () => value,
          innerJoin: () => value,
          where: (condition) => {
            state.conditions.push(condition);
            return value;
          },
          orderBy: () => value,
          limit: () => Promise.resolve([]),
        };
        return value;
      },
    }),
  };
  const start = new Date("2030-01-07T17:00:00.000Z");
  const end = new Date("2030-01-08T17:00:00.000Z");
  const result = await ownerBookings(db, ownerId, { start, end });
  assert.deepEqual(result, { bookings: [] });
  const query = new PgDialect().sqlToQuery(state.conditions[0]);
  assert.match(query.sql, />=/);
  assert.match(query.sql, /</);
  const params = query.params.map((value) => (value instanceof Date ? value.toISOString() : value));
  assert.ok(params.includes(start.toISOString()));
  assert.ok(params.includes(end.toISOString()));
});

test("updating or deleting a locked slot is rejected with 409 until unlocked", async () => {
  const locked = ownedSlot({ lockedAt: new Date(), lockReason: "Bảo trì" });
  const db = {
    select: () => ({ from: () => chain([locked]) }),
  };
  await assert.rejects(
    updateCourtSlot(db, ownerId, courtId, slotId, { price: 150000 }),
    rejectStatus(409),
  );
  await assert.rejects(
    removeCourtSlot(db, ownerId, courtId, slotId),
    rejectStatus(409),
  );
});
