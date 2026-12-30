import assert from "node:assert/strict";
import { test } from "node:test";
import { hash } from "bcryptjs";
import { PgDialect } from "drizzle-orm/pg-core";
import { app } from "../dist/app.js";
import worker from "../dist/worker.js";
import { signUpSchema, signInSchema, changePasswordSchema } from "../dist/modules/system/auth/auth.schema.js";
import { normalizePhone } from "../dist/modules/system/auth/auth.phone.js";
import {
  changeUserPassword,
  createAccessToken,
  createSessionValue,
  parseAccessToken,
  parseSessionValue,
  revokeUserSession,
  signInUser,
} from "../dist/modules/system/auth/auth.service.js";
import { hashPassword, verifyPassword } from "../dist/modules/system/auth/auth.password.js";
import { findAuthUserByIdentifier } from "../dist/modules/system/auth/auth.repository.js";
import { createVenueSchema, courtScheduleSchema } from "../dist/modules/venue/courts/courts.schema.js";
import { isWithinVenueHours } from "../dist/modules/venue/courts/venue-hours.js";
import { createVenue, DEFAULT_30M_SCHEDULE } from "../dist/modules/venue/courts/courts.service.js";
import { courts, venues } from "../dist/db/schema/index.js";
import { insertDirectBooking } from "../dist/modules/venue/direct-bookings/direct-bookings.repository.js";
import { createRoom } from "../dist/modules/player/matches/matches.repository.js";

const id = "11111111-1111-4111-8111-111111111111";
const registration = {
  username: "New_Player",
  email: " USER@EXAMPLE.COM ",
  verificationCode: "123456",
  phone: "+84 (905) 123-456",
  password: "a-long-password",
};

test("registration requires a verified email, username and canonical mobile phone", () => {
  const result = signUpSchema.parse(registration);
  assert.equal(result.username, "new_player");
  assert.equal(result.phone, "0905123456");
  assert.equal(result.email, "user@example.com");
  assert.equal(signUpSchema.safeParse({ ...registration, email: undefined }).success, false);
  assert.equal(signUpSchema.parse({ ...registration, email: " USER@EXAMPLE.COM " }).email, "user@example.com");
  for (const patch of [{ username: "12ab" }, { username: "a@" }, { username: "ab" },
    { username: undefined }, { phone: undefined }, { phone: "12345678" }, { email: "invalid" },
    { role: "ADMIN" }]) {
    assert.equal(signUpSchema.safeParse({ ...registration, ...patch }).success, false);
  }
  assert.equal(normalizePhone("0084 905 123 456"), "0905123456");
  assert.equal(normalizePhone("0905-123-456"), "0905123456");
});

test("sign-in accepts username/mobile and keeps the legacy email contract", async () => {
  for (const payload of [
    { identifier: "new_player", password: "secret" },
    { identifier: "+84905123456", password: "secret" },
    { email: "user@example.com", password: "secret" },
  ]) assert.equal(signInSchema.safeParse(payload).success, true);
  assert.equal(signInSchema.safeParse({ password: "secret" }).success, false);
  let condition;
  const db = { select: () => ({ from: () => ({ where: async (value) => { condition = value; return []; } }) }) };
  await findAuthUserByIdentifier(db, "+84905123456");
  const query = new PgDialect().sqlToQuery(condition);
  assert.match(query.sql, /username/);
  assert.match(query.sql, /email/);
  assert.match(query.sql, /phone/);
  assert.ok(query.params.includes("0905123456"));
  const passwordHash = await hashPassword("correct-password");
  const authDb = { select: () => ({ from: () => ({ where: async () => [{
    id, email: null, username: "new_player", status: "ACTIVE", passwordHash, authVersion: 0,
  }] }) }) };
  const user = await signInUser(authDb, { identifier: "new_player", password: "correct-password" });
  assert.equal(user.email, null);
  assert.equal(user.username, "new_player");
  assert.equal("passwordHash" in user, false);
  assert.equal(await signInUser(authDb, { identifier: "new_player", password: "wrong" }), null);
});

test("sign-in upgrades legacy bcrypt hashes to PBKDF2 without invalidating sessions", async () => {
  const legacyHash = await hash("legacy-password", 4);
  let updated;
  const db = {
    select: () => ({ from: () => ({ where: async () => [{
      id, username: "legacy", status: "ACTIVE", passwordHash: legacyHash, authVersion: 2,
    }] }) }),
    update: () => ({ set: (input) => { updated = input; return {
      where: () => ({ returning: async () => [{ id }] }),
    }; } }),
  };
  const user = await signInUser(db, { identifier: "legacy", password: "legacy-password" });
  assert.equal(user.username, "legacy");
  assert.ok(updated.passwordHash.startsWith("pbkdf2_sha256$"));
  assert.equal("authVersion" in updated, false);
  assert.equal(await verifyPassword("legacy-password", updated.passwordHash), true);
  assert.equal(await verifyPassword("wrong-password", updated.passwordHash), false);
});

