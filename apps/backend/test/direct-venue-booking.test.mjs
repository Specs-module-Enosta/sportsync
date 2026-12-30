import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createAdaptorServer } from "@hono/node-server";
import { PgDialect } from "drizzle-orm/pg-core";
import { HTTPException } from "hono/http-exception";
import { app } from "../dist/app.js";
import worker from "../dist/worker.js";
import { createDirectBookingSchema } from "../dist/modules/venue/direct-bookings/direct-bookings.schema.js";
import { createDirectBooking } from "../dist/modules/venue/direct-bookings/direct-bookings.service.js";
import { insertDirectBooking } from "../dist/modules/venue/direct-bookings/direct-bookings.repository.js";
import { ownerBookings } from "../dist/modules/player/matches/matches.repository.js";
import { publicVenueDetailQuerySchema } from "../dist/modules/public/public-venues/public-venues.schema.js";
import { getPublicVenue } from "../dist/modules/public/public-venues/public-venues.service.js";
import { publicVenueSlotsStatement } from "../dist/modules/public/public-venues/public-venues.repository.js";
import { courtBookings } from "../dist/db/schema/venue/bookings.js";
import { wallets, walletTransactions } from "../dist/db/schema/index.js";

const slotId = "33333333-3333-4333-8333-333333333333";
const actorId = "11111111-1111-4111-8111-111111111111";
const venueId = "22222222-2222-4222-8222-222222222222";
const now = new Date("2026-12-24T01:00:00Z");

test("direct booking accepts only a UUID and role PLAYER before DB access", async () => {
  assert.deepEqual(createDirectBookingSchema.parse({ courtSlotId: slotId }), { courtSlotId: slotId });
  for (const body of [{}, { courtSlotId: "bad" }, { courtSlotId: slotId, paymentStatus: "PAID" },
    { courtSlotId: slotId, bookingType: "GUEST" }]) {
    assert.equal(createDirectBookingSchema.safeParse(body).success, false);
  }
  for (const role of ["ADMIN", "VENUE_OWNER", "GUEST"]) {
    await assert.rejects(createDirectBooking({}, { id: actorId, role }, slotId),
      (error) => error instanceof HTTPException && error.status === 403);
  }
});

