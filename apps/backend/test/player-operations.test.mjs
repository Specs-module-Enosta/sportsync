import assert from "node:assert/strict";
import { test } from "node:test";
import { HTTPException } from "hono/http-exception";
import worker from "../dist/worker.js";
import {
  playerCheckinSchema, playerSkillLevelSchema, playerSosCreateSchema, playerSportCodeSchema,
  playerTeamsQuerySchema,
} from "../dist/modules/player/player/player.schema.js";
import * as repository from "../dist/modules/player/player/player.repository.js";
import * as service from "../dist/modules/player/player/player.service.js";

const uuid = "11111111-1111-4111-8111-111111111111";
const secret = "s".repeat(32);
const player = { id: uuid, role: "PLAYER" };

test("player schemas validate strict payloads", () => {
  assert.equal(playerSkillLevelSchema.safeParse({ level: 1 }).success, true);
  assert.equal(playerSkillLevelSchema.safeParse({ level: 4 }).success, true);
  assert.equal(playerSkillLevelSchema.safeParse({ level: 0 }).success, false);
  assert.equal(playerSkillLevelSchema.safeParse({ level: 5 }).success, false);
  assert.equal(playerSkillLevelSchema.safeParse({ level: 2.5 }).success, false);
  assert.equal(playerSkillLevelSchema.safeParse({ level: 2, skillLevel: 9 }).success, false);
  assert.equal(playerSportCodeSchema.safeParse("PICKLEBALL").success, true);
  assert.equal(playerSportCodeSchema.safeParse("pickleball").success, false);
  assert.equal(playerCheckinSchema.safeParse({ token: "short" }).success, false);
  assert.equal(playerCheckinSchema.safeParse({ token: "v1.123.abcdef", extra: true }).success, false);
  assert.equal(playerSosCreateSchema.safeParse({
    matchRoomId: uuid, neededPlayers: 1, radiusKm: 5, expectedFee: 10_000,
  }).success, true);
  assert.equal(playerSosCreateSchema.safeParse({
    matchRoomId: uuid, neededPlayers: 1, radiusKm: 3, expectedFee: 10_000,
  }).success, false);
  assert.equal(playerSosCreateSchema.safeParse({
    matchRoomId: uuid, neededPlayers: 0, radiusKm: 2, expectedFee: 10_000,
  }).success, false);
  assert.equal(playerSosCreateSchema.safeParse({
    matchRoomId: uuid, neededPlayers: 1, radiusKm: 5,
  }).success, false);
  assert.equal(playerTeamsQuerySchema.parse({}).scope, "all");
  assert.equal(playerTeamsQuerySchema.safeParse({ scope: "past" }).success, false);
});

test("player team details load independent database reads concurrently", async () => {
  const roomId = "22222222-2222-4222-8222-222222222222";
  const otherUserId = "33333333-3333-4333-8333-333333333333";
  const now = new Date();
  const rooms = [{
    id: roomId,
    hostUserId: uuid,
    hostName: "Host",
    status: "OPEN",
    cutoffAt: new Date(now.getTime() + 60_000),
    minPlayers: 2,
    maxPlayers: 4,
    depositAmount: 100,
    courtPrice: 500,
    cancelReason: null,
    startsAt: new Date(now.getTime() - 60_000),
    endsAt: new Date(now.getTime() + 60_000),
    venueId: "44444444-4444-4444-8444-444444444444",
    venueName: "Court",
    areaName: "District",
    city: "City",
    courtName: "Court 1",
    sportCode: "BADMINTON",
    sportName: "Badminton",
  }];
  const results = [
    [{ id: "participant-1", matchRoomId: roomId, userId: uuid, status: "PAID", joinedAt: now }],
    rooms,
    [],
    [
      { matchRoomId: roomId, userId: uuid, status: "PAID", holdExpiresAt: null },
      { matchRoomId: roomId, userId: otherUserId, status: "PAID", holdExpiresAt: null },
    ],
    [],
    [],
    [],
    [],
    [],
  ];
  let queryCount = 0;
  const fakeDb = {
    select() {
      const query = {
        from() { return this; },
        innerJoin() { return this; },
        leftJoin() { return this; },
        where() { return this; },
        groupBy() { return this; },
        orderBy() { return this; },
        then(resolve, reject) {
          const index = queryCount++;
          const result = results[index];
          const response = Promise.resolve(result);
          return response.then(resolve, reject);
        },
      };
      return query;
    },
  };

  const teamsPromise = repository.listTeams(fakeDb, uuid);
  await new Promise((resolve) => setImmediate(resolve));
  const concurrentlyStarted = queryCount;

  const [team] = await teamsPromise;
  assert.equal(concurrentlyStarted, 8);
  assert.equal(team.activePlayers, 2);
  assert.equal(team.participantStatus, "HOST");
  assert.equal(team.needsReview, true);
  assert.equal(team.refundTotal, 0);
  assert.equal(team.pendingRefundCount, 0);
});