test("password change checks current password, hashes replacement and increments session version atomically", async () => {
  const passwordHash = await hash("old-password", 4);
  let values;
  let where;
  const db = {
    select: () => ({ from: () => ({ where: async () => [{ id, status: "ACTIVE", passwordHash }] }) }),
    update: () => ({ set: (input) => { values = input; return { where: (condition) => {
      where = condition; return { returning: async () => [{ id }] };
    } }; } }),
  };
  await assert.rejects(changeUserPassword(db, id, "wrong", "new-password"), { status: 400 });
  assert.equal(values, undefined);
  await changeUserPassword(db, id, "old-password", "new-password");
  assert.notEqual(values.passwordHash, "new-password");
  assert.ok(values.passwordHash.startsWith("pbkdf2_sha256$"));
  assert.equal(await verifyPassword("new-password", values.passwordHash), true);
  assert.match(new PgDialect().sqlToQuery(values.authVersion).sql, /auth_version.*\+ 1/);
  const predicate = new PgDialect().sqlToQuery(where);
  assert.ok(predicate.params.includes(id));
  assert.ok(predicate.params.includes(passwordHash));
  assert.equal(changePasswordSchema.safeParse({ currentPassword: "same-password", newPassword: "same-password" }).success, false);
  assert.equal(changePasswordSchema.safeParse({ currentPassword: "old", newPassword: "short" }).success, false);
});

test("a concurrent password change cannot overwrite a newer password", async () => {
  const passwordHash = await hash("old-password", 4);
  const db = {
    select: () => ({ from: () => ({ where: async () => [{ id, status: "ACTIVE", passwordHash }] }) }),
    update: () => ({ set: () => ({ where: () => ({ returning: async () => [] }) }) }),
  };
  await assert.rejects(changeUserPassword(db, id, "old-password", "new-password"), { status: 409 });
});

test("signed session payloads carry the password version and preserve version-zero legacy sessions", () => {
  const current = parseSessionValue(createSessionValue(id, 3));
  assert.equal(current.userId, id);
  assert.equal(current.authVersion, 3);
  assert.equal(parseSessionValue(`${id}.${Date.now() + 60_000}`).authVersion, 0);
  assert.equal(parseSessionValue(`${id}.nope.${Date.now() + 60_000}`), null);
  assert.equal(parseSessionValue(`${id}.2.${Date.now() - 1}`), null);
});

test("JWT access tokens validate signature, purpose, expiry, and auth version", async () => {
  const secret = "a".repeat(32);
  const now = Date.now();
  const token = await createAccessToken(id, 4, secret, now);
  const session = await parseAccessToken(token, secret, now);
  assert.equal(session.userId, id);
  assert.equal(session.authVersion, 4);
  assert.equal(await parseAccessToken(token, "b".repeat(32), now), null);
  assert.equal(await parseAccessToken(`${token.slice(0, -1)}x`, secret, now), null);
  assert.equal(await parseAccessToken(token, secret, now + 8 * 24 * 60 * 60 * 1000), null);
});

test("sign-out increments the auth version and rejects stale versions", async () => {
  let where;
  let values;
  const db = {
    update: () => ({ set: (input) => {
      values = input;
      return { where: (condition) => {
        where = condition;
        return { returning: async () => [{ id }] };
      } };
    } }),
  };
  await revokeUserSession(db, id, 3);
  assert.match(new PgDialect().sqlToQuery(values.authVersion).sql, /auth_version.*\+ 1/);
  assert.ok(new PgDialect().sqlToQuery(where).params.includes(3));
  await assert.rejects(revokeUserSession(db, id, undefined), { status: 401 });
});

test("Bearer JWT authentication is accepted by Node and Worker middleware", async () => {
  const secret = "a".repeat(32);
  const token = await createAccessToken(id, 0, secret);
  for (const handler of [app, worker]) {
    const valid = await handler.fetch(new Request("https://sportsync.test/users/me", {
      headers: { Authorization: `Bearer ${token}` },
    }), { AUTH_SECRET: secret });
    assert.equal(valid.status, 503);
    assert.deepEqual(await valid.json(), { error: "Database not configured" });
    const invalid = await handler.fetch(new Request("https://sportsync.test/users/me", {
      headers: { Authorization: "Bearer not-a-token" },
    }), { AUTH_SECRET: secret });
    assert.equal(invalid.status, 401);
  }
});

