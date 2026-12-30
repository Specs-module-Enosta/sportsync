import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createAdaptorServer } from "@hono/node-server";
import { app } from "../dist/app.js";
import worker from "../dist/worker.js";
import { createPaymentLink, getPaymentRequest, verifyWebhook } from "../dist/modules/player/matches/payos.js";
import { cutoffDecision } from "../dist/modules/player/matches/matches.policy.js";
import { PgDialect } from "drizzle-orm/pg-core";
import { createMatchSchema, openMatchesQuerySchema } from "../dist/modules/player/matches/matches.schema.js";
import { listMatches } from "../dist/modules/player/matches/matches.controller.js";
import { openRooms, payWithWallet, processDueRooms } from "../dist/modules/player/matches/matches.repository.js";
import { verifyPassword } from "../dist/modules/system/auth/auth.password.js";
import { createTopupSchema } from "../dist/modules/player/wallets/wallets.schema.js";
import { walletPaymentSchema } from "../dist/modules/player/matches/matches.schema.js";
import { HTTPException } from "hono/http-exception";
import {
  matchParticipants, matchPayments, matchRefunds, matchRooms, walletTransactions, wallets,
} from "../dist/db/schema/index.js";
import {
  evaluateTopupPayment, TOPUP_LINK_TTL_MS, TOPUP_MAX_AMOUNT, TOPUP_MIN_AMOUNT, topupDescription,
} from "../dist/modules/player/wallets/wallets.policy.js";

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

for (const path of ["/matches", "/matches/00000000-0000-0000-0000-000000000000",
  "/matches/00000000-0000-0000-0000-000000000000/refunds",
  "/matches/00000000-0000-0000-0000-000000000000/payments/wallet", "/admin/sports/FOOTBALL",
  "/wallets/me", "/wallets/topups", "/wallets/topups/00000000-0000-0000-0000-000000000000",
  "/wallets/topups/00000000-0000-0000-0000-000000000000/link"]) {
  test(`protected ${path} requires authentication in Node and Worker`, async () => {
    const method = path === "/matches" || path === "/wallets/topups" || path.endsWith("/link") ||
      path.endsWith("/payments/wallet") ? "POST" :
      path.startsWith("/admin") ? "PATCH" : "GET";
    const node = await fetch(baseUrl + path, { method });
    const edge = await worker.fetch(new Request(`https://sportsync.test${path}`, { method }), {
      AUTH_SECRET: "a".repeat(32),
    });
    assert.equal(node.status, 503);
    assert.equal(edge.status, 401);
  });
}

test("open match query accepts only known sport and valid calendar date", () => {
  assert.deepEqual(openMatchesQuerySchema.parse({ sport: "BADMINTON", date: "2028-02-29" }),
    { sport: "BADMINTON", date: "2028-02-29" });
  assert.equal(openMatchesQuerySchema.safeParse({}).success, true);
  assert.equal(openMatchesQuerySchema.safeParse({ sport: "PICKLEBALL" }).success, true);
  for (const invalid of [
    { sport: "TENNIS" }, { date: "2026-02-29" }, { date: "2026-13-01" }, { date: "2026-1-1" },
    { date: "" }, { sunday: "2026-12-27" }, { sport: "BADMINTON", date: "today" },
  ]) assert.equal(openMatchesQuerySchema.safeParse(invalid).success, false, JSON.stringify(invalid));
});

test("open match list rejects unknown, duplicate or invalid query values before database access", async () => {
  const context = (url) => ({ req: { url }, json: (body, status) => ({ body, status }) });
  for (const query of ["?unknown=x", "?sport=TENNIS", "?date=2026-02-30", "?date=2026-12-27&date=2026-12-28",
    "?sport=FOOTBALL&sport=BADMINTON", "?date=2026-1-1"]) {
    const response = await listMatches(context(`https://sportsync.test/matches${query}`));
    assert.equal(response.status, 400, query);
    assert.deepEqual(response.body, { error: "Invalid query" });
  }
});

