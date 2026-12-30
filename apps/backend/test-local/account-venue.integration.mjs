// Explicitly invoked local integration test. Never reads .env or DATABASE_URL.
// Usage: node test-local/account-venue.integration.mjs <loopback-postgres-port> [--serve|--serve-only]
import assert from "node:assert/strict";
import { once } from "node:events";
import { createConnection } from "node:net";
import { mkdtemp, mkdir, copyFile, readFile, writeFile, rm } from "node:fs/promises";
import { join, resolve, sep, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { homedir, tmpdir } from "node:os";
import pg from "pg";
import { hash } from "bcryptjs";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { neonConfig } from "@neondatabase/serverless";
import WebSocket, { WebSocketServer, createWebSocketStream } from "ws";
import { createAdaptorServer } from "@hono/node-server";
import { app } from "../dist/app.js";
import worker from "../dist/worker.js";

const pgPort = Number(process.argv[2]);
assert.ok(Number.isInteger(pgPort) && pgPort > 1024 && pgPort < 65536, "Provide the disposable loopback PostgreSQL port");
const serveOnly = process.argv.includes("--serve-only");
const serve = serveOnly || process.argv.includes("--serve");
const backendRoot = fileURLToPath(new URL("../", import.meta.url));
const migrationsFolder = join(backendRoot, "src/db/migrations");
const databaseUrl = `postgresql://postgres@127.0.0.1:${pgPort}/sportsync_account_test`;
const pool = new pg.Pool({ connectionString: databaseUrl, connectionTimeoutMillis: 10_000 });
const proxy = new WebSocketServer({ host: "127.0.0.1", port: 0, perMessageDeflate: false });
await once(proxy, "listening");
proxy.on("connection", (socket) => {
  // Fixed loopback target: this is not an open/production database proxy.
  const tcp = createConnection({ host: "127.0.0.1", port: pgPort });
  const stream = createWebSocketStream(socket);
  tcp.on("error", () => socket.terminate());
  stream.on("error", () => tcp.destroy());
  socket.on("close", () => tcp.destroy());
  stream.pipe(tcp).pipe(stream);
});
// Test-process-only transport for the real Neon Pool used by production routes.
neonConfig.webSocketConstructor = WebSocket;
neonConfig.wsProxy = `127.0.0.1:${proxy.address().port}/v1`;
neonConfig.useSecureWebSocket = false;
neonConfig.pipelineConnect = false;
neonConfig.poolQueryViaFetch = false;

const bindings = {
  DATABASE_URL: databaseUrl,
  AUTH_SECRET: randomUUID() + randomUUID(),
};
let origin;
const frontendDist = resolve(backendRoot, "../frontend/dist");
const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css",
  ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".woff2": "font/woff2" };
const server = createAdaptorServer({ fetch: async (request) => {
  const url = new URL(request.url);
  if (url.pathname.startsWith("/api/")) {
    url.pathname = url.pathname.slice(4);
    return app.fetch(new Request(url, request), bindings);
  }
  if (url.pathname === "/health" || !serve) return app.fetch(request, bindings);
  const target = resolve(frontendDist, "." + decodeURIComponent(url.pathname));
  if (target !== frontendDist && !target.startsWith(frontendDist + sep)) return new Response("Not found", { status: 404 });
  try {
    const bytes = await readFile(target);
    return new Response(bytes, { headers: { "Content-Type": mime[extname(target)] || "application/octet-stream" } });
  } catch (error) {
    if (!["ENOENT", "EISDIR"].includes(error.code)) throw error;
    if (extname(url.pathname)) return new Response("Not found", { status: 404 });
    return new Response(await readFile(join(frontendDist, "index.html")), { headers: { "Content-Type": mime[".html"] } });
  }
} });
await new Promise((done) => server.listen(serve ? 4175 : 0, "127.0.0.1", done));
origin = `http://127.0.0.1:${server.address().port}`;
bindings.CORS_ALLOWED_ORIGIN = origin;
let passed = 0;
const results = [];
let stageFolder;
const fixturePassword = randomUUID() + "Aa1!";
const legacyId = randomUUID();