test("password change requires a trusted origin and session in Node and Worker handlers", async () => {
  for (const handler of [app, worker]) {
    const response = await handler.fetch(new Request("https://sportsync.test/users/changePassword", {
      method: "POST", headers: { Origin: "https://sportsync.test", "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword: "old-password", newPassword: "new-password" }),
    }), { AUTH_SECRET: "a".repeat(32) });
    assert.equal(response.status, 401);
    const untrusted = await handler.fetch(new Request("https://sportsync.test/users/changePassword", {
      method: "POST", headers: { Origin: "https://evil.test", "Content-Type": "application/json" }, body: "{}",
    }), { AUTH_SECRET: "a".repeat(32) });
    assert.equal(untrusted.status, 403);
  }
});

test("venue registration validates hours and integer child-court counts", () => {
  const input = { name: "Venue", address: "Address", areaName: "Center", city: "Da Nang",
    openTime: "00:00", closeTime: "24:00", courts: [{ sportId: 1, count: 12 }] };
  assert.equal(createVenueSchema.safeParse(input).success, true);
  for (const patch of [
    { openTime: "24:00" }, { closeTime: "24:30" }, { openTime: "10:00", closeTime: "09:00" },
    { courts: [{ sportId: 1, count: 1.5 }] }, { courts: [{ sportId: 1, count: 0 }] },
    { courts: [{ sportId: 1, count: 101 }] },
    { courts: [{ sportId: 1, count: 1 }, { sportId: 1, count: 2 }] },
  ]) assert.equal(createVenueSchema.safeParse({ ...input, ...patch }).success, false);
  assert.equal(DEFAULT_30M_SCHEDULE.days[0].openTime, "00:00");
  assert.equal(DEFAULT_30M_SCHEDULE.days[0].closeTime, "24:00");
  assert.equal(courtScheduleSchema.safeParse(DEFAULT_30M_SCHEDULE).success, true);
});

test("venue and child courts are created in one transaction and invalid sports cause no writes", async () => {
  let transactions = 0;
  const writes = [];
  const tx = {
    select: () => ({ from: () => ({ where: () => ({ limit: async () =>
      [{ id: 1, code: "BADMINTON", name: "Cầu lông" }] }) }) }),
    insert: (table) => ({ values: (values) => {
      writes.push({ table, values }); return { returning: async () => [{ id, ...values }] };
    } }),
  };
  const db = { transaction: (run) => { transactions++; return run(tx); } };
  const input = { name: "Venue", address: "Street", areaName: "Center", city: "Da Nang",
    latitude: 16.05, longitude: 108.2, openTime: "08:00", closeTime: "22:00",
    courts: [{ sportId: 1, count: 3, matchFormats: ["1v1", "2v2"] }] };
  const venue = await createVenue(db, id, input);
  assert.equal(transactions, 1);
  assert.equal(venue.status, "ACTIVE");
  assert.equal(writes[0].table, venues);
  assert.equal(writes.filter((write) => write.table === courts).length, 3);
  assert.ok(writes.filter((write) => write.table === courts).every((write) => write.values.venueId === id));
  assert.ok(writes.some((write) => write.values.type === "VENUE_CREATED"));
  writes.length = 0;
  await assert.rejects(createVenue(db, id, { ...input, courts: [{ sportId: 1, count: 2, matchFormats: ["5v5"] }] }), { status: 400 });
  assert.equal(writes.length, 0);
});

test("venue hours use Vietnam local time, allow 24:00 boundaries and reject crossing days", () => {
  const check = (start, end, openTime = "08:00", closeTime = "22:00") =>
    isWithinVenueHours(new Date(start), new Date(end), { openTime, closeTime });
  assert.equal(check("2030-01-01T01:00:00Z", "2030-01-01T15:00:00Z"), true);
  assert.equal(check("2030-01-01T00:59:00Z", "2030-01-01T02:00:00Z"), false);
  assert.equal(check("2030-01-01T14:30:00Z", "2030-01-01T15:01:00Z"), false);
  assert.equal(check("2030-01-01T16:30:00Z", "2030-01-01T17:00:00Z", "00:00", "24:00"), true);
  assert.equal(check("2030-01-01T16:30:00Z", "2030-01-01T17:01:00Z", "00:00", "24:00"), false);
  assert.equal(check("2030-01-01T01:00:00Z", "2030-01-01T01:00:00Z"), false);
  assert.equal(check("invalid", "invalid"), false);
});

test("both direct bookings and team creation reject slots outside venue hours before writes", async () => {
  const slot = {
    id, courtId: id, venueId: id, startsAt: new Date("2099-01-01T06:00:00+07:00"),
    endsAt: new Date("2099-01-01T07:00:00+07:00"),
    courtStatus: "ACTIVE", venueStatus: "ACTIVE", lockedAt: null,
    openTime: "08:00", closeTime: "22:00", price: "100000",
    sportActive: true, sportCode: "BADMINTON",
  };
  const rows = [slot];
  const chain = {
    innerJoin: () => chain, where: () => chain, orderBy: () => chain,
    for: async () => [], then: (resolve, reject) => Promise.resolve(rows).then(resolve, reject),
  };
  let writes = 0;
  const tx = { execute: async () => {}, select: () => ({ from: () => chain }),
    insert: () => { writes++; throw new Error("Unexpected insert"); } };
  const db = { transaction: (run) => run(tx) };
  await assert.rejects(insertDirectBooking(db, id, id), { status: 409 });
  await assert.rejects(createRoom(db, id, { courtSlotId: id, minPlayers: 2, maxPlayers: 4 }), { status: 409 });
  assert.equal(writes, 0);
});

test("the shared application no longer registers guest booking creation", () => {
  assert.equal(app.routes.some((route) => route.method === "POST" && route.path === "/bookings/guest"), false);
});