test("open match discovery filters by sport code and Vietnam day range only when requested", async () => {
  const mock = () => {
    const state = {};
    const chain = {
      innerJoin: () => chain,
      where: (where) => { state.predicate = where; return chain; },
      orderBy: () => chain,
      limit: async () => [],
    };
    const db = { select: (fields) => { state.selection = fields; return { from: () => chain }; } };
    return { state, db };
  };
  const unfiltered = mock();
  assert.deepEqual(await openRooms(unfiltered.db, new Date("2026-12-27T03:00:00.000Z")), { matches: [] });
  const plain = new PgDialect().sqlToQuery(unfiltered.state.predicate);
  assert.doesNotMatch(plain.sql, /"sports"\."code" =/);
  assert.doesNotMatch(plain.sql, /"match_rooms"\."starts_at"/);
  for (const field of ["sportCode", "sportName", "teamName", "locationName", "locationAddress",
    "playType", "level", "minPlayers", "maxPlayers", "filledPlayers"]) {
    assert.ok(field in unfiltered.state.selection, field);
  }

  const filtered = mock();
  const start = new Date("2026-12-27T17:00:00.000Z");
  const end = new Date("2026-12-28T17:00:00.000Z");
  await openRooms(filtered.db, new Date("2026-12-27T03:00:00.000Z"), {
    sport: "BADMINTON", start, end,
  });
  const query = new PgDialect().sqlToQuery(filtered.state.predicate);
  assert.match(query.sql, /"sports"\."code" =/);
  assert.match(query.sql, /"match_rooms"\."starts_at" >=/);
  assert.match(query.sql, /"match_rooms"\."starts_at" </);
  assert.ok(query.params.includes("BADMINTON"));
  assert.ok(query.params.includes(start.toISOString()));
  assert.ok(query.params.includes(end.toISOString()));
});

test("room cron selects only rooms with an expired hold or actionable deadline/reminder", async () => {
  let query;
  const result = await processDueRooms({
    execute: async (statement) => {
      query = new PgDialect().sqlToQuery(statement);
      return { rows: [] };
    },
  });

  assert.deepEqual(result, { processed: 0, failed: 0 });
  assert.match(query.sql, /r\.status IN \('DRAFT', 'OPEN', 'PENDING_SETTLEMENT'\)/);
  assert.match(query.sql, /r\.deposit_amount <> 0/);
  assert.match(query.sql, /p\.hold_expires_at <= .*timestamptz/);
  assert.match(query.sql, /r\.cutoff_at <= .*timestamptz/);
  assert.match(query.sql, /b\.status = 'PENDING_APPROVAL'/);
  assert.match(query.sql, /r\.settlement_deadline <= .*timestamptz/);
});

test("webhook rejects malformed and forged payload in both runtimes", async () => {
  const path = "/payments/payos/webhook";
  const body = JSON.stringify({ code: "00", success: true, data: {
    orderCode: 123, amount: 20000, currency: "VND", paymentLinkId: "abc", reference: "ref", code: "00",
  }, signature: "0".repeat(64) });
  const node = await fetch(baseUrl + path, {
    method: "POST", headers: { "Content-Type": "application/json" }, body,
  });
  const edge = await worker.fetch(new Request(`https://sportsync.test${path}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body,
  }), { PAYOS_CHECKSUM_KEY: "test-checksum" });
  assert.equal(node.status, 503);
  assert.equal(edge.status, 401);
  const malformed = await worker.fetch(new Request(`https://sportsync.test${path}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: "{",
  }), {});
  assert.equal(malformed.status, 400);
});

test("PayOS signature verification rejects modifications", async () => {
  const data = { amount: 20000, orderCode: 123, currency: "VND" };
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode("secret"),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signed = await crypto.subtle.sign("HMAC", key,
    new TextEncoder().encode("amount=20000&currency=VND&orderCode=123"));
  const signature = Buffer.from(signed).toString("hex");
  assert.equal(await verifyWebhook("secret", data, signature), true);
  assert.equal(await verifyWebhook("secret", { ...data, amount: 30000 }, signature), false);
});

test("signed PayOS registration sample is acknowledged but never credited", async () => {
  const data = { amount: 3000, code: "00", currency: "VND",
    orderCode: 123, paymentLinkId: "sample", reference: "TF230204212323" };
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode("sandbox-key"),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const serialized = Object.keys(data).sort().map((field) => `${field}=${data[field]}`).join("&");
  const signature = Buffer.from(await crypto.subtle.sign("HMAC", key,
    new TextEncoder().encode(serialized))).toString("hex");
  const request = () => new Request("https://sportsync.test/payments/payos/webhook", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code: "00", success: true, data, signature }),
  });
  const env = { PAYOS_CHECKSUM_KEY: "sandbox-key" };
  for (const response of [await app.fetch(request(), env), await worker.fetch(request(), env)]) {
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { received: true, test: true });
  }
});

