import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createAdaptorServer } from "@hono/node-server";
import { HTTPException } from "hono/http-exception";
import { PgDialect } from "drizzle-orm/pg-core";
import { app } from "../dist/app.js";
import worker from "../dist/worker.js";
import {
  publicSosQuerySchema,
  publicTeamIdSchema,
  publicTeamQuerySchema,
} from "../dist/modules/public/public-discovery/public-discovery.schema.js";
import {
  getPublicTeam,
  listPublicSos,
  listPublicTeams,
} from "../dist/modules/public/public-discovery/public-discovery.service.js";
import {
  publicSosStatement,
  publicTeamContributionsStatement,
  publicTeamDetailStatement,
  publicTeamMembersStatement,
  publicTeamsStatement,
} from "../dist/modules/public/public-discovery/public-discovery.repository.js";

const uuid = "11111111-1111-4111-8111-111111111111";
const now = new Date("2026-12-26T03:00:00.000Z");
const dialect = new PgDialect();
const queryOf = (statement) => dialect.sqlToQuery(statement);

const teamRow = {
  id: uuid, sportCode: "PICKLEBALL", sportName: "Pickleball", venueName: "Cụm sân Hải Châu",
  areaName: "Hải Châu", city: "Đà Nẵng", courtName: "Sân 1",
  startsAt: "2026-12-27T01:00:00.000Z", endsAt: "2026-12-27T03:00:00.000Z",
  cutoffAt: "2026-12-27T00:30:00.000Z", minPlayers: "4", maxPlayers: "8",
  activePlayers: "6", depositAmount: "90000", courtPrice: "720000",
  minLevel: "0.0", maxLevel: "10.0", status: "OPEN", hostName: "Minh Phạm",
};

test("public discovery schemas trim search and reject unknown or invalid values", () => {
  const accepted = publicTeamQuerySchema.parse({ search: "  Hải Châu  ", sport: "PICKLEBALL" });
  assert.equal(accepted.search, "Hải Châu");
  assert.equal(accepted.sport, "PICKLEBALL");
  for (const invalid of [
    { unexpected: "x" }, { search: "x".repeat(101) }, { sport: "TENNIS" },
  ]) assert.equal(publicTeamQuerySchema.safeParse(invalid).success, false, JSON.stringify(invalid));
  assert.equal(publicTeamIdSchema.safeParse(uuid).success, true);
  assert.equal(publicTeamIdSchema.safeParse("not-a-uuid").success, false);
  assert.equal(publicSosQuerySchema.parse({ sport: "FOOTBALL", radius: "5" }).radius, 5);
  for (const invalid of [
    { unexpected: "x" }, { radius: "3" }, { radius: "05" }, { sport: "TENNIS" }, { radius: 5 },
  ]) assert.equal(publicSosQuerySchema.safeParse(invalid).success, false, JSON.stringify(invalid));
});

test("public team SQL filters public open rooms and search fields, without private columns", () => {
  const { sql, params } = queryOf(publicTeamsStatement(
    { search: "100%_\\ hall", sport: "FOOTBALL" }, now,
  ));
  assert.match(sql, /WITH active AS/);
  assert.match(sql, /"match_participants"\."status" = 'PAID'/);
  assert.match(sql, /"match_participants"\."status" = 'HOLD' AND "match_participants"\."hold_expires_at" >/);
  assert.match(sql, /"match_rooms"\."status" = 'OPEN'/);
  assert.match(sql, /"match_rooms"\."cutoff_at" >/);
  assert.match(sql, /"match_rooms"\."hidden_at" IS NULL/);
  assert.match(sql, /"match_rooms"\."deposit_amount" IS NOT NULL/);
  assert.match(sql, /"match_rooms"\."court_price" IS NOT NULL/);
  assert.match(sql, /"venues"\."status" = 'ACTIVE'/);
  assert.match(sql, /"courts"\."status" = 'ACTIVE'/);
  assert.match(sql, /"sports"\."is_active" = true/);
  assert.match(sql, /"sports"\."code" IN \('BADMINTON', 'PICKLEBALL', 'FOOTBALL'\)/);
  assert.match(sql, /coalesce\(active\.active_players, 0\) < "match_rooms"\."max_players"/);
  assert.match(sql, /"sports"\."code" = \$\d+/);
  assert.match(sql, /position\(lower\(\$\d+\) in lower\("sports"\."name"\)\) > 0/);
  assert.match(sql, /position\(lower\(\$\d+\) in lower\("venues"\."name"\)\) > 0/);
  assert.match(sql, /position\(lower\(\$\d+\) in lower\("venues"\."area_name"\)\) > 0/);
  assert.match(sql, /position\(lower\(\$\d+\) in lower\("courts"\."name"\)\) > 0/);
  assert.match(sql, /ORDER BY "court_slots"\."starts_at", "match_rooms"\."id"[\s\S]+LIMIT 100/);
  assert.equal((sql.match(/LIMIT 100/g) ?? []).length, 1);
  assert.ok(params.includes("100%_\\ hall"));
  assert.ok(params.includes("FOOTBALL"));
  assert.ok(params.some((p) => p instanceof Date && p.toISOString() === now.toISOString()));
  assert.doesNotMatch(sql, /password_hash|owner_user_id|"users"\."email"|"users"\."phone"|guest_phone|order_code|checkout_url|qr_code/);
});

