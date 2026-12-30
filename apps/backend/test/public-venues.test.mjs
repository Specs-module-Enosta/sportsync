import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createAdaptorServer } from "@hono/node-server";
import { PgDialect } from "drizzle-orm/pg-core";
import { app } from "../dist/app.js";
import worker from "../dist/worker.js";
import { publicVenueQuerySchema, vietnamDay } from "../dist/modules/public/public-venues/public-venues.schema.js";
import { vietnamToday, listPublicVenues } from "../dist/modules/public/public-venues/public-venues.service.js";
import { publicVenueStatement } from "../dist/modules/public/public-venues/public-venues.repository.js";
import { geocodeAddress } from "../dist/geocoding.js";

const query = (input) => new PgDialect().sqlToQuery(publicVenueStatement(
  input, new Date("2026-12-23T17:00:00.000Z"), new Date("2026-12-24T17:00:00.000Z"),
  new Date("2026-12-24T01:00:00.000Z"),
));

test("query validation trims search and area, rejects unknowns, invalid dates and ranges", () => {
  const accepted = publicVenueQuerySchema.parse({
    search: "  Badminton  ", area: "  Hai Chau  ", sport: "BADMINTON",
    date: "2028-02-29", from: "08:00", to: "09:00",
  });
  assert.equal(accepted.search, "Badminton");
  assert.equal(accepted.area, "Hai Chau");
  for (const invalid of [
    { unexpected: "x" }, { search: "x".repeat(101) }, { area: "x".repeat(121) },
    { sport: "TENNIS" }, { date: "2026-02-29" }, { date: "2026-13-01" },
    { date: "2026-1-01" }, { from: "24:00" }, { to: "9:00" },
    { from: "09:00", to: "09:00" }, { from: "10:00", to: "09:00" },
  ]) assert.equal(publicVenueQuerySchema.safeParse(invalid).success, false, JSON.stringify(invalid));
  assert.equal(publicVenueQuerySchema.safeParse({ from: "08:00" }).success, true);
});

test("Vietnam UTC+7 day boundaries and today's default cross UTC midnight", () => {
  assert.deepEqual(vietnamDay("2026-12-24"), {
    start: new Date("2026-12-23T17:00:00.000Z"),
    end: new Date("2026-12-24T17:00:00.000Z"),
  });
  assert.equal(vietnamDay("2026-02-30"), null);
  assert.equal(vietnamToday(new Date("2026-12-23T16:59:59Z")), "2026-12-23");
  assert.equal(vietnamToday(new Date("2026-12-23T17:00:00Z")), "2026-12-24");
  let statement;
  const db = { execute: async (sql) => { statement = sql; return { rows: [] }; } };
  return listPublicVenues(db, {}, new Date("2026-12-23T17:00:00Z")).then((response) => {
    assert.deepEqual(response, { date: "2026-12-24", venues: [] });
    assert.ok(new PgDialect().sqlToQuery(statement).params.some((p) =>
      p instanceof Date && p.toISOString() === "2026-12-23T17:00:00.000Z"));
  });
});