test("PayOS link generation signs amount and URLs and validates provider response", async () => {
  let received;
  const mock = createAdaptorServer({ fetch: async (request) => {
    received = await request.json();
    return Response.json({ code: "00", data: {
      orderCode: received.orderCode, amount: received.amount,
      checkoutUrl: "https://pay.payos.vn/web/test", qrCode: "000201...",
    } });
  } });
  await new Promise((resolve) => mock.listen(0, "127.0.0.1", resolve));
  try {
    const config = { clientId: "test", apiKey: "test", checksumKey: "secret",
      apiUrl: `http://localhost:${mock.address().port}`,
      returnUrl: "https://example.test/return", cancelUrl: "https://example.test/cancel" };
    const link = await createPaymentLink(config, 987, 20000, new Date(Date.now() + 60_000));
    assert.equal(link.checkoutUrl, "https://pay.payos.vn/web/test");
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode("secret"),
      { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const signed = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(
      "amount=20000&cancelUrl=https://example.test/cancel&description=SS987&orderCode=987&returnUrl=https://example.test/return"));
    assert.equal(received.signature, Buffer.from(signed).toString("hex"));
  } finally {
    await new Promise((resolve) => mock.close(resolve));
  }
});

test("PayOS payment lookup authenticates and returns only confirmed PAID details", async () => {
  let seen = null;
  const mock = createAdaptorServer({ fetch: async (request) => {
    seen = { method: request.method, path: new URL(request.url).pathname,
      clientId: request.headers.get("x-client-id"), apiKey: request.headers.get("x-api-key") };
    return Response.json({ code: "00", data: {
      id: "plink-123", orderCode: 987, amount: 100000, amountPaid: 100000, status: "PAID",
      transactions: [{ reference: "FT123", amount: 100000 }],
    } });
  } });
  await new Promise((resolve) => mock.listen(0, "127.0.0.1", resolve));
  try {
    const config = { clientId: "test-client", apiKey: "test-key", checksumKey: "secret",
      apiUrl: `http://localhost:${mock.address().port}`,
      returnUrl: "https://example.test/return", cancelUrl: "https://example.test/cancel" };
    const result = await getPaymentRequest(config, 987);
    assert.deepEqual(result, { paid: true, status: "PAID", orderCode: 987, amount: 100000,
      amountPaid: 100000, paymentLinkId: "plink-123", reference: "FT123" });
    assert.deepEqual(seen, { method: "GET", path: "/v2/payment-requests/987",
      clientId: "test-client", apiKey: "test-key" });
  } finally {
    await new Promise((resolve) => mock.close(resolve));
  }
});

test("PayOS payment lookup never fabricates payment for pending or malformed responses", async () => {
  let payload = { id: "plink-123", orderCode: 987, amount: 100000, amountPaid: 0,
    status: "PENDING", transactions: [] };
  const mock = createAdaptorServer({ fetch: async () => Response.json({ code: "00", data: payload }) });
  await new Promise((resolve) => mock.listen(0, "127.0.0.1", resolve));
  try {
    const config = { clientId: "test", apiKey: "test", checksumKey: "secret",
      apiUrl: `http://localhost:${mock.address().port}`,
      returnUrl: "https://example.test/return", cancelUrl: "https://example.test/cancel" };
    assert.deepEqual(await getPaymentRequest(config, 987),
      { paid: false, status: "PENDING", orderCode: 987 });
    payload = { id: "plink-123", orderCode: 987, amount: 100000, amountPaid: 50000,
      status: "PAID", transactions: [{ reference: "FT123", amount: 50000 }] };
    const partial = await getPaymentRequest(config, 987);
    assert.equal(partial.paid, true);
    assert.equal(partial.amountPaid, 50000);
    payload = { id: "plink-123", orderCode: 987, amount: 100000, status: "PAID", transactions: [] };
    await assert.rejects(() => getPaymentRequest(config, 987), /Payment provider returned invalid data/);
  } finally {
    await new Promise((resolve) => mock.close(resolve));
  }
});