function slot(overrides = {}) {
  return {
    id: slotId, startsAt: new Date("2099-01-01T10:00:00+07:00"),
    endsAt: new Date("2099-01-01T11:00:00+07:00"), price: "120000.00",
    openTime: "00:00", closeTime: "24:00",
    courtId: "44444444-4444-4444-8444-444444444444", courtName: "Court A",
    courtStatus: "ACTIVE", venueId, venueName: "Venue A", venueStatus: "ACTIVE",
    sportActive: true, sportCode: "BADMINTON", ...overrides,
  };
}
function bookingDb(found, conflict = false, wallet = { status: "ACTIVE", balance: "500000.00" }) {
  const state = { locks: [], inserted: null, walletInserted: null, notifications: [] };
  const slotChain = { innerJoin() { return slotChain; }, where: async () => found ? [found] : [] };
  const tx = {
    execute: async (query) => { state.locks.push(new PgDialect().sqlToQuery(query)); },
    select: () => ({ from: (table) => table === wallets
      ? { where: async () => [{ id: "66666666-6666-4666-8666-666666666666", userId: actorId, ...wallet }] }
      : slotChain }),
    update: (table) => ({ set: (values) => ({ where: async () => { state.updatedWallet = { table, values }; } }) }),
    insert: (table) => ({ values: (value) => {
      if (table === courtBookings) state.inserted = value;
      if (table === walletTransactions) state.walletInserted = value;
      if (table !== courtBookings && table !== walletTransactions) state.notifications.push(value);
      const returning = async () =>
        table === courtBookings && conflict ? [] : [{ id: "55555555-5555-4555-8555-555555555555", ...value }];
      return { returning, onConflictDoNothing: () => ({ returning }) };
    } }),
  };
  return { db: { transaction: (callback) => callback(tx) }, state };
}
test("direct booking locks the slot, charges the wallet and inserts CONFIRMED collected booking", async () => {
  const { db, state } = bookingDb(slot());
  const booking = await insertDirectBooking(db, actorId, slotId);
  assert.match(state.locks[0].sql, /FOR UPDATE/);
  assert.ok(state.locks[0].params.includes(slotId));
  assert.match(state.locks[2].sql, /wallets/);
  assert.ok(state.locks[2].params.includes(actorId));
  assert.equal(state.inserted.bookingType, "DIRECT");
  assert.equal(state.inserted.status, "CONFIRMED");
  assert.equal(state.inserted.bookedByUserId, actorId);
  assert.equal(state.inserted.paymentStatus, "COLLECTED");
  assert.equal(state.inserted.paymentMethod, "WALLET");
  assert.equal(state.inserted.depositAmount, "0");
  assert.equal(state.walletInserted.transactionType, "BOOKING_PAYMENT");
  assert.equal(state.walletInserted.courtBookingId, "55555555-5555-4555-8555-555555555555");
  assert.equal(state.walletInserted.amount, "120000");
  assert.equal(state.updatedWallet.table, wallets);
  assert.equal(booking.totalPrice, "120000.00");
  assert.equal(booking.paymentStatus, "COLLECTED");
  assert.equal(booking.paymentMethod, "WALLET");
  assert.equal(booking.walletBalance, 380000);
  assert.equal(state.notifications.length, 2);
});
test("direct booking returns 402 without a wallet charge when the wallet balance is insufficient", async () => {
  const { db, state } = bookingDb(slot(), false, { status: "ACTIVE", balance: "50000.00" });
  await assert.rejects(insertDirectBooking(db, actorId, slotId),
    (error) => error instanceof HTTPException && error.status === 402 && error.message === "Insufficient wallet balance");
  assert.equal(state.walletInserted, null);
  assert.equal(state.updatedWallet, undefined);
});
test("direct booking rejects nonexistent, inactive, past, bad sport/price and concurrent collision", async () => {
  for (const found of [null, slot({ venueStatus: "PENDING_REVIEW" }),
    slot({ courtStatus: "INACTIVE" }), slot({ sportActive: false }), slot({ sportCode: "TENNIS" }),
    slot({ startsAt: new Date(Date.now() - 1000) }), slot({ price: "1.50" }),
    slot({ price: "0.00" })]) {
    const { db, state } = bookingDb(found);
    await assert.rejects(insertDirectBooking(db, actorId, slotId),
      (error) => error instanceof HTTPException && error.status === (found ? 409 : 404));
    assert.equal(state.inserted, null);
  }
  const { db } = bookingDb(slot(), true);
  await assert.rejects(insertDirectBooking(db, actorId, slotId),
    (error) => error instanceof HTTPException && error.status === 409);
});

test("owner booking list preserves DIRECT, confirmed and wallet-paid, without a match or guest label", async () => {
  const row = {
    id: "55555555-5555-4555-8555-555555555555",
    venueId,
    bookingType: "DIRECT", matchId: null, status: "CONFIRMED",
    startsAt: slot().startsAt, endsAt: slot().endsAt,
    venueName: "Venue A", courtName: "Court A", totalPrice: "120000.00",
    guestName: null, guestPhone: null, note: null,
    paymentMethod: "WALLET", paymentStatus: "COLLECTED",
  };
  let projection;
  let ownerFilter;
  const chain = {
    from() { return chain; }, leftJoin() { return chain; },
    innerJoin() { return chain; }, where(value) { ownerFilter = value; return chain; },
    orderBy() { return chain; }, limit: async () => [row],
  };
  const db = { select(fields) { projection = fields; return chain; } };
  const { bookings } = await ownerBookings(db, actorId);
  assert.ok(projection.bookingType && projection.paymentMethod && projection.paymentStatus && projection.venueId);
  assert.ok(projection.matchId && projection.guestName);
  assert.ok(new PgDialect().sqlToQuery(ownerFilter).params.includes(actorId));
  assert.deepEqual(bookings, [row]);
  assert.equal(bookings[0].bookingType, "DIRECT");
  assert.equal(bookings[0].matchId, null);
  assert.equal(bookings[0].paymentStatus, "COLLECTED");
  assert.equal(bookings[0].paymentMethod, "WALLET");
});