test("public team detail SQL limits the room id, adds aggregate collected amount and safe members", () => {
  const detail = queryOf(publicTeamDetailStatement(uuid, now));
  assert.match(detail.sql, /"match_rooms"\."id" = \$\d+/);
  assert.match(detail.sql, /AS "collectedAmount"/);
  assert.match(detail.sql, /"match_payments"\."kind" = 'DEPOSIT'/);
  assert.match(detail.sql, /"match_payments"\."status" = 'PAID'/);
  assert.match(detail.sql, /"match_rooms"\."hidden_at" IS NULL/);
  assert.ok(detail.params.includes(uuid));
  assert.doesNotMatch(detail.sql, /password_hash|"users"\."email"|"users"\."phone"|guest_phone|order_code|checkout_url|qr_code/);

  const members = queryOf(publicTeamMembersStatement(uuid, now));
  assert.match(members.sql, /DISTINCT ON \("match_participants"\."user_id"\)/);
  assert.match(members.sql, /"match_participants"\."status" = 'PAID'/);
  assert.match(members.sql, /"match_participants"\."hold_expires_at" >/);
  assert.match(members.sql, /"users"\."display_name" AS "displayName"/);
  assert.match(members.sql, /AS "isHost"/);
  assert.match(members.sql, /ORDER BY "isHost" DESC/);
  assert.ok(members.params.includes(uuid));

  const contributions = queryOf(publicTeamContributionsStatement(uuid));
  assert.match(contributions.sql, /"match_payments"\."kind" = 'DEPOSIT'/);
  assert.match(contributions.sql, /"match_payments"\."status" = 'PAID'/);
  assert.match(contributions.sql, /LIMIT 50/);
  assert.doesNotMatch(contributions.sql, /"match_payments"\."order_code"|"match_payments"\."checkout_url"|"match_payments"\."qr_code"/);
});

test("public SOS SQL returns only active open requests for visible open rooms", () => {
  const { sql, params } = queryOf(publicSosStatement({ sport: "BADMINTON", radius: 5 }, now));
  assert.match(sql, /FROM "urgent_player_requests"/);
  assert.match(sql, /"urgent_player_requests"\."status" = 'OPEN'/);
  assert.match(sql, /"match_rooms"\."status" = 'OPEN'/);
  assert.match(sql, /"match_rooms"\."hidden_at" IS NULL/);
  assert.match(sql, /"match_rooms"\."cutoff_at" >/);
  assert.match(sql, /coalesce\(active\.active_players, 0\) < "match_rooms"\."max_players"/);
  assert.match(sql, /"sports"\."code" = \$\d+/);
  assert.match(sql, /"urgent_player_requests"\."radius_km" <= \$\d+/);
  assert.match(sql, /ORDER BY "court_slots"\."starts_at", "urgent_player_requests"\."created_at"[\s\S]+LIMIT 100/);
  assert.ok(params.includes("BADMINTON"));
  assert.ok(params.includes(5));
  assert.doesNotMatch(sql, /password_hash|"users"\."email"|"users"\."phone"|guest_phone|order_code|checkout_url|qr_code/);
});