test("cutoff requires venue approval, enough paid players and sufficient funds", () => {
  const baseline = { bookingStatus: "APPROVED", paidPlayers: 3, minPlayers: 3,
    confirmedFunds: 60000, courtPrice: 100000 };
  assert.equal(cutoffDecision({ ...baseline, bookingStatus: "PENDING_APPROVAL" }), "VENUE_NOT_APPROVED");
  assert.equal(cutoffDecision({ ...baseline, paidPlayers: 2 }), "NOT_ENOUGH_PAID_PLAYERS");
  assert.equal(cutoffDecision(baseline), "PENDING_SETTLEMENT");
  assert.equal(cutoffDecision({ ...baseline, confirmedFunds: 100000 }), "CONFIRMED");
  assert.throws(() => cutoffDecision({ ...baseline, confirmedFunds: 100001 }));
});

test("match creation schema accepts partner slots and validated manual locations", () => {
  const partner = { courtSlotId: "11111111-1111-4111-8111-111111111111", minPlayers: 2, maxPlayers: 10 };
  assert.equal(createMatchSchema.safeParse(partner).success, true);
  const manual = {
    locationType: "MANUAL", sportCode: "FOOTBALL", locationName: "Sân Tuyên Sơn",
    locationAddress: "Khu thể thao Tuyên Sơn", startsAt: "2026-12-26T11:00:00.000Z",
    endsAt: "2026-12-26T12:00:00.000Z", courtPrice: 200000, minPlayers: 2, maxPlayers: 10,
  };
  assert.equal(createMatchSchema.safeParse(manual).success, true);
  assert.equal(createMatchSchema.safeParse({ ...manual, endsAt: manual.startsAt }).success, false);
  assert.equal(createMatchSchema.safeParse({ ...manual, sportCode: "TENNIS" }).success, false);
  assert.equal(createMatchSchema.safeParse({ ...manual, courtPrice: 0 }).success, false);
  assert.equal(createMatchSchema.safeParse({ ...manual, minPlayers: 11, maxPlayers: 10 }).success, false);
  assert.equal(createMatchSchema.safeParse({ ...manual, extra: true }).success, false);
});

test("top-up amount schema enforces integer VND bounds within 10,000 to 10,000,000", () => {
  assert.equal(TOPUP_MIN_AMOUNT, 10_000);
  assert.equal(TOPUP_MAX_AMOUNT, 10_000_000);
  assert.equal(TOPUP_LINK_TTL_MS, 15 * 60_000);
  assert.equal(createTopupSchema.safeParse({ amount: 10_000 }).success, true);
  assert.equal(createTopupSchema.safeParse({ amount: 10_000_000 }).success, true);
  for (const payload of [
    { amount: 9_999 }, { amount: 10_000_001 }, { amount: 10_000.5 }, { amount: "10000" },
    { amount: 10_000, extra: true }, {},
  ]) {
    assert.equal(createTopupSchema.safeParse(payload).success, false);
  }
  assert.equal(topupDescription(10_123_456), "SS123456");
  assert.equal(topupDescription(987), "SS987");
});

test("top-up payment evaluation only credits matching pending or expired VND orders", () => {
  const topup = { amount: 100_000, status: "PENDING",
    checkoutUrl: "https://pay.payos.vn/web/plink-123" };
  const order = { orderCode: 987, amount: 100_000, currency: "VND",
    paymentLinkId: "plink-123", reference: "TF123" };
  assert.equal(evaluateTopupPayment({ topup, order }), "CREDIT");
  assert.equal(evaluateTopupPayment({ topup: { ...topup, status: "EXPIRED" }, order }), "CREDIT");
  assert.equal(evaluateTopupPayment({ topup: { ...topup, status: "PAID" }, order }), "NEEDS_RECONCILIATION");
  assert.equal(evaluateTopupPayment({ topup: { ...topup, status: "REFUNDED" }, order }), "NEEDS_RECONCILIATION");
  assert.equal(evaluateTopupPayment({ topup, order: { ...order, amount: 99_999 } }), "NEEDS_RECONCILIATION");
  assert.equal(evaluateTopupPayment({ topup, order: { ...order, amountPaid: 99_999 } }), "NEEDS_RECONCILIATION");
  assert.equal(evaluateTopupPayment({ topup, order: { ...order, amountPaid: 100_000 } }), "CREDIT");
  assert.equal(evaluateTopupPayment({ topup, order: { ...order, currency: "USD" } }), "NEEDS_RECONCILIATION");
  assert.equal(evaluateTopupPayment({ topup, order: { ...order, paymentLinkId: "other" } }), "NEEDS_RECONCILIATION");
  assert.equal(evaluateTopupPayment({ topup, order: { ...order, paymentLinkId: "" } }), "NEEDS_RECONCILIATION");
  assert.equal(evaluateTopupPayment({ topup, order: { ...order, reference: "" } }), "NEEDS_RECONCILIATION");
  assert.equal(evaluateTopupPayment({ topup: { ...topup, checkoutUrl: null }, order }), "NEEDS_RECONCILIATION");
  assert.equal(evaluateTopupPayment({ topup: { ...topup, status: "CANCELLED" }, order }), "NOT_PENDING");
});