test("SQL lists approved venues even without slots and aggregates only free slots", () => {
  const { sql, params } = query({
    search: "100%_\\ hall", area: "district", sport: "FOOTBALL",
    from: "08:30", to: "10:00",
  });
  assert.match(sql, /WITH eligible AS/);
  assert.match(sql, /"venues"\."status" = 'ACTIVE'/);
  assert.match(sql, /LEFT JOIN "court_slots"/);
  assert.match(sql, /"courts"\."status" = 'ACTIVE'/);
  assert.match(sql, /"sports"\."is_active" = true/);
  assert.match(sql, /"court_slots"\."starts_at" >=/);
  assert.match(sql, /"court_slots"\."starts_at" </);
  assert.match(sql, /"court_slots"\."starts_at" >/);
  assert.match(sql, /"court_slots"\."ends_at" <=/);
  assert.match(sql, /"court_slots"\."price" = trunc/);
  assert.match(sql, /NOT EXISTS[\s\S]+PENDING_APPROVAL', 'APPROVED', 'CONFIRMED/);
  assert.match(sql, /position\(lower\(\$\d+\) in lower\("venues"\."name"\)\)/);
  assert.match(sql, /position\(lower\(\$\d+\) in lower\("venues"\."address"\)\)/);
  assert.match(sql, /count\(DISTINCT court_id\)::int/);
  assert.match(sql, /count\(DISTINCT slot_id\)::int/);
  assert.match(sql, /coalesce\(min\(price\), 0\)/);
  assert.match(sql, /jsonb_agg\(DISTINCT jsonb_build_object/);
  assert.match(sql, /GROUP BY[\s\S]+ORDER BY venue_name, venue_id[\s\S]+LIMIT 100/);
  assert.equal((sql.match(/LIMIT 100/g) ?? []).length, 1);
  assert.ok(params.includes("100%_\\ hall"));
  assert.ok(params.includes("district"));
  assert.ok(params.includes("FOOTBALL"));
  assert.ok(params.some((p) => p instanceof Date && p.toISOString() === "2026-12-24T01:30:00.000Z"));
  assert.ok(params.some((p) => p instanceof Date && p.toISOString() === "2026-12-24T03:00:00.000Z"));
  assert.ok(!sql.includes("100%_\\ hall"));
  assert.doesNotMatch(sql, /owner_user_id|guest_phone|password_hash/);
});

test("repository returns only public projection, numeric prices and stable sports ordering", async () => {
  const db = { execute: async () => ({ rows: [{
    id: "id-1", name: "Court A", address: "Street", areaName: "Ward", city: "Da Nang",
    latitude: "16.05", longitude: 108.2,
    courtCount: 2, availableSlotCount: 3, minPrice: "120000.00",
    sports: [{ code: "PICKLEBALL", name: "Pickleball" }, { code: "BADMINTON", name: "Badminton" }],
  }] }) };
  const { venues } = await listPublicVenues(db, { date: "2026-12-24" }, new Date("2026-12-23T16:00:00Z"));
  assert.deepEqual(venues, [{
    id: "id-1", name: "Court A", address: "Street", areaName: "Ward", city: "Da Nang",
    latitude: 16.05, longitude: 108.2,
    courtCount: 2, availableSlotCount: 3, minPrice: 120000,
    sports: [{ code: "BADMINTON", name: "Badminton" }, { code: "PICKLEBALL", name: "Pickleball" }],
  }]);
});

test("approved venue without free slots stays visible with zero minimum price", async () => {
  const db = { execute: async () => ({ rows: [{
    id: "id-2", name: "Court B", address: "Street", areaName: "Ward", city: "Da Nang",
    latitude: 16.06, longitude: 108.21, courtCount: 1, availableSlotCount: 0,
    minPrice: "0", sports: [{ code: "FOOTBALL", name: "Football" }],
  }] }) };
  const { venues } = await listPublicVenues(db, { date: "2026-12-24" });
  assert.equal(venues[0].availableSlotCount, 0);
  assert.equal(venues[0].minPrice, 0);
  assert.equal(venues[0].latitude, 16.06);
});

test("SQL projects venue coordinates alongside the public venue list", () => {
  const { sql } = query({ sport: "BADMINTON" });
  assert.match(sql, /"venues"\."latitude" AS latitude/);
  assert.match(sql, /"venues"\."longitude" AS longitude/);
  assert.match(sql, /GROUP BY[\s\S]+latitude, longitude/);
});

test("Nominatim geocoding resolves addresses and ignores missing or invalid results", async () => {
  let requested;
  const okFetch = async (input) => {
    requested = new URL(String(input));
    return Response.json([{ lat: "16.05", lon: "108.2" }]);
  };
  assert.deepEqual(await geocodeAddress("1 Main St, Da Nang, Vietnam", okFetch),
    { latitude: 16.05, longitude: 108.2 });
  assert.equal(requested.origin + requested.pathname, "https://nominatim.openstreetmap.org/search");
  assert.equal(requested.searchParams.get("q"), "1 Main St, Da Nang, Vietnam");
  assert.equal(requested.searchParams.get("countrycodes"), "vn");

  const zeroResultFetch = async () => Response.json([]);
  assert.equal(await geocodeAddress("Nowhere", zeroResultFetch), null);
  const outOfRangeFetch = async () => Response.json([{ lat: "200", lon: "108" }]);
  assert.equal(await geocodeAddress("Bad coords", outOfRangeFetch), null);
  const failingFetch = async () => new Response("error", { status: 500 });
  assert.equal(await geocodeAddress("1 Main St", failingFetch), null);
  assert.equal(await geocodeAddress("   "), null);
});

test("public venue list geocodes venues without coordinates lazily and caches the pin", async () => {
  const saved = [];
  const db = {
    execute: async () => ({ rows: [{
      id: "11111111-1111-4111-8111-111111111111", name: "Court A", address: "Street",
      areaName: "Ward", city: "Da Nang", latitude: null, longitude: null,
      courtCount: 1, availableSlotCount: 1, minPrice: "100000.00",
      sports: [{ code: "BADMINTON", name: "Badminton" }],
    }] }),
    update: () => ({ set: (value) => ({ where: async () => { saved.push(value); } }) }),
  };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => Response.json([{ lat: "16.04", lon: "108.21" }]);
  try {
    const { venues } = await listPublicVenues(db, { date: "2026-12-24" },
      new Date("2026-12-23T16:00:00Z"));
    assert.equal(venues[0].latitude, 16.04);
    assert.equal(venues[0].longitude, 108.21);
    assert.deepEqual(saved, [{ latitude: 16.04, longitude: 108.21 }]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

let server;
let baseUrl;
before(async () => {
  server = createAdaptorServer({ fetch: (request) => app.fetch(request, {}) });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test("invalid public requests return 400 before database access in Node and Worker", async () => {
  for (const path of [
    "?unknown=x", "?date=2026-02-30", "?sport=TENNIS", "?from=10:00&to=09:00",
    "?search=x&search=y", "?to=24:00",
  ]) {
    const node = await fetch(`${baseUrl}/public/venues${path}`);
    const edge = await worker.fetch(new Request(`https://sportsync.test/public/venues${path}`), {});
    for (const response of [node, edge]) {
      assert.equal(response.status, 400, path);
      assert.deepEqual(await response.json(), { error: "Invalid query" });
    }
  }
});

test("public discovery needs no session; valid input without DB yields 503 in Node and Worker", async () => {
  const node = await fetch(`${baseUrl}/public/venues?search=%20court%20`);
  const edge = await worker.fetch(new Request("https://sportsync.test/public/venues?sport=FOOTBALL"), {});
  for (const response of [node, edge]) {
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { error: "Database not configured" });
  }
});