test("check-in tokens are bound to the match, expiry and secret", async () => {
  const now = new Date("2026-12-26T10:00:00.000Z");
  const expiresAt = new Date(now.getTime() + 15 * 60 * 1000);
  const token = await service.signCheckinToken(secret, uuid, expiresAt);
  assert.match(token, /^v1\.\d+\.[0-9a-f]{64}$/);
  assert.equal(await service.verifyCheckinToken(secret, uuid, token, now), true);
  assert.equal(await service.verifyCheckinToken(secret, "22222222-2222-4222-8222-222222222222", token, now), false);
  assert.equal(await service.verifyCheckinToken("x".repeat(32), uuid, token, now), false);
  assert.equal(await service.verifyCheckinToken(secret, uuid, token, new Date(expiresAt.getTime() + 1000)), false);
  const tampered = `${token.slice(0, -1)}${token.endsWith("0") ? "1" : "0"}`;
  assert.equal(await service.verifyCheckinToken(secret, uuid, tampered, now), false);
  assert.equal(await service.verifyCheckinToken(secret, uuid, "v1.bad.token", now), false);
  const future = new Date("2099-01-01T00:00:00.000Z");
  const futureToken = await service.signCheckinToken(secret, uuid, future);
  assert.equal(await service.verifyCheckinToken(secret, uuid, futureToken, now), true);
});

test("player operations are limited to PLAYER accounts before touching the database", async () => {
  const fakeDb = new Proxy({}, { get() { throw new Error("Database must not be touched"); } });
  for (const role of ["ADMIN", "VENUE_OWNER", "GUEST"]) {
    const actor = { id: uuid, role };
    await assert.rejects(() => service.getOverview(fakeDb, actor), (error) => error.status === 403);
    await assert.rejects(() => service.getTeams(fakeDb, actor, "all"), (error) => error.status === 403);
    await assert.rejects(() => service.getHistory(fakeDb, actor), (error) => error.status === 403);
    await assert.rejects(() => service.getTeam(fakeDb, actor, uuid), (error) => error.status === 403);
    await assert.rejects(() => service.getSkills(fakeDb, actor), (error) => error.status === 403);
    await assert.rejects(() => service.updateSkill(fakeDb, actor, "PICKLEBALL", 2), (error) => error.status === 403);
    await assert.rejects(() => service.getBookings(fakeDb, actor), (error) => error.status === 403);
    await assert.rejects(() => service.getSos(fakeDb, actor), (error) => error.status === 403);
    await assert.rejects(() => service.createSos(fakeDb, actor, {
      matchRoomId: uuid, neededPlayers: 1, radiusKm: 5, expectedFee: 10_000,
    }), (error) => error.status === 403);
    await assert.rejects(() => service.closeSos(fakeDb, actor, uuid), (error) => error.status === 403);
  }
  await assert.rejects(() => service.getOverview(fakeDb, player), (error) => {
    assert.ok(error instanceof Error);
    return true;
  });
});

test("check-in requires a configured secret before touching the database", async () => {
  const fakeDb = new Proxy({}, { get() { throw new Error("Database must not be touched"); } });
  await assert.rejects(
    () => service.createCheckinToken({}, fakeDb, player, uuid),
    (error) => error instanceof HTTPException && error.status === 503,
  );
  await assert.rejects(
    () => service.checkIn({}, fakeDb, player, uuid, "v1.1." + "0".repeat(64)),
    (error) => error instanceof HTTPException && error.status === 503,
  );
});

test("player routes require authentication on the real shared app", async () => {
  for (const [method, path] of [
    ["GET", "/players/overview"],
    ["GET", "/players/teams"],
    ["GET", `/players/teams/${uuid}`],
    ["GET", "/players/history"],
    ["GET", "/players/skills"],
    ["GET", "/players/bookings"],
    ["GET", "/players/sos"],
    ["POST", "/players/sos"],
    ["POST", `/players/teams/${uuid}/checkin`],
    ["GET", `/players/teams/${uuid}/checkin-token`],
  ]) {
    const init = { method, ...(method === "POST" ? { body: "{}", headers: { "Content-Type": "application/json" } } : {}) };
    const unauthorized = await worker.fetch(
      new Request(`https://sportsync.test${path}`, init), { AUTH_SECRET: secret });
    assert.equal(unauthorized.status, 401, `${method} ${path}`);
    const notConfigured = await worker.fetch(new Request(`https://sportsync.test${path}`, init), {});
    assert.equal(notConfigured.status, 503, `${method} ${path}`);
  }
});