test("wallet payment schema accepts only deposit or settlement", () => {
  assert.equal(walletPaymentSchema.safeParse({ kind: "DEPOSIT" }).success, true);
  assert.equal(walletPaymentSchema.safeParse({ kind: "SETTLEMENT" }).success, true);
  for (const payload of [{ kind: "TOPUP" }, { kind: "DEPOSIT", extra: true }, {}, null]) {
    assert.equal(walletPaymentSchema.safeParse(payload).success, false, JSON.stringify(payload));
  }
});

const walletActorId = "77777777-7777-4777-8777-777777777777";
const walletRoomId = "88888888-8888-4888-8888-888888888888";
const walletParticipantId = "99999999-9999-4999-8999-999999999999";
const walletPaymentId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const walletId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

function mockWalletPayDb({ room, payment, participant = null, wallet, paidPayments = [] }) {
  const state = { executed: [], updates: [], inserts: [] };
  const paid = { ...payment, status: "PAID", method: "WALLET" };
  const paymentQueue = payment.status === "PAID" ? [[payment]] :
    payment.kind === "SETTLEMENT" ? [[payment], paidPayments, [paid]] : [[payment], [paid]];
  const queues = new Map([
    [matchRooms, [[room]]],
    [matchPayments, paymentQueue],
    [matchParticipants, participant ? [[participant], [participant]] : [[{ userId: walletActorId }]]],
    [wallets, [[wallet]]],
  ]);
  const chain = (rows) => {
    const builder = {
      from: () => builder,
      where: () => builder,
      orderBy: () => builder,
      limit: () => Promise.resolve(rows),
      then: (resolve, reject) => Promise.resolve(rows).then(resolve, reject),
    };
    return builder;
  };
  const tx = {
    execute: async (statement) => { state.executed.push(statement); },
    select: () => ({ from: (table) => chain(queues.get(table)?.shift() ?? []) }),
    update: (table) => ({
      set: (values) => ({ where: async () => { state.updates.push({ table, values }); } }),
    }),
    insert: (table) => ({
      values: async (value) => { state.inserts.push({ table, value }); return [{ id: walletPaymentId }]; },
    }),
  };
  return { db: { transaction: (run) => run(tx) }, state };
}

function walletFixture(overrides = {}) {
  const future = new Date(Date.now() + 10 * 60_000);
  return {
    room: {
      id: walletRoomId, hostUserId: walletActorId, courtBookingId: null, status: "DRAFT",
      cutoffAt: future, courtPrice: 100_000, depositAmount: 20_000, settlementDeadline: null,
      minPlayers: 2, maxPlayers: 4,
    },
    participant: {
      id: walletParticipantId, matchRoomId: walletRoomId, userId: walletActorId,
      status: "HOLD", joinedAt: new Date(), holdExpiresAt: future,
    },
    payment: {
      id: walletPaymentId, matchRoomId: walletRoomId, userId: walletActorId,
      matchParticipantId: walletParticipantId, kind: "DEPOSIT", amount: 20_000,
      status: "PENDING", method: "PAYOS", checkoutUrl: null, qrCode: null, refundedAmount: 0,
    },
    wallet: { id: walletId, userId: walletActorId, walletType: "PERSONAL", balance: "50000.00", status: "ACTIVE" },
    paidPayments: [],
    ...overrides,
  };
}

