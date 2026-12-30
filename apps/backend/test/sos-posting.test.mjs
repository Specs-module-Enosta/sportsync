import assert from "node:assert/strict";
import { test } from "node:test";
import { PgDialect } from "drizzle-orm/pg-core";
import {
  matchParticipants, matchRooms, platformSettings, urgentPlayerRequests, walletTransactions, wallets,
} from "../dist/db/schema/index.js";
import { createSosRequest } from "../dist/modules/player/player/player.repository.js";
import { getSos } from "../dist/modules/player/player/player.service.js";

const hostId = "11111111-1111-4111-8111-111111111111";
const roomId = "22222222-2222-4222-8222-222222222222";
const dialect = new PgDialect();

function fakeDb(options = {}) {
  const state = { balance: options.balance ?? 20_000, requests: [], ledger: [] };
  const locks = [];
  const db = {
    state, locks,
    async transaction(callback) {
      const draft = {
        balance: state.balance,
        requests: [...state.requests],
        ledger: [...state.ledger],
      };
      const tx = {
        async execute(statement) {
          locks.push(dialect.sqlToQuery(statement).sql);
        },
        select(projection) {
          let table;
          const query = {
            from(value) { table = value; return this; },
            innerJoin() { return this; },
            where() { return this; },
            then(resolve, reject) {
              let result = [];
              if (table === matchRooms && projection.hostUserId) {
                result = [{
                  id: roomId, hostUserId: options.hostId ?? hostId,
                  status: options.status ?? "OPEN",
                  cutoffAt: new Date(Date.now() + 60 * 60_000),
                  startsAt: new Date(Date.now() + 90 * 60_000),
                }];
              } else if (table === matchRooms) {
                result = [{ maxPlayers: options.maxPlayers ?? 4 }];
              } else if (table === urgentPlayerRequests) {
                result = draft.requests.filter((item) => item.status === "OPEN");
              } else if (table === matchParticipants) {
                result = [{ count: options.activePlayers ?? 2 }];
              } else if (table === wallets) {
                result = [{
                  id: "33333333-3333-4333-8333-333333333333",
                  userId: hostId, status: "ACTIVE", balance: String(draft.balance),
                }];
              } else if (table === platformSettings) {
                result = [{
                  systemName: "SportSync", supportEmail: "", supportPhone: "",
                  maintenanceActive: false, maintenanceStartAt: null, maintenanceEndAt: null,
                  maintenanceMessage: "", paymentTimeoutMinutes: null, withdrawalCutoffHours: null,
                  bookingCancelCutoffHours: null, cancellationPolicy: "",
                  sosPostingFee: options.fee ?? 10_000,
                }];
              }
              return Promise.resolve(result).then(resolve, reject);
            },
          };
          return query;
        },
        update(table) {
          return {
            set() {
              return { async where() {
                if (table === wallets) draft.balance -= options.fee ?? 10_000;
              } };
            },
          };
        },
        insert(table) {
          return {
            values(value) {
              if (table === walletTransactions) {
                draft.ledger.push(value);
                return Promise.resolve();
              }
              if (table !== urgentPlayerRequests) throw new Error("Unexpected insert");
              return { async returning() {
                if (options.failInsert) throw new Error("Insert failed");
                const created = {
                  id: "44444444-4444-4444-8444-444444444444", ...value,
                  status: "OPEN", createdAt: new Date(),
                };
                draft.requests.push(created);
                return [created];
              } };
            },
          };
        },
      };
      const result = await callback(tx);
      Object.assign(state, draft);
      return result;
    },
  };
  return db;
}

const input = { matchRoomId: roomId, neededPlayers: 1, radiusKm: 5, expectedFee: 10_000 };

test("SOS fee is charged exactly once after captain checks, with a wallet ledger entry", async () => {
  const db = fakeDb();
  const result = await createSosRequest(db, hostId, input);
  assert.equal(result.created.status, "OPEN");
  assert.equal(result.feeCharged, 10_000);
  assert.equal(db.state.balance, 10_000);
  assert.equal(db.state.requests.length, 1);
  assert.equal(db.state.ledger.length, 1);
  assert.equal(db.state.ledger[0].transactionType, "SOS_POST_FEE");
  assert.equal(db.state.ledger[0].amount, "10000");
  assert.match(db.locks[0], /SELECT id FROM match_rooms WHERE id = \$1 FOR UPDATE/);
  await assert.rejects(createSosRequest(db, hostId, input), (error) => error.status === 409);
  assert.equal(db.state.balance, 10_000);
  assert.equal(db.state.ledger.length, 1);
  db.state.requests[0].status = "CLOSED";
  await createSosRequest(db, hostId, input);
  assert.equal(db.state.balance, 0);
  assert.equal(db.state.ledger.length, 2);
});

test("SOS posts reject foreign, ineligible, full or underfunded teams without a charge", async () => {
  for (const [db, actor, needed] of [
    [fakeDb(), "55555555-5555-4555-8555-555555555555", 1],
    [fakeDb({ status: "DRAFT" }), hostId, 1],
    [fakeDb({ activePlayers: 4 }), hostId, 1],
    [fakeDb({ activePlayers: 3 }), hostId, 2],
    [fakeDb({ balance: 9_999 }), hostId, 1],
  ]) {
    const before = db.state.balance;
    await assert.rejects(createSosRequest(db, actor, { ...input, neededPlayers: needed }),
      (error) => error.status === 403 || error.status === 409);
    assert.equal(db.state.balance, before);
    assert.equal(db.state.ledger.length, 0);
    assert.equal(db.state.requests.length, 0);
  }
});

test("a changed applied fee rejects the stale confirmation without a charge", async () => {
  const db = fakeDb({ fee: 15_000 });
  await assert.rejects(createSosRequest(db, hostId, input),
    (error) => error.status === 409 && error.message === "SOS posting fee has changed");
  assert.equal(db.state.balance, 20_000);
  assert.equal(db.state.ledger.length, 0);
  assert.equal(db.state.requests.length, 0);
});

test("failed SOS insert rolls back the fee and leaves the wallet unchanged", async () => {
  const db = fakeDb({ failInsert: true });
  await assert.rejects(createSosRequest(db, hostId, input), /Insert failed/);
  assert.equal(db.state.balance, 20_000);
  assert.equal(db.state.ledger.length, 0);
  assert.equal(db.state.requests.length, 0);
});

test("admin-configured SOS fee is charged at the applied rate; zero makes posting free", async () => {
  const custom = fakeDb({ fee: 15_000 });
  const result = await createSosRequest(custom, hostId, { ...input, expectedFee: 15_000 });
  assert.equal(result.feeCharged, 15_000);
  assert.equal(custom.state.balance, 5_000);
  assert.equal(custom.state.ledger[0].amount, "15000");

  const free = fakeDb({ fee: 0, balance: 0 });
  assert.equal((await createSosRequest(free, hostId, { ...input, expectedFee: 0 })).feeCharged, 0);
  assert.equal(free.state.balance, 0);
  assert.equal(free.state.ledger.length, 0);
});

test("captain SOS listing reports the server-side fee", async () => {
  const db = { select: () => {
    const query = {
      from() { return this; },
      innerJoin() { return this; },
      where() { return this; },
      orderBy() { return this; },
      limit() { return Promise.resolve([]); },
      then(resolve, reject) { return Promise.resolve([]).then(resolve, reject); },
    };
    return query;
  } };
  assert.deepEqual(await getSos(db, { id: hostId, role: "PLAYER" }),
    { requests: [], postingFee: 10_000 });
});