async function check(name, run) {
  await run();
  results.push(name);
  passed++;
  console.log(`PASS ${name}`);
}
function cookie(response) {
  return response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
}
async function request(runtime, path, { method = "GET", body, session, status = 200 } = {}) {
  const headers = { Origin: origin, ...(session ? { Cookie: session } : {}),
    ...(body !== undefined ? { "Content-Type": "application/json" } : {}) };
  const init = { method, headers, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) };
  const response = runtime === "Node"
    ? await fetch(origin + (serve ? "/api" : "") + path, init)
    : await worker.fetch(new Request(origin + path, init), bindings);
  const data = await response.json();
  assert.equal(response.status, status, `${runtime} ${method} ${path}: ${JSON.stringify(data)}`);
  return { data, session: cookie(response), response };
}
async function closeResources() {
  await new Promise((done) => server.close(done));
  for (const client of proxy.clients) client.terminate();
  await new Promise((done) => proxy.close(done));
  await pool.end();
  if (stageFolder) await rm(stageFolder, { recursive: true });
}

try {
  if (serveOnly) {
    await check("serve only the migrated disposable local database", async () => {
      assert.equal((await pool.query("select current_database() as name")).rows[0].name, "sportsync_account_test");
      await pool.query("select username,auth_version from users limit 0");
      await pool.query("select open_time,close_time from venues limit 0");
      assert.equal((await pool.query('select count(*)::int as count from drizzle.__drizzle_migrations')).rows[0].count, 4);
    });
  } else {
  await check("database target is the isolated local test database", async () => {
    const result = await pool.query("select current_database() as name");
    assert.equal(result.rows[0].name, "sportsync_account_test");
    const existing = await pool.query("select to_regclass('public.users') as users");
    assert.equal(existing.rows[0].users, null, "Use a fresh disposable database; never overwrite an existing one");
  });
  await check("migrations 0000–0002 apply to PostgreSQL 18", async () => {
    const tempRoot = process.platform === "win32" ? join(homedir(), "AppData/Local/Temp/opencode") : tmpdir();
    stageFolder = await mkdtemp(join(tempRoot, "sportsync-local-migrations-"));
    await mkdir(join(stageFolder, "meta"));
    const journal = JSON.parse(await readFile(join(migrationsFolder, "meta/_journal.json"), "utf8"));
    const entries = journal.entries.filter((entry) => entry.idx < 3);
    await writeFile(join(stageFolder, "meta/_journal.json"), JSON.stringify({ ...journal, entries }));
    for (const entry of entries) await copyFile(join(migrationsFolder, entry.tag + ".sql"), join(stageFolder, entry.tag + ".sql"));
    await migrate(drizzle(pool), { migrationsFolder: stageFolder });
    await pool.query(`insert into users (id,email,phone,password_hash,display_name,status)
      values ($1,$2,$3,$4,$5,'ACTIVE')`,
    [legacyId, "legacy-local@example.test", "+84 (905) 000-001", await hash(fixturePassword, 4), "Legacy local fixture"]);
  });
  await check("pre-migration schema reproduces the missing username column", async () => {
    await assert.rejects(pool.query("select username from users"), { code: "42703" });
  });
  await check("migration 0003 fixes schema, preserves legacy account and normalizes phone", async () => {
    await migrate(drizzle(pool), { migrationsFolder });
    const result = await pool.query("select email,username,phone,auth_version from users where id=$1", [legacyId]);
    assert.deepEqual(result.rows[0], { email: "legacy-local@example.test", username: null, phone: "0905000001", auth_version: 0 });
    await migrate(drizzle(pool), { migrationsFolder });
    assert.equal((await pool.query('select count(*)::int as count from drizzle.__drizzle_migrations')).rows[0].count, 4);
    await pool.query(`insert into sports (id,code,name,default_deposit_amount,cutoff_minutes,settlement_timeout_minutes)
      values (1,'BADMINTON','Cầu lông',10000,60,30),(2,'PICKLEBALL','Pickleball',10000,60,30),(3,'FOOTBALL','Bóng đá',10000,60,30)`);
  });

  for (const [index, runtime] of ["Node", "Worker handler"].entries()) {
    const suffix = runtime === "Node" ? "node" : "worker";
    const phone = `09051${String(index + 1).padStart(5, "0")}`;
    const ownerPhone = `09052${String(index + 1).padStart(5, "0")}`;
    const identifier = `local_${suffix}`;
    let player, owner, playerSession, ownerSession, venue, court, slots;
    const day = new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10);
    const at = (time) => `${day}T${time}:00+07:00`;
    await check(`${runtime}: legacy email and normalized phone login work`, async () => {
      for (const login of [{ email: "legacy-local@example.test" }, { identifier: "+84905000001" }]) {
        const result = await request(runtime, "/users/signIn", { method: "POST", body: { ...login, password: fixturePassword } });
        assert.equal(result.data.user.id, legacyId);
        assert.ok(result.session);
      }
    });
    await check(`${runtime}: register username/mobile without email and reject duplicate identity`, async () => {
      const body = { username: identifier.toUpperCase(), phone, password: fixturePassword, displayName: "Local integration player" };
      const result = await request(runtime, "/users/signUp", { method: "POST", status: 201, body });
      player = result.data.user;
      playerSession = result.session;
      assert.equal(player.email, null);
      assert.equal(player.username, identifier);
      assert.equal("passwordHash" in player, false);
      await request(runtime, "/users/signUp", { method: "POST", status: 409, body });
      await request(runtime, "/users/signUp", { method: "POST", status: 409, body: { ...body, username: identifier + "_dup" } });
      const ownerResult = await request(runtime, "/users/signUp", { method: "POST", status: 201,
        body: { username: identifier + "_owner", phone: ownerPhone, password: fixturePassword, role: "VENUE_OWNER", email: "" } });
      owner = ownerResult.data.user; ownerSession = ownerResult.session;
      assert.equal(owner.email, null);
    });
    await check(`${runtime}: save profile and read real reputation/overview`, async () => {
      const profile = { displayName: "Updated local player", bio: "Saved before team creation", readyToPlay: true };
      const saved = await request(runtime, "/users/me/profile", { method: "PATCH", session: playerSession, body: profile });
      assert.deepEqual(saved.data.profile, profile);
      assert.deepEqual((await request(runtime, "/users/me/profile", { session: playerSession })).data.profile, profile);
      assert.equal((await request(runtime, "/reputation/me", { session: playerSession })).data.user.reputationScore, 85);
      await request(runtime, "/players/overview", { session: playerSession });
    });
    await check(`${runtime}: automatically approve venue and atomically create three child courts`, async () => {
      const result = await request(runtime, "/courts/venues", { method: "POST", status: 201, session: ownerSession,
        body: { name: `Local ${suffix} venue`, address: "Local test address", areaName: "Hải Châu", city: "Da Nang",
          latitude: 16.05, longitude: 108.2, openTime: "08:00", closeTime: "22:00",
          courts: [{ sportId: 1, count: 2, matchFormats: ["1v1", "2v2"] }, { sportId: 3, count: 1, matchFormats: ["5v5"] }] } });
      venue = result.data.data;
      assert.equal(venue.status, "ACTIVE");
      assert.equal(venue.openTime, "08:00");
      const list = (await request(runtime, "/courts/owner", { session: ownerSession })).data.data;
      assert.equal(list.length, 3);
      court = list.find((value) => value.sport.code === "BADMINTON");
      assert.ok(court);
    });
    await check(`${runtime}: invalid sport registration leaves no partial venue`, async () => {
      const before = (await pool.query("select count(*)::int as count from venues")).rows[0].count;
      await request(runtime, "/courts/venues", { method: "POST", status: 400, session: ownerSession,
        body: { name: "Must not persist", address: "Local test", areaName: "Test", city: "Da Nang",
          latitude: 16.05, longitude: 108.2, openTime: "00:00", closeTime: "24:00",
          courts: [{ sportId: 32760, count: 2 }] } });
      assert.equal((await pool.query("select count(*)::int as count from venues")).rows[0].count, before);
      await request(runtime, `/courts/venues/${venue.id}`, { method: "PATCH", status: 403,
        session: playerSession, body: { name: "Not allowed" } });
    });
    await check(`${runtime}: enforce venue opening hours when creating slots`, async () => {
      await request(runtime, `/courts/${court.id}/slots`, { method: "POST", status: 400, session: ownerSession,
        body: { slots: [{ startsAt: at("07:00"), endsAt: at("07:30"), price: 100000 }] } });
      slots = (await request(runtime, `/courts/${court.id}/slots`, { method: "POST", status: 201, session: ownerSession,
        body: { slots: [
          { startsAt: at("08:00"), endsAt: at("08:30"), price: 100000 },
          { startsAt: at("10:00"), endsAt: at("10:30"), price: 100000 },
          { startsAt: at("12:00"), endsAt: at("12:30"), price: 100000 },
          { startsAt: at("21:30"), endsAt: at("22:00"), price: 100000 },
        ] } })).data.data;
      assert.equal(slots.length, 4);
    });
    await check(`${runtime}: changed hours lock old slots and filter public SQL availability`, async () => {
      await request(runtime, `/courts/venues/${venue.id}`, { method: "PATCH", session: ownerSession,
        body: { openTime: "09:00", closeTime: "21:00" } });
      const owned = (await request(runtime, "/courts/owner", { session: ownerSession })).data.data.find((value) => value.id === court.id);
      const closed = owned.slots.find((value) => value.id === slots[0].id);
      assert.equal(closed.availability, "LOCKED");
      assert.equal(closed.outsideOpeningHours, true);
      const available = (await request(runtime, `/public/venues/${venue.id}?date=${day}`)).data.venue.slots;
      assert.equal(available.length, 2);
      assert.ok(!available.some((value) => value.id === slots[0].id || value.id === slots[3].id));
      const listing = (await request(runtime, `/public/venues?date=${day}`)).data.venues.find((value) => value.id === venue.id);
      assert.equal(listing.availableSlotCount, 2);
    });
    await check(`${runtime}: reject outside-hours direct/team bookings and removed guest route`, async () => {
      await request(runtime, "/bookings/direct", { method: "POST", session: playerSession, status: 409,
        body: { courtSlotId: slots[0].id } });
      await request(runtime, "/matches", { method: "POST", session: playerSession, status: 409,
        body: { courtSlotId: slots[0].id, minPlayers: 2, maxPlayers: 4, teamName: "Outside hours" } });
      await request(runtime, "/bookings/guest", { method: "POST", session: ownerSession, status: 404, body: {} });
    });
    await check(`${runtime}: create team and direct booking with actual SQL transactions`, async () => {
      const result = await request(runtime, "/matches", { method: "POST", session: playerSession, status: 201,
        body: { courtSlotId: slots[1].id, minPlayers: 2, maxPlayers: 4, teamName: "Local integration team" } });
      assert.equal(result.data.match.teamName, "Local integration team");
      assert.equal(result.data.paymentProviderUnavailable, true, "No real payment provider is used in local tests");
      await request(runtime, "/bookings/direct", { method: "POST", session: playerSession, status: 201,
        body: { courtSlotId: slots[2].id } });
      await request(runtime, "/bookings/direct", { method: "POST", session: playerSession, status: 409,
        body: { courtSlotId: slots[2].id } });
      const rows = await pool.query("select count(*)::int as count from court_bookings where booked_by_user_id=$1", [player.id]);
      assert.equal(rows.rows[0].count, 2);
    });
    await check(`${runtime}: password change invalidates every existing signed session`, async () => {
      const login = await request(runtime, "/users/signIn", { method: "POST",
        body: { identifier: "+84" + phone.slice(1), password: fixturePassword } });
      await request(runtime, "/users/changePassword", { method: "POST", session: playerSession, status: 400,
        body: { currentPassword: "incorrect-local-test-input", newPassword: randomUUID() } });
      await request(runtime, "/users/me", { session: playerSession });
      const newPassword = randomUUID() + "Bb2!";
      await request(runtime, "/users/changePassword", { method: "POST", session: playerSession,
        body: { currentPassword: fixturePassword, newPassword } });
      await request(runtime, "/users/me", { session: playerSession, status: 401 });
      await request(runtime, "/users/me", { session: login.session, status: 401 });
      await request(runtime, "/users/signIn", { method: "POST", status: 401,
        body: { identifier, password: fixturePassword } });
      const updated = await request(runtime, "/users/signIn", { method: "POST", body: { identifier, password: newPassword } });
      await request(runtime, "/users/me", { session: updated.session });
      assert.equal((await pool.query("select auth_version from users where id=$1", [player.id])).rows[0].auth_version, 1);
    });
  }
  console.log(`LOCAL INTEGRATION: ${passed}/${passed} checks passed; migrations 0000–0003 applied only to disposable local PostgreSQL.`);
  }
  if (serve) {
    console.log(`LOCAL TEST UI: ${origin} — register a new account here; this is an isolated test database.`);
    console.log("PayOS/SMS/FCM are not configured. Stop this process to close the local app and database proxy.");
    await new Promise((done) => {
      process.once("SIGINT", done);
      process.once("SIGTERM", done);
    });
  }
} catch (error) {
  console.error(`LOCAL INTEGRATION FAILED after ${passed} checks:`, error);
  process.exitCode = 1;
} finally {
  await closeResources();
}