test("public repository and service map rows to public fields only", async () => {
  const listDb = { execute: async () => ({ rows: [teamRow] }) };
  const list = await listPublicTeams(listDb, {}, now);
  assert.deepEqual(list.teams[0], {
    id: uuid, sportCode: "PICKLEBALL", sportName: "Pickleball", venueName: "Cụm sân Hải Châu",
    areaName: "Hải Châu", city: "Đà Nẵng", courtName: "Sân 1",
    startsAt: "2026-12-27T01:00:00.000Z", endsAt: "2026-12-27T03:00:00.000Z",
    cutoffAt: "2026-12-27T00:30:00.000Z", minPlayers: 4, maxPlayers: 8, activePlayers: 6,
    depositAmount: 90000, courtPrice: 720000, minLevel: 0, maxLevel: 10,
    status: "OPEN", hostName: "Minh Phạm",
  });
  assert.deepEqual(Object.keys(list.teams[0]).sort(), [
    "activePlayers", "areaName", "city", "courtName", "courtPrice", "cutoffAt", "depositAmount",
    "endsAt", "hostName", "id", "maxLevel", "maxPlayers", "minLevel", "minPlayers", "sportCode",
    "sportName", "startsAt", "status", "venueName",
  ]);

  const detailResults = [
    { rows: [{ ...teamRow, collectedAmount: "360000" }] },
    { rows: [{ displayName: "Minh Phạm", status: "PAID", isHost: true }] },
    { rows: [{ displayName: "Nguyễn Văn An", amount: "90000", paidAt: "2026-12-26T02:00:00.000Z" }] },
  ];
  let call = 0;
  const detailDb = { execute: async () => detailResults[call++] };
  const { team } = await getPublicTeam(detailDb, uuid, now);
  assert.equal(team.collectedAmount, 360000);
  assert.deepEqual(team.members, [{ displayName: "Minh Phạm", status: "PAID", isHost: true }]);
  assert.deepEqual(team.contributions, [{
    displayName: "Nguyễn Văn An", amount: 90000, paidAt: "2026-12-26T02:00:00.000Z",
  }]);

  await assert.rejects(
    getPublicTeam({ execute: async () => ({ rows: [] }) }, uuid, now),
    (error) => error instanceof HTTPException && error.status === 404,
  );

  const sosRow = {
    id: "22222222-2222-4222-8222-222222222222", matchRoomId: uuid, neededPlayers: "2",
    radiusKm: "5", createdAt: "2026-12-26T02:30:00.000Z", sportCode: "BADMINTON",
    sportName: "Cầu lông", venueName: "Sân Cầu lông Tiên Sơn", areaName: "Hải Châu",
    city: "Đà Nẵng", courtName: "Sân 2", startsAt: "2026-12-26T11:00:00.000Z",
    endsAt: "2026-12-26T13:00:00.000Z", cutoffAt: "2026-12-26T10:30:00.000Z",
    minPlayers: "4", maxPlayers: "4", activePlayers: "3", depositAmount: "90000",
    courtPrice: "360000", minLevel: "0.0", maxLevel: "10.0", hostName: "Thu Hà",
  };
  const sos = await listPublicSos({ execute: async () => ({ rows: [sosRow] }) }, {}, now);
  assert.equal(sos.requests[0].matchRoomId, uuid);
  assert.equal(sos.requests[0].neededPlayers, 2);
  assert.equal(sos.requests[0].radiusKm, 5);
  assert.equal(sos.requests[0].activePlayers, 3);
  assert.equal(sos.requests[0].maxPlayers, 4);
  assert.equal(sos.requests[0].startDate, undefined);
  assert.equal("email" in sos.requests[0], false);
  assert.equal("phone" in sos.requests[0], false);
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

test("invalid public discovery requests return 400 before database access in Node and Worker", async () => {
  const invalidPaths = [
    ["/public/teams?unknown=x", "Invalid query"],
    ["/public/teams?sport=TENNIS", "Invalid query"],
    ["/public/teams?search=x&search=y", "Invalid query"],
    ["/public/teams?search=" + "x".repeat(101), "Invalid query"],
    ["/public/teams/not-a-uuid", "Invalid id"],
    [`/public/teams/${uuid}?x=1`, "Invalid query"],
    ["/public/sos?unknown=x", "Invalid query"],
    ["/public/sos?radius=3", "Invalid query"],
    ["/public/sos?sport=TENNIS", "Invalid query"],
    ["/public/sos?radius=2&radius=5", "Invalid query"],
  ];
  for (const [path, message] of invalidPaths) {
    const node = await fetch(`${baseUrl}${path}`);
    const edge = await worker.fetch(new Request(`https://sportsync.test${path}`), {});
    for (const response of [node, edge]) {
      assert.equal(response.status, 400, path);
      assert.deepEqual(await response.json(), { error: message }, path);
    }
  }
});

test("public discovery needs no session; valid input without DB yields 503 in Node and Worker", async () => {
  const validPaths = [
    "/public/teams?search=%20court%20",
    `/public/teams/${uuid}`,
    "/public/sos?sport=FOOTBALL&radius=5",
  ];
  for (const path of validPaths) {
    const node = await fetch(`${baseUrl}${path}`);
    const edge = await worker.fetch(new Request(`https://sportsync.test${path}`), {});
    for (const response of [node, edge]) {
      assert.equal(response.status, 503, path);
      assert.deepEqual(await response.json(), { error: "Database not configured" }, path);
    }
  }
});

test("public team SQL statement accepts undefined search and sport without extra filters", () => {
  const { sql } = queryOf(publicTeamsStatement({}, now));
  assert.doesNotMatch(sql, /position\(lower/);
  assert.doesNotMatch(sql, /"sports"\."code" = \$\d+/);
  assert.equal((sql.match(/LIMIT 100/g) ?? []).length, 1);
});