test("public venue detail validates calendar dates and filters available slots in SQL", () => {
  for (const date of ["2026-02-30", "2026-1-01", "garbage"]) {
    assert.equal(publicVenueDetailQuerySchema.safeParse({ date }).success, false);
  }
  assert.equal(publicVenueDetailQuerySchema.safeParse({ date: "2028-02-29" }).success, true);
  assert.equal(publicVenueDetailQuerySchema.safeParse({ date: "2028-02-29", extra: 1 }).success, false);
  const query = new PgDialect().sqlToQuery(publicVenueSlotsStatement(venueId,
    new Date("2026-12-23T17:00:00Z"), new Date("2026-12-24T17:00:00Z"), now));
  assert.match(query.sql, /"venues"\."status" = 'ACTIVE'/);
  assert.match(query.sql, /"courts"\."status" = 'ACTIVE'/);
  assert.match(query.sql, /"sports"\."is_active" = true/);
  assert.match(query.sql, /"court_slots"\."price" = trunc/);
  assert.match(query.sql, /"sports"\."cutoff_minutes"/);
  assert.match(query.sql, /NOT EXISTS[\s\S]+PENDING_APPROVAL', 'APPROVED', 'CONFIRMED/);
  assert.match(query.sql, /ORDER BY/);
  assert.ok(query.params.includes(venueId));
  assert.doesNotMatch(query.sql, /guest_phone|owner_user_id|password_hash/);
});
test("public detail returns identity and numeric VND slots, including an empty active venue", async () => {
  const venue = { id: venueId, name: "Venue A", address: "Street", areaName: "Area", city: "Da Nang" };
  const db = {
    select: () => ({ from: () => ({ where: async () => [venue] }) }),
    execute: async () => ({ rows: [{ id: slotId, courtId: "court", courtName: "Court A",
      sportCode: "BADMINTON", sportName: "Badminton", cutoffMinutes: "60",
      startsAt: "2026-12-24T02:00:00Z", endsAt: "2026-12-24T03:00:00Z", price: "120000.00" }] }),
  };
  const result = await getPublicVenue(db, venueId, "2026-12-24", now);
  assert.equal(result.venue.slots[0].price, 120000);
  assert.equal(result.venue.slots[0].cutoffMinutes, 60);
  assert.equal(result.venue.slots[0].startsAt, "2026-12-24T02:00:00.000Z");
  db.execute = async () => ({ rows: [] });
  assert.deepEqual((await getPublicVenue(db, venueId, "2026-12-24", now)).venue.slots, []);
  db.select = () => ({ from: () => ({ where: async () => [] }) });
  await assert.rejects(getPublicVenue(db, venueId, "2026-12-24", now),
    (error) => error instanceof HTTPException && error.status === 404);
  await assert.rejects(getPublicVenue(db, venueId, "2026-12-23", now),
    (error) => error instanceof HTTPException && error.status === 400);
});

let server, baseUrl;
before(async () => {
  server = createAdaptorServer({ fetch: (request) => app.fetch(request, {}) });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});
test("Node and Worker public detail reject bad input, past dates and missing DB", async () => {
  for (const path of [`/public/venues/nope?date=2028-01-01`,
    `/public/venues/${venueId}`, `/public/venues/${venueId}?date=2026-02-30`,
    `/public/venues/${venueId}?date=2028-01-01&date=2028-01-02`,
    `/public/venues/${venueId}?date=2028-01-01&other=x`,
    `/public/venues/${venueId}?date=2020-01-01`]) {
    const responses = [await fetch(baseUrl + path),
      await worker.fetch(new Request("https://sportsync.test" + path), {})];
    for (const response of responses) assert.equal(response.status, 400, path);
  }
  const path = `/public/venues/${venueId}?date=2028-01-01`;
  for (const response of [await fetch(baseUrl + path),
    await worker.fetch(new Request("https://sportsync.test" + path), {})]) {
    assert.equal(response.status, 503);
  }
});
test("Node and Worker direct booking require signed authentication and reject absent origin", async () => {
  const payload = JSON.stringify({ courtSlotId: slotId });
  const node = (headers) => fetch(baseUrl + "/bookings/direct", { method: "POST", headers, body: payload });
  const edge = (headers) => worker.fetch(new Request("https://sportsync.test/bookings/direct",
    { method: "POST", headers, body: payload }), { AUTH_SECRET: "x".repeat(32) });
  assert.equal((await node({ Origin: baseUrl })).status, 503);
  assert.equal((await edge({ Origin: "https://sportsync.test" })).status, 401);
  // A route-level middleware guard is verified without touching credentials or a database.
  const { requireTrustedOrigin } = await import("../dist/middlewares/trusted-origin.js");
  let called = false;
  const response = await requireTrustedOrigin({
    req: { method: "POST", header: () => undefined, url: "https://sportsync.test/bookings/direct" },
    env: {}, json: (body, status) => ({ body, status }),
  }, async () => { called = true; });
  assert.equal(response.status, 403);
  assert.equal(called, false);
});
