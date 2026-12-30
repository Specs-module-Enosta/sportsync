import assert from "node:assert/strict";
import { test } from "node:test";
import { courtSchedules, courtSlots, courts } from "../dist/db/schema/index.js";
import {
  autoGenerateWeekSlots, generateCourtSlotsForScheduledCourts, getCourtSchedule, putCourtSchedule,
} from "../dist/modules/venue/courts/courts.service.js";
import worker, {
  DAILY_SLOT_GENERATION_CRON, runScheduledJobs,
} from "../dist/worker.js";

const id = "00000000-0000-4000-8000-000000000001";
const owner = "00000000-0000-4000-8000-000000000002";
const monday = { dayOfWeek: 1, openTime: "08:00", closeTime: "10:00",
  durationMinutes: 60, price: 175000 };

function fakeDb(initialSchedule = null, hours = { openTime: "00:00", closeTime: "24:00" }) {
  let schedule = initialSchedule;
  const storedSlots = [];
  let writes = 0;
  const query = (table) => {
    let rows;
    if (table === courts) rows = [{ id, ...hours }];
    else if (table === courtSchedules) rows = schedule ? [schedule] : [];
    else if (table === courtSlots) rows = storedSlots;
    else rows = [];
    const chain = {
      innerJoin: () => chain, leftJoin: () => chain,
      where: () => chain, orderBy: () => chain, limit: () => chain,
      for: () => chain, then: (resolve, reject) => Promise.resolve(rows).then(resolve, reject),
    };
    return chain;
  };
  const db = {
    select: () => ({ from: query }),
    transaction: (fn) => fn(db),
    insert: (table) => ({
      values: (input) => ({
        onConflictDoUpdate: () => ({
          returning: async () => {
            writes++;
            schedule = { courtId: id, ...input, updatedAt: new Date() };
            return [schedule];
          },
        }),
        returning: async () => {
          assert.equal(table, courtSlots);
          const created = input.map((slot, index) => ({ id: String(storedSlots.length + index), ...slot }));
          storedSlots.push(...created);
          writes++;
          return created;
        },
      }),
    }),
  };
  return { db, storedSlots, get schedule() { return schedule; }, get writes() { return writes; } };
}

test("schedule is opt-in; missing or disabled config cannot generate", async () => {
  const store = fakeDb();
  assert.equal(await getCourtSchedule(store.db, owner, id), null);
  await assert.rejects(autoGenerateWeekSlots(store.db, owner, id,
    { startDate: "2030-01-07", days: 1 }), { status: 409 });
  assert.equal(store.writes, 0);
  await putCourtSchedule(store.db, owner, id, { enabled: false, days: [monday], closedDates: [] });
  await assert.rejects(autoGenerateWeekSlots(store.db, owner, id,
    { startDate: "2030-01-07", days: 1 }), { status: 409 });
  assert.equal(store.storedSlots.length, 0);
});

test("explicit generation respects saved weekday/price/closures, existing slots and repeat calls", async () => {
  const store = fakeDb();
  const config = { enabled: true, days: [monday], closedDates: ["2030-01-14"] };
  await putCourtSchedule(store.db, owner, id, config);
  assert.deepEqual((await getCourtSchedule(store.db, owner, id)).days, [monday]);
  const first = await autoGenerateWeekSlots(store.db, owner, id,
    { startDate: "2030-01-07", days: 7 });
  assert.equal(first.createdCount, 2);
  assert.deepEqual(first.slots.map((s) => s.price), ["175000.00", "175000.00"]);
  assert.equal(first.slots[0].startsAt.toISOString(), "2030-01-07T01:00:00.000Z");
  const again = await autoGenerateWeekSlots(store.db, owner, id,
    { startDate: "2030-01-07", days: 7 });
  assert.equal(again.createdCount, 0);
  assert.equal(again.skippedCount, 2);
  const closure = await autoGenerateWeekSlots(store.db, owner, id,
    { startDate: "2030-01-14", days: 1 });
  assert.equal(closure.createdCount, 0);
  assert.equal(store.storedSlots.length, 2);
});

test("reading a schedule never writes and a saved disabled schedule is returned as-is", async () => {
  const store = fakeDb();
  assert.equal(await getCourtSchedule(store.db, owner, id), null);
  assert.equal(store.writes, 0);
  const config = { enabled: false, days: [monday], closedDates: [] };
  await putCourtSchedule(store.db, owner, id, config);
  assert.equal(store.writes, 1);
  const saved = await getCourtSchedule(store.db, owner, id);
  assert.equal(saved.enabled, false);
  assert.deepEqual(saved.days, [monday]);
  assert.equal(store.writes, 1);
});