test("wallet deposit payment debits the wallet once and confirms the seat", async () => {
  const fixture = walletFixture();
  const { db, state } = mockWalletPayDb(fixture);
  const result = await payWithWallet(db, walletRoomId, walletActorId, "DEPOSIT");
  assert.equal(result.payment.status, "PAID");
  assert.equal(result.payment.method, "WALLET");
  const dialect = new PgDialect();
  assert.ok(state.executed.some((statement) => /FROM wallets WHERE user_id =/.test(dialect.sqlToQuery(statement).sql)));
  const walletUpdate = state.updates.find((item) => item.table === wallets);
  assert.ok(walletUpdate && "balance" in walletUpdate.values);
  const paymentUpdate = state.updates.find((item) => item.table === matchPayments);
  assert.equal(paymentUpdate.values.status, "PAID");
  assert.equal(paymentUpdate.values.method, "WALLET");
  assert.equal(state.updates.find((item) => item.table === matchParticipants).values.status, "PAID");
  assert.equal(state.updates.find((item) => item.table === matchRooms).values.status, "OPEN");
  const debit = state.inserts.find((item) => item.table === walletTransactions)?.value;
  assert.ok(debit);
  assert.equal(debit.fromWalletId, walletId);
  assert.equal(debit.toWalletId, undefined);
  assert.equal(debit.transactionType, "DEPOSIT_PAYMENT");
  assert.equal(debit.matchPaymentId, walletPaymentId);
  assert.equal(debit.amount, "20000");
  assert.equal(state.inserts.some((item) => item.table === matchRefunds), false);
});

test("wallet payment rejects an insufficient balance without changing the payment", async () => {
  const fixture = walletFixture({ wallet: { ...walletFixture().wallet, balance: "10000.00" } });
  const { db, state } = mockWalletPayDb(fixture);
  await assert.rejects(() => payWithWallet(db, walletRoomId, walletActorId, "DEPOSIT"),
    (error) => error instanceof HTTPException && error.status === 409 &&
      /Insufficient wallet balance/.test(error.message));
  assert.equal(state.updates.some((item) => item.table === matchPayments), false);
  assert.equal(state.inserts.some((item) => item.table === walletTransactions), false);
});

test("wallet payment is idempotent for an already paid deposit", async () => {
  const base = walletFixture();
  const fixture = walletFixture({ payment: { ...base.payment, status: "PAID", method: "WALLET" } });
  const { db, state } = mockWalletPayDb(fixture);
  const result = await payWithWallet(db, walletRoomId, walletActorId, "DEPOSIT");
  assert.equal(result.payment.id, walletPaymentId);
  assert.equal(state.updates.length, 0);
  assert.equal(state.inserts.length, 0);
});

test("wallet settlement payment confirms the match when it covers the court price", async () => {
  const future = new Date(Date.now() + 10 * 60_000);
  const base = walletFixture();
  const payment = {
    ...base.payment, matchParticipantId: null, kind: "SETTLEMENT", amount: 100_000,
  };
  const fixture = walletFixture({
    room: { ...base.room, status: "PENDING_SETTLEMENT", settlementDeadline: future, cutoffAt: new Date(Date.now() - 60_000) },
    payment,
    participant: null,
    wallet: { ...base.wallet, balance: "150000.00" },
    paidPayments: [{ ...payment, status: "PAID", method: "WALLET" }],
  });
  const { db, state } = mockWalletPayDb(fixture);
  const result = await payWithWallet(db, walletRoomId, walletActorId, "SETTLEMENT");
  assert.equal(result.payment.status, "PAID");
  const debit = state.inserts.find((item) => item.table === walletTransactions)?.value;
  assert.equal(debit.transactionType, "SETTLEMENT_PAYMENT");
  assert.equal(state.updates.find((item) => item.table === matchRooms).values.status, "CONFIRMED");
});

test("legacy seeded PBKDF2 accounts remain usable without accepting a wrong password", async () => {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode("correct-password"),
    "PBKDF2", false, ["deriveBits"]);
  const derived = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", iterations: 100_000, salt }, key, 256);
  const hash = `pbkdf2_sha256$100000$${Buffer.from(salt).toString("hex")}$${Buffer.from(derived).toString("hex")}`;
  assert.equal(await verifyPassword("correct-password", hash), true);
  assert.equal(await verifyPassword("wrong-password", hash), false);
  assert.equal(await verifyPassword("password", "pbkdf2_sha256$1$bad$bad"), false);
});