test("daily cron generation fills seven Vietnam days, skips closures and existing slots", async () => {
  const store = fakeDb();
  await putCourtSchedule(store.db, owner, id, {
    enabled: true, days: [monday], closedDates: [],
  });
  // 07:00 Asia/Ho_Chi_Minh on Monday 2030-01-07.
  const now = new Date("2030-01-07T00:00:00Z");
  const first = await generateCourtSlotsForScheduledCourts(store.db, now);
  assert.equal(first.startDate, "2030-01-07");
  assert.equal(first.endDate, "2030-01-13");
  assert.equal(first.processedCount, 1);
  assert.equal(first.failedCount, 0);
  assert.equal(first.createdCount, 2);
  assert.deepEqual(store.storedSlots.map((slot) => slot.startsAt.toISOString()), [
    "2030-01-07T01:00:00.000Z", "2030-01-07T02:00:00.000Z",
  ]);

  const repeat = await generateCourtSlotsForScheduledCourts(store.db, now);
  assert.equal(repeat.createdCount, 0);
  assert.equal(repeat.skippedCount, 2);
  assert.equal(store.storedSlots.length, 2);

  await putCourtSchedule(store.db, owner, id, {
    enabled: true, days: [monday], closedDates: ["2030-01-14"],
  });
  const closed = await generateCourtSlotsForScheduledCourts(store.db, new Date("2030-01-14T00:00:00Z"));
  assert.equal(closed.createdCount, 0);
  assert.equal(store.storedSlots.length, 2);
});

test("cron isolates a failing court and still reports aggregate counts", async () => {
  const store = fakeDb({
    courtId: id, enabled: true, days: [monday], closedDates: [],
  });
  const originalDb = store.db;
  originalDb.transaction = async () => { throw new Error("database unavailable"); };
  const result = await generateCourtSlotsForScheduledCourts(originalDb, new Date("2030-01-07T00:00:00Z"));
  assert.equal(result.processedCount, 0);
  assert.equal(result.failedCount, 1);
  assert.equal(result.createdCount, 0);
});

test("Worker daily cron runs slot generation and isolated scheduled jobs tolerate missing DB", async () => {
  assert.equal(DAILY_SLOT_GENERATION_CRON, "10 17 * * *");
  const pending = [];
  worker.scheduled(
    { cron: DAILY_SLOT_GENERATION_CRON },
    {},
    { waitUntil: (promise) => { pending.push(promise); } },
  );
  assert.equal(pending.length, 1);
  await pending[0];
  await runScheduledJobs({ cron: "* * * * *" }, {});
  await runScheduledJobs(undefined, {});
});

test("past generation is rejected without touching existing slots", async () => {
  const store = fakeDb({ courtId: id, enabled: true, days: [monday], closedDates: [] });
  await assert.rejects(autoGenerateWeekSlots(store.db, owner, id,
    { startDate: "2020-01-01", days: 1 }), { status: 400 });
  assert.equal(store.writes, 0);
});

test("generation clips an existing schedule to the venue's current opening hours", async () => {
  const store = fakeDb({ enabled: true, days: [{ ...monday, openTime: "00:00", closeTime: "24:00", durationMinutes: 30 }],
    closedDates: [] }, { openTime: "08:30", closeTime: "09:30" });
  const result = await autoGenerateWeekSlots(store.db, owner, id, { startDate: "2030-01-07", days: 1 });
  assert.equal(result.createdCount, 2);
  assert.equal(result.slots[0].startsAt.toISOString(), "2030-01-07T01:30:00.000Z");
  assert.equal(result.slots[1].endsAt.toISOString(), "2030-01-07T02:30:00.000Z");
});

test("a full-day schedule creates all 48 half-hour slots, ending at next midnight", async () => {
  const store = fakeDb({ enabled: true, days: [{ ...monday, openTime: "00:00", closeTime: "24:00", durationMinutes: 30 }],
    closedDates: [] });
  const result = await autoGenerateWeekSlots(store.db, owner, id, { startDate: "2030-01-07", days: 1 });
  assert.equal(result.createdCount, 48);
  assert.equal(result.slots[0].startsAt.toISOString(), "2030-01-06T17:00:00.000Z");
  assert.equal(result.slots[47].endsAt.toISOString(), "2030-01-07T17:00:00.000Z");
});
